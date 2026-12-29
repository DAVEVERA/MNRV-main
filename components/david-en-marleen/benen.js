// Benen: heup, knie, enkel en tenen. De voeten staan echt op de vloer. Verplaatst het lijf zich, dan zet hij een stap,
// en zakt of leunt het lijf, dan buigen de knieën vanzelf mee.
import * as T from 'three';
import { VLOER } from './toneel.js';
const V = (a, s = 1) => new T.Vector3(a[0] * s, a[1], a[2]), sin = Math.sin, abs = Math.abs, PI = Math.PI, klem = (x, a, b) => Math.min(b, Math.max(a, x)), draaiY = (v, y) => v.applyAxisAngle(OP, y), OP = new T.Vector3(0, 1, 0), VOOR = new T.Vector3(0, 0, 1), BREED_ = new T.Vector3(1, 0, 0);
// Ieder een eigen stand en loop. uit = tenen naar buiten, wieg = heupen in de loop, hef = hoe hoog de voet komt.
const STAND = { hij: { r: [.03, .015, .20], l: [.03, -.015, .20], hef: .085, wieg: .02, tempo: .36, knie: .12 }, zij: { r: [.0, .02, .15], l: [.0, -.02, .15], hef: .075, wieg: .035, tempo: .34, knie: .04 } };
// Losse beenbewegingen: geeft de voet een verschuiving [x naar buiten, y omhoog, z naar voren, hiel omhoog (min = teen omhoog), draai].
const BEEN = {
  voetje: { a: T_ => [.30 + .07 * sin(T_ * 7), .015, .06, .12, 0], heup: .04 },
  kruis: { a: () => [-.42, .02, .14, .95, -.1], heup: .05 },
  knie: { a: T_ => [.02, .62 + sin(T_ * 7) * .05, .34, .35, 0], heup: .05 },
  schop: { a: T_ => { const u = klem(T_ / .55, 0, 1), k = sin(u * PI); return u < .35 ? [0, .10 * u / .35, -.34 * u / .35, .7 * u / .35, 0] : [0, .10 + k * .26, -.34 + (u - .35) / .65 * 1.0 * (T_ < .9 ? 1 : Math.max(0, 1 - (T_ - .9) * 4)), .2, 0]; }, heup: .04 },
  teen: { beide: true, a: () => [0, 0, 0, .62, 0] },
  schuif: { a: T_ => [.30 * Math.min(1, T_ * 3), 0, 0, 0, .15], heup: .03 }
};

