/* MNRV Development by Dave Vera — "Less to worry about. More to celebrate." */
"use strict";

const VOICES = { hij: "DYfqtQfWhbc1Z0SLiCWw", zij: "OlBRrVAItyi00MuGMbna" }; // Thijs (David) & Emma (Marleen)
const MODEL_ID = "eleven_flash_v2_5";
const MAX_BODY_BYTES = 2 * 1024;
const MAX_TEXT_CHARS = 260;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 45;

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
    return sendJson(res, 429, { ok: false, error: "Te veel spraakverzoeken. Probeer het later opnieuw." });
  }

  const apiKey = (process.env.ELEVENLABS_API_KEY || "").trim();
  if (!apiKey) {
    return sendJson(res, 503, { ok: false, error: "Spraakservice niet geconfigureerd." });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err && err.status === 413 ? 413 : 400;
    return sendJson(res, code, { ok: false, error: "Ongeldig verzoek." });
  }

  const text = String(body && body.text ? body.text : "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!text || text.length > MAX_TEXT_CHARS) {
    return sendJson(res, 400, { ok: false, error: "Ongeldige tekstlengte." });
  }

  const voiceKey = body && body.voice === "zij" ? "zij" : "hij";
  const voiceId = (voiceKey === "zij" ? process.env.MARLEEN_VOICE_ID || VOICES.zij : process.env.BUIS_VOICE_ID || VOICES.hij).trim();
  if (!/^[A-Za-z0-9]{10,40}$/.test(voiceId)) {
    return sendJson(res, 503, { ok: false, error: "Ongeldige stemconfiguratie." });
  }

  try {
    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          text,
          model_id: MODEL_ID,
          language_code: "nl",
          voice_settings: {
            stability: 0.52,
            similarity_boost: 0.78,
            style: 0.25,
            use_speaker_boost: true,
          },
        }),
      },
    );

    if (!upstream.ok) {
      console.error("[buis-tts] upstream status:", upstream.status);
      return sendJson(res, 502, { ok: false, error: "Spraakgeneratie tijdelijk niet beschikbaar." });
    }

    const audioBuffer = Buffer.from(await upstream.arrayBuffer());
    res.statusCode = 200;
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Length", String(audioBuffer.length));
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
    res.setHeader("Vary", "Origin");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end(audioBuffer);
  } catch {
    return sendJson(res, 502, { ok: false, error: "Verbinding met spraakservice mislukt." });
  }
};
