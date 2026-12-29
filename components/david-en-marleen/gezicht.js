// Kleine tekens en dingen die allebei gebruiken, elk op hun eigen manier.
const Z = ['1111', '0010', '0100', '1111'], VR = ['01110', '10001', '00001', '00110', '00100', '00000', '00100'], MINI = ['01010', '11111', '11111', '01110', '00100'], STER = ['0000110000', '0000110000', '0001111000', '1111111111', '0111111110', '0011111100', '0011111100', '0111001110', '0110000110'], BLOEM = ['0011001100', '0111111110', '1111111111', '0111..1110', '011....110', '0111..1110', '1111111111', '0111111110', '0011001100'];
const teken = (R, G, x, y, p = 1) => G.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '1') return; const l = Math.round(x + i * p), b = Math.round(y + j * p); R(l, b, Math.round(x + (i + 1) * p) - l, Math.round(y + (j + 1) * p) - b); }));
const zzz = (R, x, y, a) => { for (let i = 0; i < 3; i++) { const f = (a * .45 + i / 3) % 1; if (f < .92) teken(R, Z, x + Math.sin(f * 6) * 2 + f * 9, y - f * 20, f > .5 ? 2 : 1); } };
const slak = (R, cx, cy, t, s, g) => { for (let i = 0; i < 34; i++) { const r = i * g, h = i * .42 + t * 7 * s; R(cx + Math.cos(h) * r - 1, cy + Math.sin(h) * r - 1, 2, 2); } };
const kant = B => Math.sign(B.kijk?.[0] || B.gx || 1);