export class Benen {
  constructor(lijf, bron, BOT, wie) {
    this.lijf = lijf; const hips = this.hips = lijf.hips, o0 = hips.userData.w, bones = [hips]; this.st = STAND[wie]; this.b = {};
    for (const [k, s] of [['r', 1], ['l', -1]]) {
      const [H, K, A, N] = BOT.map(p => V(p, s)), bot = (par, p, q) => { const b = new T.Bone(); b.position.copy(p).sub(q); par.add(b); bones.push(b); return b; }, dij = bot(hips, H, o0), kh = bot(dij, K, H), sch = bot(dij, K, H), vt = bot(sch, A, K), tn = bot(vt, N, A);
      this.b[k] = { s, dij, kh, sch, vt, tn, H: H.clone().sub(o0), L1: K.distanceTo(H), L2: A.distanceTo(K), u: K.clone().sub(H).normalize(), f: A.clone().sub(K).normalize(), A, N, enkel: A.y - VLOER, teen: N.clone().sub(A), hiel: new T.Vector3(0, VLOER - A.y, -.16), p: new T.Vector3(A.x, 0, A.z), yaw: 0, y: 0, hoog: 0, u_: -1, van: new T.Vector3(), yv: 0, e: [0, 0, 0, 0, 0] };
    }
    const m = this.mesh = new T.SkinnedMesh(bron.geometry, bron.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; lijf.mesh.add(m); lijf.mesh.updateMatrixWorld(true); m.bind(new T.Skeleton(bones)); this.zak = .02; this.plof = 0; this.loopF = 0; this.gang = 0; this.heupZ = 0; this.naam = ''; this.sec = 0; this.T = 0; this.kant = 'r';
  }
  doe(naam, sec = 1.6, kant = Math.random() < .5 ? 'r' : 'l') { if (!BEEN[naam]) return; this.naam = naam; this.sec = sec; this.T = 0; this.kant = kant; }
  // Waar de voet hoort te staan bij deze stand van het lijf.
  thuis(k, B, uit) { const v = this.b[k], [x, z, y] = this.st[k]; uit.set(v.A.x + v.s * (x + (this.breed || 0)), 0, v.A.z + z); draaiY(uit, B.yaw); uit.x += B.x; uit.z += B.z || 0; return B.yaw + v.s * y; }
  zet(B) { for (const k of 'rl') { const v = this.b[k]; v.yaw = this.thuis(k, B, v.p); v.u_ = -1; } }
  // B = { x, z, yaw, vx, lucht, vrij, haast, wip } : plek van het lijf, snelheid, hoogte van een sprong, los van de vloer, kleine snelle pasjes, kantelen op hak of teen
  tick(dt, B, root, q) {
    const { b, st } = this, d = new T.Vector3(), w = new T.Vector3(), Q = () => new T.Quaternion(); this.T += dt; const G = this.T < this.sec ? BEEN[this.naam] : null, env = G ? klem(Math.min(this.T * 6, (this.sec - this.T) * 5), 0, 1) : 0; if (!this.klaar) { this.klaar = true; this.zet(B); }
    let steun = 0;
    if (B.gang) { const g = B.gang, bezig = b.r.u_ >= 0 || b.l.u_ >= 0; g.wacht = (g.wacht || 0) - dt;
      if (!g.begin) { g.begin = 1; for (const k of 'rl') { const v = b[k]; if (v.u_ < 0) continue; this.thuis(k, B, v.naar ||= new T.Vector3()); v.hef_ = .05; v.h0 = 0; v.teenop = .1; v.ver = v.van.distanceTo(v.naar); g.laatst = k; } } // een voet die nog in de lucht was, landt eerst
      if (!bezig && g.wacht <= 0) {
        const pas = g.pas = klem(.34 + .40 * abs(g.v), .30, 1.15), D = k => (this.thuis(k, B, w), (w.x - b[k].p.x) * g.r), k = g.laatst ? (g.laatst === 'r' ? 'l' : 'r') : D('r') > D('l') ? 'r' : 'l', v = b[k], duur = klem(pas * .74 / Math.max(.6, abs(g.v)), .27, .46);
        const doel = new T.Vector3(); this.thuis(k, { ...B, x: g.straks(duur) + g.r * pas * .42 }, doel); const max = new T.Vector3(); this.thuis(k, { ...B, x: g.eind }, max); if ((doel.x - max.x) * g.r > 0) doel.x = max.x;
        if ((doel.x - v.p.x) * g.r > .05 || abs(doel.z - v.p.z) > .08) { v.u_ = 0; v.van.copy(v.p); (v.naar ||= new T.Vector3()).copy(doel); v.yv = v.yaw; v.duur = duur; v.ver = v.van.distanceTo(doel); v.hef_ = .05 + Math.min(.05, v.ver * .04); v.h0 = Math.max(0, v.til || 0); v.teenop = Math.min(.30, v.ver * .26); g.laatst = k; } else g.wacht = .05;
      }
    }
    for (const k of 'rl') {
      const v = b[k], yw = this.thuis(k, B, w), ander = b[k === 'r' ? 'l' : 'r'], rond = v.yaw -= 2 * PI * Math.round((v.yaw - yw) / (2 * PI)), doet = G && (G.beide || this.kant === k); let hoog = 0, hiel = 0;
      if (B.gang) { // lopen: om de beurt een voet, geland waar het lijf straks is
        const g = B.gang; v.land = Math.max(0, (v.land || 0) - dt * 6);
        if (v.u_ >= 0) { v.u_ = Math.min(1, v.u_ + dt / v.duur); const u = v.u_, e = u * u * (3 - 2 * u); v.p.lerpVectors(v.van, v.naar, e); v.yaw = v.yv + (yw - v.yv) * e; hoog = Math.pow(sin(u * PI), .9) * v.hef_; hiel = u < .45 ? v.h0 * (1 - u / .45) : -sin((u - .45) / .55 * PI / 2) * v.teenop; if (u >= 1) { v.u_ = -1; v.land = 1; g.wacht = g.pas * .10; } }
        else { hiel = -v.land * (v.teenop || 0); }
        v.hoog = hoog; v.hiel_ = hiel; for (let i = 0; i < 5; i++) v.e[i] *= Math.exp(-dt * 12); if (v.hoog < .03) steun++; continue;
      }
      if (B.vrij) { v.p.lerp(w, Math.min(1, dt * 26)); v.yaw += (yw - v.yaw) * Math.min(1, dt * 26); v.u_ = -1; hoog = B.lucht; hiel = Math.min(.5, .15 + B.lucht * 2.4); }
      else if (v.u_ >= 0) { // voet onderweg
        v.u_ = Math.min(1, v.u_ + dt / v.duur); const u = v.u_, g = u * u * (3 - 2 * u); w.x += klem((B.vx || 0) * .20, -.26, .26); v.p.lerpVectors(v.van, w, g); v.yaw = v.yv + (yw - v.yv) * g; hoog = sin(u * PI) * (st.hef + Math.min(.05, v.ver * .1)) * (B.haast ? .7 : 1); hiel = u < .5 ? sin(u * 2 * PI) * .42 : -sin((u - .5) * 2 * PI) * .16; if (u >= 1) { v.u_ = -1; v.rust_ = .5; ander.rust_ = Math.min(ander.rust_ || 0, .06); }
      } else { // voet staat: pas verzetten als het lijf te ver weg is
        const e = d.copy(w).sub(v.p).length(), dy = abs(yw - v.yaw), rijdt = abs(B.vx || 0) > .22, dr = B.haast ? .10 : rijdt ? .20 : .17; v.rust_ = (v.rust_ || 0) - dt; if ((v.rust_ <= 0 || e > .4) && (e > dr || dy > .5) && (ander.u_ < 0 || ander.u_ > .8 || e > .42) && !(ander.e_ > e && ander.u_ < 0 && !doet)) { v.u_ = 0; v.ver = e; v.van.copy(v.p); v.yv = v.yaw; v.duur = klem(st.tempo + .07 - e * .10 - Math.max(0, abs(B.vx || 0) - 1) * .09, .20, .44) * (B.haast ? .55 : 1); } v.e_ = e;
      }
      const E = doet ? G.a(this.T, v.s) : [0, 0, 0, 0, 0], f = 1 - Math.exp(-dt * 22); for (let i = 0; i < 5; i++) v.e[i] += (E[i] * (doet ? env : 0) - v.e[i]) * f;
      v.hoog = hoog + v.e[1]; v.hiel_ = hiel + v.e[3] + (B.wip || 0) * (v.u_ < 0 ? 1 : 0); if (v.hoog < .03) steun++;
    }
    // enkel in de wereld, met draaipunt bij de tenen (hiel omhoog) of de hiel (tenen omhoog)
    const enkel = (v, h, uit) => { const y = v.yaw + v.s * v.e[4], X = Q().setFromAxisAngle(BREED_, h), piv = h >= 0 ? w.copy(v.teen) : w.copy(v.hiel); uit.copy(piv).negate().applyQuaternion(X).add(piv); uit.x += 0; draaiY(uit, y); d.set(v.s * v.e[0], 0, v.e[2]); draaiY(d, B.yaw); uit.add(d); uit.x += v.p.x; uit.z += v.p.z; uit.y += v.enkel + VLOER + v.hoog; return uit; };
    // hoe ver moet het bekken zakken om met beide voeten de vloer te halen?
    root.updateMatrixWorld(true); let nodig = 0; const a = {}, Hw = new T.Vector3();
    for (const k of 'rl') { const v = b[k]; Hw.copy(v.H); this.hips.localToWorld(Hw); const M = v.L1 + v.L2 - .004; let h = v.hiel_; a[k] = enkel(v, h, new T.Vector3()); if (v.hoog < .03 && !B.vrij) for (let i = 0; i < 6 && v.e[3] > -.1 && h >= 0 && h < .55 && Hw.distanceTo(a[k]) > M + .05; i++) { h += .1; enkel(v, h, a[k]); } v.til = (v.til || 0) + (h - v.hiel_ - (v.til || 0)) * Math.min(1, dt * 14); h = v.hiel_ + v.til; enkel(v, h, a[k]); v.h = h; if (v.hoog < .05) { const hx = Math.hypot(Hw.x - a[k].x, Hw.z - a[k].z), op = Math.sqrt(Math.max(.2, M * M - hx * hx)); nodig = Math.max(nodig, Hw.y - a[k].y - op); } }
    if (B.vrij) nodig = Math.min(nodig, .02); this.plof += (0 - this.plof) * Math.min(1, dt * 9); const z = Math.max(0, nodig) + .012 - this.plof * .10; this.zak += (z - this.zak) * (q ? 1 - Math.exp(-dt * (z > this.zak ? 34 : 14)) : 1); root.position.y -= this.zak; root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(this.hips.matrixWorld).invert(), qi = Q().setFromRotationMatrix(inv), basis = (y, z) => { z = z.clone().addScaledVector(y, -z.dot(y)).normalize(); return new T.Matrix4().makeBasis(y, z, y.clone().cross(z)); };
    for (const k of 'rl') {
      const v = b[k], doel = a[k].applyMatrix4(inv).sub(v.H); let D = doel.length(); const mx = v.L1 + v.L2 - .003; D = klem(D, .5, mx); doel.normalize();
      const y = v.yaw + v.s * v.e[4], pool = d.set(sin(y) * .75 + v.s * st.knie, 0, 1).clone().applyQuaternion(qi), c = klem((v.L1 * v.L1 + D * D - v.L2 * v.L2) / (2 * v.L1 * D), -1, 1), e = pool.clone().addScaledVector(doel, -pool.dot(doel)).normalize(), kn = doel.clone().multiplyScalar(v.L1 * c).addScaledVector(e, v.L1 * Math.sqrt(1 - c * c)), bo = kn.clone().normalize(), on = doel.clone().multiplyScalar(D).sub(kn).normalize();
      const qd = Q().setFromRotationMatrix(basis(bo, e).multiply(basis(v.u, VOOR).transpose())), qs = Q().setFromRotationMatrix(basis(on, e).multiply(basis(v.f, VOOR).transpose()));
      v.dij.quaternion.copy(qd); v.sch.quaternion.copy(qd).invert().multiply(qs); v.kh.quaternion.identity().slerp(v.sch.quaternion, .5);
      const qv = Q().setFromAxisAngle(OP, y).multiply(Q().setFromAxisAngle(BREED_, v.h)); v.vt.quaternion.copy(qs).invert().multiply(qi.clone().multiply(qv)); v.tn.quaternion.setFromAxisAngle(BREED_, -Math.max(0, v.h) * .9);
    }
    const zw = B.gang ? klem((b.r.p.x - b.l.p.x) * B.gang.r / 1.0, -1, 1) * 2.6 : 0; this.lijf.zwier = (this.lijf.zwier || 0) + (zw - (this.lijf.zwier || 0)) * Math.min(1, dt * 9);
    // heupen: in de loop wiegen ze, en het gewicht rust op één been
    const kn_ = B.gang ? .6 : .5, loopt = b.r.u_ >= 0 || b.l.u_ >= 0; this.gang += ((loopt ? 1 : 0) - this.gang) * Math.min(1, dt * 6); const kant = b.r.u_ >= 0 ? -1 : b.l.u_ >= 0 ? 1 : 0, rust = (G?.heup || 0) * env * (this.kant === 'r' ? -1 : 1); this.heupZ += (kant * st.wieg * (B.gang ? 1.3 : .5) + rust - this.heupZ) * Math.min(1, dt * 9);
  }
  punt(k, wat) { return this.b[k][wat].getWorldPosition(new T.Vector3()); }
}
