const RESEND_ENDPOINT = "https://api.resend.com/emails";
const FROM_EMAIL = process.env.INTAKE_FROM_EMAIL || "MNRV <intake@mnrv.nl>";
const ADMIN_EMAIL = process.env.INTAKE_ADMIN_EMAIL || "info@mnrv.nl";
const SEND_CLIENT_COPY = process.env.INTAKE_SEND_CLIENT_COPY !== "false";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_ANSWERS_KEYS = 80;
const MAX_UPLOADS = 25;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const ALLOWED_BUCKETS = new Set(["intake-context", "intake-content"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]{2,}$/;

const rateBuckets = new Map();

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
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
    if (parsed.protocol === "https:" && (host === "mnrv.nl" || host === "www.mnrv.nl" || host.endsWith("-daves-projects-39f7382e.vercel.app"))) {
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

function stripHeaderBreaks(value, maxLen) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim().slice(0, maxLen);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatAnswerValue(value) {
  if (Array.isArray(value)) return value.length ? value.join(", ").slice(0, 4000) : "-";
  if (value && typeof value === "object") return JSON.stringify(value, null, 2).slice(0, 4000);
  return String(value || "-").slice(0, 4000);
}

function buildAnswersTable(answers) {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return "";
  return Object.entries(answers)
    .filter(([key]) => key !== "uploads")
    .slice(0, MAX_ANSWERS_KEYS)
    .map(([key, value]) => {
      return `
        <tr>
          <td style="padding:8px;border:1px solid #ddd;font-weight:bold;vertical-align:top;">${escapeHtml(String(key).slice(0, 100))}</td>
          <td style="padding:8px;border:1px solid #ddd;white-space:pre-wrap;">${escapeHtml(formatAnswerValue(value))}</td>
        </tr>`;
    })
    .join("");
}

function sanitizeUploads(uploads, intakeId) {
  if (!Array.isArray(uploads)) return [];
  return uploads
    .slice(0, MAX_UPLOADS)
    .filter((upload) => {
      if (!upload || typeof upload !== "object") return false;
      if (!ALLOWED_BUCKETS.has(upload.bucket)) return false;
      if (typeof upload.path !== "string" || !upload.path.startsWith(`${intakeId}/`) || upload.path.includes("..")) return false;
      return true;
    })
    .map((upload) => ({
      name: stripHeaderBreaks(upload.name || "bestand", 180),
      bucket: upload.bucket,
      path: stripHeaderBreaks(upload.path, 300),
    }));
}

function buildUploadsList(uploads) {
  if (!uploads.length) return "<p>Geen bestanden geupload.</p>";

  return `
    <ul>
      ${uploads.map((upload) => `<li>${escapeHtml(upload.name)} (${escapeHtml(upload.bucket)}/${escapeHtml(upload.path)})</li>`).join("")}
    </ul>`;
}

async function sendEmail(payload) {
  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("send-intake-mail: Resend error", response.status, detail.slice(0, 300));
    throw new Error("mail_provider_error");
  }

  return response.json().catch(() => ({}));
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  if (!isAllowedOrigin(req)) {
    return sendJson(res, 403, { error: "Forbidden origin" });
  }

  if (!checkRateLimit(getClientIp(req))) {
    return sendJson(res, 429, { error: "Te veel aanvragen. Probeer het later opnieuw." });
  }

  if (!process.env.RESEND_API_KEY) {
    console.error("send-intake-mail: RESEND_API_KEY missing");
    return sendJson(res, 503, { error: "Service tijdelijk niet beschikbaar" });
  }

  try {
    const rawLength = typeof req.body === "string"
      ? Buffer.byteLength(req.body, "utf8")
      : Buffer.byteLength(JSON.stringify(req.body || {}), "utf8");
    if (rawLength > MAX_BODY_BYTES) {
      return sendJson(res, 413, { error: "Aanvraag te groot" });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const {
      intake_id: rawIntakeId,
      client_email: rawClientEmail,
      client_name: rawClientName,
      company_name: rawCompanyName,
      answers,
      uploads: rawUploads,
    } = body || {};

    const intakeId = stripHeaderBreaks(rawIntakeId, 64);
    const clientEmail = stripHeaderBreaks(rawClientEmail, 254);
    const clientName = stripHeaderBreaks(rawClientName, 120);
    const companyName = stripHeaderBreaks(rawCompanyName, 120);

    if (!UUID_RE.test(intakeId) || !EMAIL_RE.test(clientEmail) || !clientName) {
      return sendJson(res, 400, { error: "Ongeldige of onvolledige invoer" });
    }

    const uploads = sanitizeUploads(rawUploads, intakeId);
    const subject = stripHeaderBreaks(`MNRV website intake - ${companyName || clientName}`, 180);
    const answersTable = buildAnswersTable(answers);
    const uploadsList = buildUploadsList(uploads);

    const adminHtml = `
      <h1>Nieuwe website intake</h1>
      <p><strong>Naam:</strong> ${escapeHtml(clientName)}</p>
      <p><strong>Bedrijf:</strong> ${escapeHtml(companyName || "-")}</p>
      <p><strong>E-mail:</strong> ${escapeHtml(clientEmail)}</p>
      <p><strong>Submission ID:</strong> ${escapeHtml(intakeId)}</p>
      <h2>Antwoorden</h2>
      <table style="border-collapse:collapse;width:100%;">${answersTable}</table>
      <h2>Uploads</h2>
      ${uploadsList}
    `;

    const clientHtml = `
      <h1>Bedankt voor je intake</h1>
      <p>Hi ${escapeHtml(clientName)},</p>
      <p>We hebben je website intake ontvangen. MNRV gaat ermee aan de slag.</p>
      <p><strong>Submission ID:</strong> ${escapeHtml(intakeId)}</p>
      <h2>Je antwoorden</h2>
      <table style="border-collapse:collapse;width:100%;">${answersTable}</table>
    `;

    await sendEmail({
      from: FROM_EMAIL,
      to: [ADMIN_EMAIL],
      reply_to: [clientEmail],
      subject,
      html: adminHtml,
    });

    if (SEND_CLIENT_COPY) {
      await sendEmail({
        from: FROM_EMAIL,
        to: [clientEmail],
        reply_to: [ADMIN_EMAIL],
        subject: "Kopie van je MNRV website intake",
        html: clientHtml,
      });
    }

    return sendJson(res, 200, {
      ok: true,
      client_copy_enabled: SEND_CLIENT_COPY,
    });
  } catch (error) {
    console.error("send-intake-mail: failure", error && error.message);
    return sendJson(res, 500, { error: "Bevestigingsmail kon niet worden verstuurd" });
  }
};
