// De oranje televisie van haar: glanzend plastic uit één stuk, bol zwart kader, bakje bovenop en één spriet.
import * as T from 'three';
import { knoopje } from './sieraden.js';
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, clamp = (v, m) => Math.max(-m, Math.min(m, v)), HH = .64;
// het front loopt licht rond, links en rechts wijkt het naar achteren
const krom = (x, y) => -.085 * (x / .75) ** 2 - .035 * (y / .64) ** 2;
export const SCHERM_ZIJ = { x: 0, y: -.045, hw: .592, hh: .456, z: .60, px: [80, 61], paars: 1, punt: (u, v, s) => { const x = u * s.hw * (1 - .03 * v * v), y = v * s.hh * (1 - .035 * u * u); return [x, y, .574 + krom(x, y) + .055 * (1 - u * u) * (1 - v * v)]; } };
const N = 240, plek = (a, b, n, cy, i) => { const h = (i + .5) / N * Math.PI * 2, c = Math.cos(h), s = Math.sin(h), t = Math.atan2(s * b, c * a), C = Math.cos(t), S = Math.sin(t), r = (Math.abs(C / a) ** n + Math.abs(S / b) ** n) ** (-1 / n); return [C * r, cy + S * r]; };
function huid(L, stap, vorm, om) {
  const p = [], idx = [], r = [], k = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < stap; j++) r.push(L[i].map((_, c) => k(L[Math.max(0, i - 1)][c], L[i][c], L[i + 1][c], L[Math.min(L.length - 1, i + 2)][c], j / stap))); r.push(L.at(-1));
  r.forEach(([a, b, n, z, cy], j) => { for (let i = 0; i < N; i++) { const [x, y] = plek(a, b, n, cy, i), q = [x, y, z + krom(x, y - cy) * ss(.15, .55, z)]; vorm?.(q); p.push(...q); if (j) { const m = (i + 1) % N, A = (j - 1) * N + i, B = (j - 1) * N + m, C = j * N + i, D = j * N + m; om ? idx.push(A, B, C, B, D, C) : idx.push(A, C, B, B, C, D); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function maakTVZij() {
  const g = new T.Group(), tv = { groep: g }, add = (geo, mat, par = g) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  const oranje = new T.MeshPhysicalMaterial({ color: '#f0650a', roughness: .36, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: 1.5 }), zwart = new T.MeshPhysicalMaterial({ color: '#0b0b0c', roughness: .35, clearcoat: .7, clearcoatRoughness: .2 }), mat = new T.MeshStandardMaterial({ color: '#161616', roughness: .7 }), naad = new T.MeshStandardMaterial({ color: '#6b2a05', roughness: .9 }), staal = new T.MeshStandardMaterial({ color: '#d6d4cf', metalness: 1, roughness: .2 });
  // kast, met het bakje bovenin
  const bak = q => { if (q[1] < .4) return; const dx = Math.max(0, Math.abs(q[0]) - .43), dz = Math.max(0, Math.abs(q[2] + .125) - .255), d = Math.hypot(dx, dz); q[1] -= .085 * (1 - ss(.075, .125, d)); };
  const L = [[.618, .482, 5.2, .585, -.045], [.630, .494, 5.1, .606, -.044], [.660, .527, 4.8, .612, -.040], [.700, .576, 4.4, .592, -.028], [.728, .612, 4.1, .545, -.014], [.744, .632, 4, .475, -.004], [.750, .640, 3.9, .38, 0], [.752, .641, 3.9, .26, 0], [.753, .642, 3.9, .13, 0], [.753, .642, 3.9, 0, 0], [.753, .642, 3.9, -.13, 0], [.752, .641, 3.9, -.25, 0], [.750, .638, 3.9, -.36, 0], [.742, .627, 3.8, -.47, 0], [.722, .602, 3.7, -.585, 0], [.685, .558, 3.6, -.68, 0], [.62, .49, 3.4, -.755, 0], [.50, .39, 3.1, -.80, 0], [.30, .23, 2.6, -.825, 0], [.0004, .0003, 2, -.835, 0]];
  add(huid(L, 7, bak), oranje).name = 'kast';
  add(huid([[.624, .488, 5.2, .583, -.045], [.616, .480, 5.2, .600, -.045], [.606, .470, 5.2, .607, -.045], [.592, .456, 5.2, .600, -.045], [.580, .444, 5.2, .580, -.045], [.574, .438, 5.2, .50, -.045]], 6, null, true), zwart);
  // naden: rond achter het front, en opzij en achter onderlangs
  const buis = (p, r, dicht) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => new T.Vector3(...q)), dicht), p.length * 2, r, 6, dicht);
  { const p = []; for (let i = 0; i < 120; i += 1) { const [x, y] = plek(.7505, .6402, 3.9, 0, i * 2); p.push([x, y, .30 + krom(x, y) * ss(.15, .55, .30)]); } add(buis(p, .0032, true), naad); }
  { const p = [], y0 = -.225, X = (a, b, n) => a * (1 - Math.abs(y0 / b) ** n) ** (1 / n); const R = L.filter(l => l[3] <= .27 && l[1] > .26); R.forEach(l => p.push([X(l[0], l[1], l[2]), y0, l[3]])); const heel = [[X(.7505, .6402, 3.9), y0, .29], ...p, [.2, y0, -.815], [0, y0, -.818]]; add(buis([...heel, ...heel.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])], .0032), naad); }
  // roosters en knoppen in het bakje
  const Y = .557, blok = (w, h, d, x, y, z, m, par) => { const b = new T.BoxGeometry(w, h, d); b.translate(x, y, z); return add(b, m, par); };
  for (let i = 0; i < 11; i++) { const h = [.13, .165, .18, .19, .19, .19, .19, .19, .18, .165, .13][i], x = -.44 + i * .028; blok(.012, .006, h * .95, x, Y, -.255 + (.19 - h) / 2, mat); blok(.012, .006, h * .72, x, Y, -.06 - (.19 - h) / 2, mat); }
  tv.knoppen = [-.24, -.06].map((z, i) => { const o = new T.Group(); o.position.set(0, Y, z); o.rotation.x = -Math.PI / 2; g.add(o); const k = new T.Group(); o.add(k); const c = (r, d, zz, m) => { const q = new T.CylinderGeometry(r * .93, r, d, 28); q.rotateX(Math.PI / 2); q.translate(0, 0, zz + d / 2); add(q, m, k); }; c(.036, .045, 0, mat); c(.022, .05, .04, staal); const s = new T.BoxGeometry(.005, .036, .004); s.translate(0, .012, .092); add(s, mat, k); k.userData = { hoek: 0, doel: 0, v: 0 }; return k; });
  blok(.25, .012, .34, .30, Y + .003, -.15, mat); for (let i = 0; i < 4; i++) { const c = new T.CylinderGeometry(.018, .02, .03, 20); c.translate(.36, Y + .022, -.265 + i * .076); add(c, staal); if (i < 3) blok(.105, .004, .03, .25, Y + .01, -.225 + i * .076, new T.MeshStandardMaterial({ color: '#8b8983', roughness: .6 })); }
  // voetjes
  for (const x of [-.44, .44]) for (const z of [.27, -.42]) { const c = new T.CylinderGeometry(.052, .046, .06, 24); c.translate(x, -HH - .012, z); add(c, oranje); const v = new T.CylinderGeometry(.043, .04, .022, 24); v.translate(x, -HH - .052, z); add(v, mat); }
  // achterkant: sleuven, typeplaatje, snoer
  const diep = (x, y) => { let k = L.length - 1; while (k && Math.abs(x / L[k][0]) ** L[k][2] + Math.abs(y / L[k][1]) ** L[k][2] > 1) k--; const a = L[k], b = L[Math.min(k + 1, L.length - 1)], v = l => (Math.abs(x / l[0]) ** l[2] + Math.abs(y / l[1]) ** l[2]) ** (1 / l[2]), f = Math.min(1, Math.max(0, (1 - v(a)) / ((v(b) - v(a)) || 1))); return a[3] + (b[3] - a[3]) * f; };
  for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) for (const [y, h] of [[.36, .13], [-.50, .055]]) blok(.012, h, .014, s * (.10 + i * .034), y, diep(s * (.10 + i * .034), y), mat); for (let i = 0; i < 9; i++) for (const x of [.30, .45]) blok(.115, .012, .014, s * x, .14 - i * .034, diep(x, .14 - i * .034), mat); }
  blok(.22, .11, .03, .17, -.32, -.797, mat); { const c = new T.CylinderGeometry(.04, .044, .05, 20); c.rotateX(Math.PI / 2); c.translate(-.16, -.36, -.80); add(c, mat); }
  tv.kabels = [[-.16, -.36, -.83, .062, 0]]; tv.kabelKleur = '#2a2927';
  // manchet waar de hals de kast in gaat
  const rub = new T.LatheGeometry([[.4, .004], [1.17, .004], [1.165, -.012], [1.12, -.024], [1.07, -.032], [1.03, -.033], [1.0, -.026], [.985, 0]].map(([r, y]) => new T.Vector2(r, y)), 64); rub.scale(.222, 1, .198); rub.translate(0, -HH - .004, .007); rub.computeVertexNormals(); add(rub, new T.MeshStandardMaterial({ color: '#1b1a1a', roughness: .82, side: T.DoubleSide }));
  // gouden oorknopjes
  for (const s of [-1, 1]) { const k = knoopje(.075); k.rotation.y = s * Math.PI / 2; k.position.set(s * .765, -.12, .10); g.add(k); }
  // spriet
  const h = new T.Group(); h.position.set(-.20, Y + .01, .03); h.rotation.z = -.80; g.add(h); const del = []; let y = 0, par = h; add(new T.SphereGeometry(.032, 20, 14), staal, h);
  for (const [r, l] of [[.0125, .42], [.009, .36], [.006, .34]]) { const j = new T.Group(); j.position.y = y; par.add(j); const c = new T.CylinderGeometry(r, r, l, 14); c.translate(0, l / 2, 0); add(c, staal, j); y = l; par = j; del.push(j); } const t = new T.SphereGeometry(.02, 18, 12); t.translate(0, .34, 0); add(t, staal, par);
  const a = { x: 0, z: 0, vx: 0, vz: 0 };
  tv.draai = (i, n = 1) => { tv.knoppen[i].userData.doel -= n * Math.PI / 6; }; tv.prik = () => { a.vz += (Math.random() - .5) * .5; a.vx += (Math.random() - .5) * .5; };
  let ry = 0, rx = 0, wy = 0, wx = 0;
  tv.tick = (dt, hy, hx) => {
    if (dt <= 0) return; const ny = (hy - ry) / dt, nx = (hx - rx) / dt, ay = clamp((ny - wy) / dt, 60), ax = clamp((nx - wx) / dt, 60); ry = hy; rx = hx; wy = ny; wx = nx;
    a.vz += (-ay * .012 - ax * .01 - a.z * 260 - a.vz * 5) * dt; a.vx += (-ax * .16 - ay * .07 - a.x * 230 - a.vx * 5) * dt; a.z = clamp(a.z + a.vz * dt, .12); a.x = clamp(a.x + a.vx * dt, .12); del.forEach((j, i) => j.rotation.set(a.x * (.5 + i * .5), 0, a.z * (.5 + i * .5)));
    for (const k of tv.knoppen) { const u = k.userData; u.v += ((u.doel - u.hoek) * 420 - u.v * 26) * dt; u.hoek += u.v * dt; k.rotation.z = u.hoek; }
  };
  return tv;
}
