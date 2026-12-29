// Skelet, handen en vingers van Buis. De houdingen staan in gebaren.js.
import * as T from 'three';
import { POSES, VORM, S0, E0, W0 } from './gebaren.js';
const V = (a, s = 1) => new T.Vector3(a[0] * s, a[1], a[2]);
const GEWRICHT = [[[-0.091,0.035,-0.039],[-0.1434,0.112,-0.0462],[-0.1763,0.191,-0.0501],[-0.198,0.2554,-0.0452]],[[-0.0651,0.1994,0.0058],[-0.077,0.3128,0.004],[-0.0805,0.3779,-0.0107],[-0.0826,0.4338,-0.0107]],[[-0.0021,0.1994,0.0189],[-0.0035,0.324,0.0067],[0.0,0.4037,-0.0067],[0.0,0.4639,-0.0067]],[[0.0511,0.1854,0.0098],[0.063,0.2988,0.0076],[0.0714,0.3779,-0.0046],[0.0735,0.4352,-0.0046]],[[0.098,0.1679,-0.0065],[0.1239,0.2484,-0.0021],[0.1413,0.3016,-0.008],[0.1504,0.3562,-0.008]]];
const Z = new T.Vector3(0, 0, 1);

export class Lijf {
  constructor(mesh, hand) {
    const bones = [], add = (par, pos) => { const b = new T.Bone(); b.userData.w = pos.clone(); b.position.copy(pos); if (par) { b.position.sub(par.userData.w); par.add(b); } bones.push(b); return b; };
    this.hips = add(null, new T.Vector3(0, -.45, 0)); this.chest = add(this.hips, new T.Vector3(0, -.1, 0)); this.arms = {};
    for (const [k, s] of [['r', 1], ['l', -1]]) {
      const S = V(S0, s), E = V(E0, s), W = V(W0, s), a = { s }; // sh en eh zijn hulpbotten met de halve draaiing, zo houden schouder en elleboog hun volume
      a.sh = add(this.chest, S); a.up = add(this.chest, S); a.eh = add(a.up, E); a.f1 = add(a.up, E); a.f2 = add(a.f1, E.clone().lerp(W, .55)); a.hand = add(a.f2, W);
      a.uD = E.clone().sub(S).normalize(); a.fD = W.clone().sub(E).normalize(); a.hD = a.fD.clone(); a.pD = V([-.88, -.09, -.47], s).normalize().applyQuaternion(new T.Quaternion().setFromUnitVectors(V([.05, -.955, .29], s).normalize(), a.fD));
      this.maakHand(a, hand);
      a.now = {}; a.vel = {}; for (const c of 'bohp') { a.now[c] = V(POSES.rust.r[c], s); a.vel[c] = new T.Vector3(); } a.now.k = [...VORM.los.k]; a.now.w = .22; this.arms[k] = a;
    }
    const m = this.mesh = new T.SkinnedMesh(mesh.geometry, mesh.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.add(this.hips); m.updateMatrixWorld(true); m.bind(new T.Skeleton(bones)); this.group = m;
    this.pose = 'rust'; this.t = 0; this.op = 0; this.beat = 0; this.hold = 1e9; this.T = 0; this.spiegel = false; this.kracht = 1; this.kantel = 0; this.R = { x: 0, y: 0, z: 0, schuif: 0, hup: 0, op: 0, kop: [0, 0, 0] };
  }
  // Losse hand met vijf vingers en drie gewrichten per vinger. Het model is een rechterhand, links is gespiegeld.
  maakHand(a, src) {
    const mx = -a.s, geo = src.geometry.clone(); if (mx < 0) { for (const n of ['position', 'normal']) { const x = geo.attributes[n]; for (let i = 0; i < x.count; i++) x.setX(i, -x.getX(i)); } const I = geo.index; for (let i = 0; i < I.count; i += 3) { const k = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, k); } }
    { const x = geo.attributes.position; for (let i = 0; i < x.count; i++) { const y = x.getY(i); if (y < .012) { const f = 1 - Math.min(.5, (.012 - y) * 5.2); x.setX(i, x.getX(i) * f); x.setZ(i, x.getZ(i) * f); } } } // pols loopt smal toe, zodat hij in de manchet verdwijnt
    const g = new T.Group(), root = new T.Bone(), bones = [root], P = new T.Vector3(0, 0, -1); g.add(root);
    a.fing = GEWRICHT.map((j, i) => { const p = j.map(v => new T.Vector3(v[0] * mx, v[1], v[2])), D = p[3].clone().sub(p[0]).normalize(), b = []; let par = root, at = new T.Vector3();
      for (let k = 0; k < 3; k++) { const x = new T.Bone(); x.position.copy(p[k]).sub(at); at = p[k]; par.add(x); par = x; b.push(x); bones.push(x); }
      return { b, hoek: Math.atan2(D.x, D.y), ax: D.clone().cross(i ? P : new T.Vector3(.8 * mx, 0, -.6)).normalize() }; });
    const m = new T.SkinnedMesh(geo, src.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); g.updateMatrixWorld(true); m.bind(new T.Skeleton(bones));
    const y = a.hD.clone(), z = a.pD.clone().addScaledVector(y, -a.pD.dot(y)).normalize().negate(); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)); g.scale.setScalar(.87); g.position.copy(a.hD).multiplyScalar(.012); a.hand.add(g); a.g = g;
  }
  // Speel een gebaar, en ga daarna naar 'dan'.
  // De gebarende arm zit rechts in beeld, of links als spiegel aan staat.
  doe(naam, sec = 1.6, dan = 'rust', spiegel = this.spiegel) { if (!POSES[naam]) naam = 'rust'; if (naam !== this.pose || spiegel !== this.spiegel) this.T = 0; this.pose = naam; this.spiegel = spiegel; this.hold = sec; this.next = dan; }
  ruim() { return POSES[this.pose].ruim || .9; }
  tik() { this.beat = 1; }
  tick(dt, t, q) {
    this.hold -= dt; this.T += dt; if (this.hold < 0) { const n = this.next || 'rust'; if (n !== this.pose) this.T = 0; this.pose = n; this.next = 'rust'; this.hold = n === 'rust' ? 1e9 : 3.2; }
    this.beat *= Math.exp(-dt * 5); this.t += dt; const P = POSES[this.pose], T_ = this.T, sg = this.spiegel ? -1 : 1, kr = this.kracht;
    // romp: doel uit de houding, vloeiend benaderd
    const ro = P.romp || {}, D = { x: ro.x || 0, y: ro.y || 0, z: ro.z || 0, schuif: ro.schuif || 0, hup: 0, op: ro.op || 0, kop: [...(ro.kop || [0, 0, 0])] }, R = this.R; P.ra?.(D, T_); const e_ = Math.min(1, dt * 11);
    for (const c of ['x', 'hup', 'op']) R[c] += (D[c] - R[c]) * e_; for (const c of ['y', 'z', 'schuif']) R[c] += (D[c] * (c === 'z' ? -sg : sg) - R[c]) * e_; R.kop[0] += (D.kop[0] - R.kop[0]) * e_; R.kop[1] += (D.kop[1] * sg - R.kop[1]) * e_; R.kop[2] += (-D.kop[2] * sg - R.kop[2]) * e_; this.op = R.op;
    const v = new T.Vector3(), Q = () => new T.Quaternion();
    for (const k of ['r', 'l']) {
      const a = this.arms[k], s = a.s, rol = this.spiegel ? (k === 'r' ? 'l' : 'r') : k, g = P[rol], n = a.now, A = { b: [...g.b], o: [...g.o], h: [...g.h], p: g.p };
      if (P.a) { P.a(A, T_, rol); if (kr < 1) for (const c of 'boh') A[c] = A[c].map((x, i) => g[c][i] + (x - g[c][i]) * kr); }
      for (const c of 'bohp') {
        v.set(A[c][0] * s, A[c][1], A[c][2]).normalize();
        if (c === 'o' && P !== POSES.rust) { v.y += this.beat * .16; v.x += Math.sin(t * 1.3 + s) * .025; } if (c === 'b') { v.x += Math.sin(t * .9 + s) * .012 * s; v.z += Math.sin(t * .7) * .015; }
        // hangende armen blijven naar beneden wijzen als hij scheef staat
        if (c !== 'p' && v.y < -.5) v.x += this.kantel * (c === 'b' ? .55 : .85);
        const f = c === 'b' ? 95 : c === 'o' ? 130 : 170, d = c === 'b' ? 14 : c === 'o' ? 15 : 17; if (q) { a.vel[c].addScaledVector(v.sub(n[c]), f * dt).multiplyScalar(Math.exp(-d * dt)); n[c].addScaledVector(a.vel[c], dt); } else n[c].copy(v);
      }
      const vm = VORM[g.v], fx = i => P.f ? P.f(i, T_, rol) * (rol === 'r' || this.pose === 'typ' ? 1 : 0) : 0, e = q ? Math.min(1, dt * 9) : 1; vm.k.forEach((x, i) => n.k[i] += (x + fx(i) - n.k[i]) * Math.min(1, e * (1.7 - i * .1))); n.w += (vm.w - n.w) * e;
      const b = n.b.clone().normalize(), o = n.o.clone().normalize(), h = n.h.clone().normalize(), p = n.p.clone().addScaledVector(h, -n.p.dot(h)).normalize();
      const qu = Q().setFromUnitVectors(a.uD, b), qf = Q().setFromUnitVectors(a.fD.clone().applyQuaternion(qu), o).multiply(qu);
      const B = (h, p) => { p = p.clone().addScaledVector(h, -p.dot(h)).normalize(); return new T.Matrix4().makeBasis(h, p, new T.Vector3().crossVectors(h, p)); };
      const qh = Q().setFromRotationMatrix(B(h, p).multiply(B(a.hD, a.pD).transpose()));
      const r = qf.clone().invert().multiply(qh); if (r.w < 0) r.set(-r.x, -r.y, -r.z, -r.w); const pr = r.x * a.fD.x + r.y * a.fD.y + r.z * a.fD.z, ang = 2 * Math.atan2(pr, r.w);
      const q1 = qf.clone().multiply(Q().setFromAxisAngle(a.fD, ang * .3)), q2 = qf.clone().multiply(Q().setFromAxisAngle(a.fD, ang * .8));
      a.up.quaternion.copy(qu); a.f1.quaternion.copy(qu).invert().multiply(q1); a.f2.quaternion.copy(q1).invert().multiply(q2); a.hand.quaternion.copy(q2).invert().multiply(qh);
      // sleutelbeen: gaat de arm omhoog, dan schuift de schouder mee omhoog en naar binnen; naar voren reiken trekt hem naar voren
      const hef = Math.max(0, b.y + .25), S_ = a.up.position.copy(V(S0, s)).sub(this.chest.userData.w); S_.y += this.op + hef * .075; S_.x -= s * hef * .035; S_.z += Math.max(0, b.z - .3) * .05;
      a.sh.position.copy(S_); a.sh.quaternion.identity().slerp(qu, .5); a.eh.quaternion.identity().slerp(a.f1.quaternion, .5);
      a.fing.forEach((f, i) => { const c = n.k[i] + Math.sin(t * 1.1 + i * .7 + s) * .025 * q, m = i ? [.95, 1.15, .7] : [.45, .6, .8];
        f.b.forEach((x, j) => x.quaternion.setFromAxisAngle(f.ax, c * m[j])); if (i) f.b[0].quaternion.premultiply(Q().setFromAxisAngle(Z, f.hoek * (1 - n.w))); });
    }
  }
  punten(k) { const a = this.arms[k], g = b => b.getWorldPosition(new T.Vector3()); return [g(a.up), g(a.f1), g(a.hand), a.hand.localToWorld(V([.0, -.2, .05], a.s))]; }
}
