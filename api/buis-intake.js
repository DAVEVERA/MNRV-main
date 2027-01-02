/* MNRV Development by Dave Vera — "Less to worry about. More to celebrate." */
"use strict";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const TARGET_EMAIL = "info@mnrv.nl";
const FROM_EMAIL = (process.env.INTAKE_FROM_EMAIL || "MNRV <intake@mnrv.nl>").trim();
const MAX_BODY_BYTES = 16 * 1024;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const EMAIL_RE = /^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]{2,}$/;

const rateBuckets = new Map();

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(JSON.stringify(payload));
}

function getClientIp(req) {
  const fwd = req.headers && req.headers["x-forwarded-for"];
  const raw = Array.isArray(fwd) ? fwd[0] : fwd;
  if (typeof raw === "string" && raw.trim()) return raw.split(",")[0].trim();
  const realIp = req.headers && req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return (req.socket && req.socket.remoteAddress) || "unknown";
}

function checkRateLimit(ip) {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const recent = (rateBuckets.get(ip) || []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);
  if (rateBuckets.size > 500) {
    for (const [key, list] of rateBuckets.entries()) {
      if (!list.some((ts) => ts > cutoff)) rateBuckets.delete(key);
    }
  }
  return true;
}

function isAllowedOrigin(req) {
  const origin = req.headers && (req.headers.origin || req.headers.referer);
  if (typeof origin !== "string" || !origin.trim()) return false;
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    if (
      parsed.protocol === "https:" &&
      (host === "mnrv.nl" ||
        host === "www.mnrv.nl" ||
        host.endsWith("-daves-projects-39f7382e.vercel.app"))
    ) {
      return true;
    }
    if (parsed.protocol === "http:" && (host === "localhost" || host === "127.0.0.1")) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function cleanLine(value, maxLen) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim().slice(0, maxLen);
}

function cleanText(value, maxLen) {
  return String(value || "").replace(/\r\n/g, "\n").trim().slice(0, maxLen);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) throw Object.assign(new Error("payload_too_large"), { status: 413 });
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  if (!isAllowedOrigin(req)) {
    return sendJson(res, 403, { ok: false, error: "Origin not allowed" });
  }

  const ct = String((req.headers && req.headers["content-type"]) || "").toLowerCase();
  if (!ct.includes("application/json")) {
    return sendJson(res, 415, { ok: false, error: "Unsupported media type" });
  }

  if (!checkRateLimit(getClientIp(req))) {
    return sendJson(res, 429, {
      ok: false,
      error: "Je hebt net al een aanvraag verstuurd. Probeer het over een kwartier opnieuw.",
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err && err.status === 413 ? 413 : 400;
    return sendJson(res, code, { ok: false, error: "Ongeldige aanvraaggegevens." });
  }

  // Honeypot trap for bots
  if (body && typeof body.website === "string" && body.website.trim().length > 0) {
    return sendJson(res, 200, { ok: true });
  }

  const wie = body.wie === "Marleen" ? "Marleen" : "David";
  const naam = cleanLine(body.naam, 120);
  const bedrijf = cleanLine(body.bedrijf, 120);
  const watRaw = Array.isArray(body.wat) ? body.wat : [];
  const wat = watRaw
    .map((item) => cleanLine(item, 80))
    .filter(Boolean)
    .slice(0, 10);
  const doel = cleanText(body.doel, 1200);
  const budget = cleanLine(body.budget, 80);
  const wanneer = cleanLine(body.wanneer, 80);
  const mail = cleanLine(body.mail, 120);

  if (!naam || !wat.length || !doel || !budget || !wanneer || !EMAIL_RE.test(mail)) {
    return sendJson(res, 400, { ok: false, error: "Niet alle verplichte velden zijn geldig ingevuld." });
  }

  const resendKey = (process.env.RESEND_API_KEY || "").trim();
  if (!resendKey) {
    return sendJson(res, 503, { ok: false, error: "E-mailservice is tijdelijk niet geconfigureerd." });
  }

  const subject = `Nieuwe intake via ${wie} — ${naam}${bedrijf ? " (" + bedrijf + ")" : ""}`;
  const rows = [
    ["Gesproken met", wie],
    ["Naam", naam],
    ["Bedrijf", bedrijf || "-"],
    ["Project", wat.join(", ")],
    ["Doel", doel],
    ["Budget", budget],
    ["Planning", wanneer],
    ["E-mailadres", mail],
  ];

  const htmlRows = rows
    .map(
      ([label, value]) =>
        `<tr><th align="left" valign="top" style="padding:10px 14px;border-bottom:1px solid #e5e7eb;color:#475569;font-size:13px;width:140px;">${escapeHtml(label)}</th><td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;color:#0f172a;font-size:14px;white-space:pre-wrap;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");

  const html = `<!DOCTYPE html><html lang="nl"><body style="margin:0;padding:24px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;"><div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;"><div style="background:#081526;color:#ffffff;padding:20px 24px;"><h1 style="margin:0;font-size:18px;font-weight:600;">Nieuwe projectintake via ${escapeHtml(wie)}</h1><p style="margin:4px 0 0;font-size:13px;color:#cbd5e1;">mnrv.nl · Moderne route</p></div><table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${htmlRows}</table><div style="padding:14px 24px;background:#f8fafc;color:#64748b;font-size:12px;">Reageer direct op deze e-mail om contact op te nemen met ${escapeHtml(naam)}.</div></div></body></html>`;

  const text = rows.map(([label, value]) => `${label}: ${value}`).join("\n");

  try {
    const upstream = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [TARGET_EMAIL],
        reply_to: mail,
        subject,
        html,
        text,
      }),
    });

    if (!upstream.ok) {
      console.error("[buis-intake] upstream status:", upstream.status);
      return sendJson(res, 502, {
        ok: false,
        error: "Versturen lukt nu niet. Mail gerust direct naar info@mnrv.nl.",
      });
    }

    return sendJson(res, 200, { ok: true });
  } catch {
    return sendJson(res, 502, {
      ok: false,
      error: "Versturen lukt nu niet. Mail gerust direct naar info@mnrv.nl.",
    });
  }
};
