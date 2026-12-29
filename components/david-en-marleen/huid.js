// De echte buitenkant van een lijf, gemeten op het model zelf (met kleding). Twee dingen:
// omtrek: hoe ver romp en heupen op elke hoogte en in elke richting reiken. Daarmee kan geen hand of arm door een lijf heen.
// anker: een vast punt op de stof of huid dat met het lijf meebeweegt. Daar legt de ander zijn hand op.
import * as T from 'three';
const klem = (x, a, b) => Math.min(b, Math.max(a, x)), NH = 72, Y0 = -.44, DY = .03, NY = 45, CZ = -.04, HEUP = -.06;

export class Huid {
  constructor(lijf, broek) {
    this.L = lijf; this.lagen = [lijf.mesh, lijf.jas].filter(Boolean); const R = this.R = Array.from({ length: NY }, () => new Float32Array(NH));
    for (const m of this.lagen) {
      const P = m.geometry.attributes.position, J = m.geometry.attributes.skinIndex, G = m.geometry.attributes.skinWeight;
      for (let i = 0; i < P.count; i++) { let arm = 0; for (let k = 0; k < 4; k++) { const j = J.getComponent(i, k); if (j > 1 && j < 14) arm += G.getComponent(i, k); } if (arm > .45) continue; const x = P.getX(i), y = P.getY(i), z = P.getZ(i) - CZ, a = Math.floor((y - Y0) / DY); if (a < 0 || a >= NY || y > .80) continue; const h = Math.floor((Math.atan2(z, x) + Math.PI) / (2 * Math.PI) * NH) % NH; R[a][h] = Math.max(R[a][h], Math.hypot(x, z)); }
    }
    if (broek) { const P = broek.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i) - CZ, a = Math.floor((y - Y0) / DY); if (a < 0 || a >= NY) continue; const h = Math.floor((Math.atan2(z, x) + Math.PI) / (2 * Math.PI) * NH) % NH; R[a][h] = Math.max(R[a][h], Math.hypot(x, z)); } } // de broek hoort bij de heupen
    for (const r of R) { const g = [...r.keys()].filter(i => r[i] > 0); if (g.length < 8) { r.fill(0); continue; } for (let i = 0; i < NH; i++) if (!r[i]) { let a = 1, b = 1; while (!r[(i - a + NH) % NH]) a++; while (!g.includes((i + b) % NH)) b++; r[i] = (r[(i - a + NH) % NH] * b + r[(i + b) % NH] * a) / (a + b); } }
    this.R = R.map((r, a) => r.map((x, i) => { let s = 0, n = 0; for (let b = -1; b < 2; b++) for (let j = -1; j < 2; j++) { const q = R[a + b]?.[(i + j + NH) % NH]; if (q) { s += q; n++; } } return n ? Math.max(x * .5 + s / n * .5, x - .006) : 0; })); this.v = new T.Vector3(); this.i1 = new T.Matrix4(); this.i2 = new T.Matrix4();
  }
  straal(th, y) { const f = klem((y - Y0) / DY - .5, 0, NY - 1.001), a = f | 0, g = f - a, h = (th + Math.PI) / (2 * Math.PI) * NH - .5 + NH, i = Math.floor(h), k = h - i, q = a_ => this.R[a_][i % NH] * (1 - k) + this.R[a_][(i + 1) % NH] * k; return q(a) * (1 - g) + q(a + 1) * g; }
  // Eén keer per tel: waar staan borst en heupen nu in de wereld?
  meet() { const L = this.L; this.i1.copy(L.chest.matrixWorld).invert(); this.i2.copy(L.hips.matrixWorld).invert(); }
  // Diepte van wereldpunt p (bol met straal r) in dit lijf. uit = richting naar buiten, in de wereld.
  diep(p, r, uit) {
    const v = this.v.copy(p).applyMatrix4(this.i1).add(this.L.chest.userData.w); let bot = this.L.chest; if (v.y < HEUP) { v.copy(p).applyMatrix4(this.i2).add(this.L.hips.userData.w); bot = this.L.hips; }
    if (v.y < Y0 || v.y > .80) return 0; const x = v.x, z = v.z - CZ, l = Math.hypot(x, z), R = this.straal(Math.atan2(z, x), v.y); if (!R) return 0; const d = R + r - l; if (d <= 0) return 0; uit.set(x / (l || 1), 0, z / (l || 1)).transformDirection(bot.matrixWorld); return d;
  }
  // Zoek een punt op het model: vanaf p kijkend in richting d (rusthouding), het buitenste punt binnen straal s.
  zoek(p, d, s = .05) {
    let best = null, ver = -1e9; const q = new T.Vector3(), n = d.clone().normalize(); for (const m of this.lagen) { const P = m.geometry.attributes.position, zicht = m.geometry.index, mag = m === this.L.mesh && this.L.jas ? (this.zichtbaar ||= new Set(zicht.array)) : null; for (let i = 0; i < P.count; i++) { if (mag && !mag.has(i)) continue; q.fromBufferAttribute(P, i).sub(p); const t = q.dot(n); if (t < -.05 || t > .5) continue; if (q.addScaledVector(n, -t).lengthSq() > s * s) continue; if (t > ver) { ver = t; best = [m, i]; } } } if (!best) { console.warn('geen anker', p); return null; } const [m, i] = best; return { m, i, a: new T.Vector3().fromBufferAttribute(m.geometry.attributes.position, i), n };
  }
  // Waar zit dat punt nu, en welke kant kijkt het oppervlak op?
  punt(k, uit = new T.Vector3(), norm = new T.Vector3()) { uit.copy(k.a); k.m.applyBoneTransform(k.i, uit); norm.copy(k.a).addScaledVector(k.n, .1); k.m.applyBoneTransform(k.i, norm); uit.applyMatrix4(k.m.matrixWorld); norm.applyMatrix4(k.m.matrixWorld).sub(uit).normalize(); return [uit, norm]; }
  // Vaste plekken om aan te raken. k = arm rechts (r) of links (l) in beeld.
  plek(naam, k = 'r') {
    const key = naam + k; if (this.p?.[key]) return this.punt(this.p[key]); const F = this.L.F, s = k === 'r' ? 1 : -1, S = new T.Vector3(...F.S0), E = new T.Vector3(...F.E0), u = E.clone().sub(S).normalize(), dwars = new T.Vector3(-u.y, u.x, 0).normalize(), op = (p, d) => { p.x *= s; d.x *= s; return this.zoek(p, d); }, L1 = E.distanceTo(S);
    const zij = !!this.L.jas, Z = { schouder: () => op(S.clone().addScaledVector(u, .05), dwars.clone().add(new T.Vector3(0, .25, .12))), arm: () => op(S.clone().addScaledVector(u, L1 * .40), dwars.clone().add(new T.Vector3(0, 0, .15))), rug: () => op(new T.Vector3(.10, .47, -.05), new T.Vector3(0, 0, -1)), taille: () => op(new T.Vector3(.05, .14, -.04), new T.Vector3(1, 0, .12)), heup: () => op(new T.Vector3(.05, zij ? .15 : .03, -.02), new T.Vector3(1, 0, .22)), lies: () => op(new T.Vector3(.17, zij ? .11 : .02, 0), new T.Vector3(.30, 0, 1)), borst: () => op(new T.Vector3(.05, zij ? .54 : .47, 0), new T.Vector3(0, .05, 1)), maag: () => op(new T.Vector3(.04, .20, 0), new T.Vector3(0, 0, 1)), voorschouder: () => op(new T.Vector3(.23, .60, 0), new T.Vector3(.25, .15, 1)), nek: () => op(S.clone().add(new T.Vector3(-.07, 0, .02)), new T.Vector3(0, 1, .1)) };
    (this.p ||= {})[key] = Z[naam](); return this.punt(this.p[key]);
  }
}

// Waar zit het aanraakpunt van een hand, gerekend vanaf de pols? In vectoren h (vingers) en p (handpalm), gemeten op het handmodel.
export function handmaat(geo, G) {
  const P = geo.attributes.position, zoek = (x0, y0, s, kant) => { let z = -1e9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i) - x0) < s && Math.abs(P.getY(i) - y0) < s) z = Math.max(z, P.getZ(i) * kant); return z; };
  const y = G[2][0][1] * .70, m = G[2][0]; return { palm: [y, zoek(m[0] - .02, y, .03, 1), m[0] - .02], vlak: [m[1] * .92, zoek(m[0], m[1] * .92, .025, 1), m[0]], vuist: [m[1] + .036, .035, m[0]], wijs: [G[1][3][1] + .012, G[1][3][2], G[1][3][0]] };
}
