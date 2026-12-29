// Tastzin. Ieder lijf bestaat hier uit eenvoudige vormen (romp, bovenarm, onderarm, hand, bovenbeen, onderbeen, voet en de televisie).
// Daarmee weten ze waar de ander is, blijven ze uit elkaar, en merkt de een het als de ander hem echt aanraakt.
import * as T from 'three';
const V3 = () => new T.Vector3(), klem = (x, a, b) => Math.min(b, Math.max(a, x)), W = (b, uit) => uit.setFromMatrixPosition(b.matrixWorld);
const MAAT = { hij: { romp: .235, zij: .115, heup: .225, arm: .098, onder: .072, hand: .055, dij: .135, scheen: .095 }, zij: { romp: .195, zij: .10, heup: .215, arm: .088, onder: .062, hand: .046, dij: .13, scheen: .09 } };

// Alle lichaamsdelen van een figuur als kapsels: a naar b met straal r.
export function delen(b, wie) {
  const L = b.lijf, B = b.benen, m = MAAT[wie], D = b.delen ||= {}, zet = (n, r) => D[n] ||= { deel: n, a: V3(), b: V3(), r }; let k;
  for (const s of [-1, 1]) { k = zet('romp' + s, m.romp); L.chest.localToWorld(k.a.set(s * m.zij, .16, 0)); L.chest.localToWorld(k.b.set(s * m.zij, .66, -.02)); }
  k = zet('heup', m.heup); L.hips.localToWorld(k.a.set(-.13, .12, 0)); L.hips.localToWorld(k.b.set(.13, .12, 0));
  for (const q of 'rl') {
    const a = L.arms[q], v = B.b[q]; k = zet('arm' + q, m.arm); W(a.up, k.a); W(a.f1, k.b); k = zet('onder' + q, m.onder); W(a.f1, k.a); W(a.hand, k.b); k = zet('hand' + q, m.hand); W(a.hand, k.a); a.hand.localToWorld(k.b.copy(a.hD).multiplyScalar(.24));
    k = zet('dij' + q, m.dij); W(v.dij, k.a); W(v.sch, k.b); k = zet('scheen' + q, m.scheen); W(v.sch, k.a); W(v.vt, k.b); k = zet('voet' + q, .085); W(v.vt, k.a); W(v.tn, k.b); k.a.y -= .09;
  }
  return D;
}
const p1 = V3(), p2 = V3(), d1 = V3(), d2 = V3(), r_ = V3();
// Kortste afstand tussen twee kapsels. uit = richting van y naar x, pt = raakpunt.
export function afstand(x, y, uit, pt) {
  d1.subVectors(x.b, x.a); d2.subVectors(y.b, y.a); r_.subVectors(x.a, y.a); const a = d1.dot(d1) || 1e-6, e = d2.dot(d2) || 1e-6, f = d2.dot(r_), c = d1.dot(r_), b = d1.dot(d2), n = a * e - b * b; let s = n > 1e-7 ? klem((b * f - c * e) / n, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = klem(-c / a, 0, 1); } else if (t > 1) { t = 1; s = klem((b - c) / a, 0, 1); }
  p1.copy(x.a).addScaledVector(d1, s); p2.copy(y.a).addScaledVector(d2, t); uit.subVectors(p1, p2); const l = uit.length(); uit.divideScalar(l || 1); pt?.copy(p2).addScaledVector(uit, y.r); return l - x.r - y.r;
}
// Raakpunten op de ander: plek op de huid en de richting naar buiten. r = +1 als de ander rechts staat.
export const PLEK = {
  schouder: (o, r, q) => { const a = o.lijf.arms[r > 0 ? 'l' : 'r']; return [W(a.up, q).add(V3().set(-r * .03, .10, .03)), V3().set(-r * .35, .93, .1).normalize()]; },
  arm: (o, r, q) => { const D = o.delen['arm' + (r > 0 ? 'l' : 'r')]; return [q.lerpVectors(D.a, D.b, .42).add(V3().set(-r * D.r * .8, 0, D.r * .6)), V3().set(-r * .8, 0, .6).normalize()]; },
  ver: (o, r, q) => { const D = o.delen['arm' + (r > 0 ? 'r' : 'l')]; return [q.lerpVectors(D.a, D.b, .22).add(V3().set(r * D.r * .3, .02, -D.r)), V3().set(r * .3, 0, -.95).normalize()]; },
  rug: (o, r, q) => { o.lijf.chest.localToWorld(q.set(-r * .06, .60, -.33)); return [q, V3().set(0, 0, -1).transformDirection(o.lijf.chest.matrixWorld)]; },
  wang: (o, r, q) => { const x = r > 0 ? -1 : 1; o.head.localToWorld(q.set(x * .80, -.08, .05)); return [q, V3().set(x, 0, 0).transformDirection(o.head.matrixWorld)]; },
  taille: (o, r, q, k) => { o.lijf.chest.localToWorld(q.set(k * .29, .22, .06)); return [q, V3().set(k, 0, .15).transformDirection(o.lijf.chest.matrixWorld)]; },
  nek: (o, r, q, k) => { o.lijf.chest.localToWorld(q.set(k * .30, .80, .04)); return [q, V3().set(0, 1, 0)]; }
};