// Zijn eigen gezichten: blokkig en een beetje televisie. Geeft false als het een gewoon gezicht is, dat staat in buis.js.
export function gezichtHij(c, R, B, m) {
  const a = B.moodA || 0, t = B.t, x = B.gx * 6, y = -B.gy * 4, zw = () => c.fillStyle = '#000', wit = () => c.fillStyle = '#fff', E = s => [32 + s * 13 + x, 29 + y];
  const blok = (cx, cy, h = 20) => { R(cx - 5, cy - h / 2, 10, h); if (h > 7) { R(cx - 7, cy - h / 2 + 3, 14, h - 6); R(cx - 6, cy - h / 2 + 1, 12, h - 2); } }, pupil = (cx, cy, b = 7) => { zw(); R(cx - b / 2, cy - b / 2, b, b); wit(); R(cx - b / 2 + 1, cy - b / 2 + 1, 2, 2); };
  if (m === 'wenk') { const op = Math.max(0, Math.sin(a * 9)) * 5; for (const s of [-1, 1]) { const [cx, cy] = E(s), k = s === kant(B); R(cx - 8, cy - 2, 16, 3); R(cx - 7, cy, 14, k ? 9 : 7); R(cx - 5, cy + 8, 10, 2); pupil(cx + kant(B) * 3, cy + 4, 5); R(cx - 8, cy - 9 - (k ? op + 2 : -1), 16, 3); } }
  else if (m === 'bril') { const v = -34 * Math.max(0, 1 - a * 3.2), g = (t * 26) % 70 - 8; R(4 + x, 21 + y + v, 56, 4); for (const s of [-1, 1]) { const cx = 32 + s * 14 + x, cy = 23 + y + v; R(cx - 11, cy, 22, 9); R(cx - 10, cy + 9, 20, 3); R(cx - 8, cy + 12, 16, 2); zw(); for (let i = 0; i < 8; i++) { const q = g - i; if (q > cx - 10 && q < cx + 9) R(q, cy + 2 + i, 2, 1); } wit(); } }
  else if (m === 'zweet') { for (const s of [-1, 1]) { const [cx, cy] = E(s); blok(cx, cy, 18); pupil(cx + Math.round(Math.sin(a * 11)) * 3, cy + 1, 4); R(cx - 6, cy - 14 - (s > 0 ? 2 : 0), 12, 2); } const d = (a * 1.3) % 1; R(56 + x * .4, 12 + d * 26, 2, 2); R(55 + x * .4, 14 + d * 26, 4, 4); R(56 + x * .4, 18 + d * 26, 2, 1); }
  else if (m === 'schater') { const h = Math.round(Math.abs(Math.sin(a * 13)) * 3); for (const s of [-1, 1]) { const [cx, cy] = E(s); for (let i = 0; i < 8; i++) { R(cx - 7 + (s < 0 ? i * 1.7 : 13 - i * 1.7), cy - 8 + i - h, 4, 3); R(cx - 7 + (s < 0 ? i * 1.7 : 13 - i * 1.7), cy + 7 - i - h, 4, 3); } } }
  else if (m === 'slaap') { const q = Math.round(Math.sin(t * 1.7) * 1.5); for (const s of [-1, 1]) { const [cx, cy] = E(s); R(cx - 9, cy + 5 + q, 18, 3); } zzz(R, 44 + x, 23 + y, a); }
  else if (m === 'spiraal') { for (const s of [-1, 1]) { const [cx, cy] = E(s); slak(R, cx, cy, t, s, .32); } }
  else if (m === 'rol') { const h = Math.PI * (1.05 + Math.min(1, a * 1.1) * .95); for (const s of [-1, 1]) { const [cx, cy] = E(s); blok(cx, cy, 20); pupil(cx + Math.cos(h) * 4, cy + Math.sin(h) * 7, 6); R(cx - 8, cy - 12, 16, 3); } }
  else if (m === 'pong') { const d = v => Math.abs((v % 2) - 1), bx = 11 + d(a * 1.1) * 40, by = 10 + d(a * 1.63 + .3) * 38; R(6, Math.min(44, Math.max(6, by - 6)), 3, 14); R(55, Math.min(44, Math.max(6, by - 9 + Math.sin(a * 3) * 4)), 3, 14); R(bx, by, 3, 3); for (let i = 0; i < 9; i++) R(31, 4 + i * 6, 1, 3); }
  else if (m === 'vraag') { const [lx, ly] = E(-1), [rx, ry] = E(1); blok(lx, ly, 22); pupil(lx, ly, 6); R(lx - 7, ly - 17, 14, 2); R(rx - 7, ry - 4, 14, 9); pupil(rx, ry, 4); teken(R, VR, 52 + x * .5, 6 + Math.sin(a * 5) * 1.5, 1.6); }
  else if (m === 'puntjes') { for (let i = 0; i < 3; i++) { const u = Math.max(0, Math.sin(a * 6 - i * .9)) * 7; R(15 + i * 14 + x, 27 + y - u, 7, 7); } }
  else if (m === 'kus') { const [lx, ly] = E(-kant(B)), [rx, ry] = E(kant(B)); blok(lx, ly, 20); pupil(lx + kant(B) * 3, ly, 6); for (let i = -8; i <= 8; i++) R(rx + i, ry - 2 + Math.round(i * i / 14), 1, 4); hartje(R, 32, a, kant(B), 64); }
  else if (m === 'hart') { const p = 1.7 + Math.max(0, Math.sin(a * 9)) * .6; for (const s of [-1, 1]) { const [cx, cy] = E(s); teken(R, ['011000110', '111101111', '111111111', '111111111', '011111110', '001111100', '000111000', '000010000'], cx - 4.5 * p, cy - 4 * p, p); } }
  else return false; return true;
}
function hartje(R, mx, a, k, W) { for (let i = 0; i < 2; i++) { const f = a * .9 - .45 - i * .35; if (f > 0 && f < 1) teken(R, MINI, mx - 2 + k * f * W * .55, 45 - Math.sin(f * 3) * 11, f > .3 ? 2 : 1); } }

// Haar gezicht: amandelogen met wimpers, een fijne wenkbrauw en een blosje. c is het beeld van 80 x 61 punten.
// Wit = licht, blauw = donker (pupil), groen = roze blos. Dat vertaalt het scherm in buis.js.
export function gezichtZij(c, R, B, m, W, HART, EURO) {
  const a = B.moodA || 0, T = B.t, kl = k => c.fillStyle = k, x = B.gx * 6, y = -B.gy * 4, bl = B.blink < .16 ? Math.abs(B.blink - .08) / .08 : 1;
  for (const s of [-1, 1]) {
    const cx = W / 2 + s * 16 + x, cy = 29 + y, P = (dx, dy, w = 1, h = 1) => R(s > 0 ? cx + dx : cx - dx - w, cy + dy, w, h); // dx loopt altijd naar buiten
    const wimpers = o => { P(8, o, 3, 2); P(10, o - 1, 2, 2); P(12, o - 2, 2, 2); P(13, o - 3, 2, 1); P(7, o - 3, 2, 2); P(9, o - 5, 1, 2); P(10, o - 6, 1, 2); };
    const brauw = (o, k = 0) => { for (let i = -8; i <= 9; i++) P(i, Math.round(o + (i - 2) ** 2 / 26 + k * i), 1, i > 5 ? 1 : 2); };
    const dicht = (o, op) => { for (let i = -9; i <= 9; i++) P(i, Math.round(o + (op ? 1 : -1) * i * i / 13), 1, 3); };
    const amandel = (hoog, laag, pupil = 1) => { // hoog en laag: hoeveel het oog boven en onder open is
      for (let i = -8; i <= 9; i++) { const t = (i + .5) / 9.6, k = Math.sqrt(Math.max(0, 1 - t * t)), a = Math.round(hoog * k + (i > 3 ? 1.4 : 0)), b = Math.round(laag * k ** 1.25); P(i, -a, 1, a + b); }
      for (let i = -8; i <= 10; i++) { const t = i / 10.5, k = Math.sqrt(Math.max(0, 1 - t * t)); P(i, Math.round(-hoog * k - (i > 3 ? 1.4 : 0)) - 1, 1, 2); }
      if (pupil && hoog + laag > 9) { const px = B.gx * 3.4 * s, py = -B.gy * 3; kl('#00f'); P(-4 + px, -6 + py, 9, 11); P(-3 + px, -7 + py, 7, 13); kl('#fff'); P((s > 0 ? -2 : 1) + px, -4 + py, 3, 3); P((s > 0 ? 2 : -2) + px, 1 + py, 1, 2); }
    };
    if (m === 'blij') { dicht(-4, 1); wimpers(0); brauw(-15); }
    else if (m === 'boog') { dicht(-3, 1); wimpers(1); brauw(-13); }
    else if (m === 'streep') { dicht(3, 0); P(9, 0, 3, 2); P(11, 2, 2, 2); P(5, 5, 2, 2); P(8, 4, 2, 2); brauw(-11); }
    else if (m === 'lonk') { const f = Math.sin(a * 11) > .55 && a < 1.3 ? 1 : 0; if (f) { dicht(2, 0); wimpers(3); } else { amandel(3, 8, 0); kl('#00f'); P(-4 + kant(B) * 3 * s, -2, 8, 9); kl('#fff'); P(-2 + kant(B) * 3 * s, 0, 2, 2); for (let i = -9; i <= 11; i++) P(i, -4 - (i > 4 ? 1 : 0), 1, 3); wimpers(-4); } brauw(-13 - (s === kant(B) ? 3 : 0), -.12); }
    else if (m === 'bloos') { dicht(4, 0); P(9, 3, 3, 2); P(11, 5, 2, 2); P(5, 8, 2, 2); P(8, 7, 2, 2); brauw(-9, .22); }
    else if (m === 'sterren') { const p = 1.6 + Math.max(0, Math.sin(a * 7 + s)) * .5; teken(R, STER, cx - 5 * p, cy - 4.5 * p, p); brauw(-15); }
    else if (m === 'bloem') { const p = 1.8, w = Math.round(Math.sin(a * 5) * 1.5); teken(R, BLOEM, cx - 5 * p + w * s, cy - 4.5 * p, p); kl('#0f0'); R(cx - 2 + w * s, cy - 2, 5, 4); kl('#fff'); brauw(-15); }
    else if (m === 'traan') { const h = Math.round(Math.abs(Math.sin(a * 14)) * 2); dicht(-4 - h, 1); wimpers(-h); brauw(-16 - h); const d = (a * 1.6 + (s > 0 ? .4 : 0)) % 1; P(10, 6 + d * 12, 2, 2); P(9, 8 + d * 12, 4, 3); }
    else if (m === 'slaap') { const q = Math.round(Math.sin(T * 1.7) * 1.5); dicht(5 + q, 0); P(9, 4 + q, 3, 2); P(11, 6 + q, 2, 2); P(8, 8 + q, 2, 2); P(5, 9 + q, 2, 2); brauw(-8 + q, .1); if (s > 0) zzz(R, 58 + x, 22 + y, a); }
    else if (m === 'spiraal') { slak(R, cx, cy, T, s, .30); wimpers(-7); brauw(-17, .25); }
    else if (m === 'rol') { const h = Math.PI * (1.05 + Math.min(1, a * .95) * .95), px = Math.cos(h) * 4 * s, py = Math.sin(h) * 6; amandel(10, 9, 0); kl('#00f'); P(-4 + px, -4 + py, 8, 8); kl('#fff'); P(-2 + px, -3 + py, 2, 2); wimpers(-5); brauw(-19, -.1); }
    else if (m === 'mwah') { amandel(2, 7, 0); kl('#00f'); P(-3 + kant(B) * -3 * s, 0, 7, 6); kl('#fff'); R(cx - 9, cy - 3, 19, 3); P(9, -4, 4, 2); P(12, -6, 2, 2); R(cx - 8, cy - (s > 0 ? 13 : 8), 16, 2); }
    else if (m === 'vraag') { if (s > 0) { amandel(11, 10); wimpers(-6); brauw(-21); } else { amandel(4, 6); wimpers(-2); brauw(-9, -.15); } if (s > 0) teken(R, VR, W - 13, 5 + Math.sin(a * 5) * 1.5, 1.5); }
    else if (m === 'puntjes') { amandel(8, 7, 0); kl('#00f'); P(-3 + 2 * s, -8, 7, 8); kl('#fff'); P(-1 + 2 * s, -7, 2, 2); wimpers(-4); brauw(-18 - (s > 0 ? 2 : 0)); if (s > 0) for (let i = 0; i < 3; i++) if ((a * 2.4 % 4) > i) R(W / 2 - 7 + i * 6 + x, 50 + y, 3, 3); }
    else if (m === 'kus') { if (s === kant(B)) { dicht(3, 0); P(9, 0, 3, 2); P(11, 2, 2, 2); P(8, 4, 2, 2); brauw(-10); } else { amandel(9, 9); wimpers(-5); brauw(-19); } if (s > 0) hartje(R, W / 2, a, kant(B), W); }
    else if (m === 'groot') { amandel(12, 11); wimpers(-7); brauw(-20); }
    else if (m === 'hart') { HART.forEach((r, j) => [...r].forEach((q, i) => q === '1' && R(cx - 9 + i * 2, cy - 7 + j * 2, 2, 2))); brauw(-15); }
    else if (m === 'euro') { EURO.forEach((r, j) => [...r].forEach((q, i) => q === '1' && R(cx - 8 + i * 2, cy - 9 + j * 2, 2, 2))); brauw(-17); }
    else if (m === 'knipoog') { if (s > 0) { dicht(3, 0); P(9, 0, 3, 2); P(11, 2, 2, 2); P(5, 5, 2, 2); P(8, 4, 2, 2); brauw(-10); } else { amandel(10, 9); wimpers(-5); brauw(-19); } }
    else if (m === 'nee') { dicht(1, 0); wimpers(-2); brauw(-10, .35); }
    else if (m === 'sip') { amandel(5, 8); wimpers(-2); brauw(-13, .3); }
    else if (m === 'boos') { amandel(4, 8); wimpers(-2); brauw(-10, -.35); }
    else { const h = bl * (1 - B.mouth * .16); if (h < .3) { dicht(3, 0); P(9, 0, 3, 2); P(11, 2, 2, 2); } else { amandel(10 * h, 9 * h); wimpers(Math.round(-10 * h) + 5); } brauw(-18 + (1 - bl) * 2); }
    kl('#0f0'); if (m === 'bloos') { P(1, 13, 16, 7); P(3, 12, 12, 9); } else P(5, 15, 9, 2); P(4, 16, 11, 2); P(6, 18, 7, 1); kl('#fff');
  }
}
