// Skelet, handen en vingers van Buis. De houdingen staan in gebaren.js.
import * as T from 'three';
import { horloge } from './sieraden.js';
import { Huid, handmaat } from './huid.js';
import { houdingen, polsdoel, menselijk, LOS, VORM } from './gebaren.js';
const V = (a, s = 1) => new T.Vector3(a[0] * s, a[1], a[2]);

// Op een smal scherm staan ze dicht op elkaar. Bij deze gebaren blijft de arm tussen hen in dan gewoon hangen.
const BREED = new Set(['spier', 'juich', 'golf', 'balans', 'verbaasd', 'oor', 'bel', 'fluister', 'zwaai', 'strek', 'antenne', 'disco', 'gitaar', 'opvang']);

// Maakt de armen korter of langer (armLang = deel van de oorspronkelijke lengte). Mouw en onderarm schuiven mee, de hand houdt zijn maat.
function korter(F, lijf, hand) {
  const f = F.armLang, S = V(F.S0), E = V(F.E0), W = V(F.W0), u = E.clone().sub(S), o = W.clone().sub(E), L1 = u.length(), p = lijf.attributes.position, J = lijf.attributes.skinIndex, G = lijf.attributes.skinWeight, v = new T.Vector3(), d = new T.Vector3(); u.normalize(); o.normalize();
  for (let i = 0; i < p.count; i++) for (const s of [1, -1]) {
    let boven = 0, onder = 0; for (let k = 0; k < 4; k++) { const j = J.getComponent(i, k) - (s > 0 ? 2 : 8), w = G.getComponent(i, k); if (j === 0 || j === 1) boven += w; else if (j > 1 && j < 6) onder += w; } if (boven + onder < .001) continue;
    v.set(p.getX(i) * s, p.getY(i), p.getZ(i)); const t1 = Math.min(L1, Math.max(0, d.copy(v).sub(S).dot(u))), t2 = Math.max(0, d.copy(v).sub(E).dot(o)), k = (1 - f) * (boven + onder); v.addScaledVector(u, -k * t1).addScaledVector(o, -k * t2); p.setXYZ(i, v.x * s, v.y, v.z);
  }
  const h = hand.attributes.position; for (let i = 0; i < h.count; i++) if (h.getY(i) < 0) h.setY(i, h.getY(i) * f); p.needsUpdate = h.needsUpdate = true;
  const E2 = S.clone().addScaledVector(E.clone().sub(S), f), W2 = E2.clone().addScaledVector(W.clone().sub(E), f); return { ...F, E0: E2.toArray(), W0: W2.toArray() };
}

export class Lijf {
  constructor(mesh, hand, figuur, nagels) {
    this.nagels = nagels;
    if (figuur.armLang) figuur = korter(figuur, mesh.geometry, hand.geometry);
    const { S0, E0, W0 } = this.F = figuur, POSES = this.POSES = houdingen(figuur);
    const bones = [], add = (par, pos) => { const b = new T.Bone(); b.userData.w = pos.clone(); b.position.copy(pos); if (par) { b.position.sub(par.userData.w); par.add(b); } bones.push(b); return b; };
    this.hips = add(null, new T.Vector3(0, -.45, 0)); this.chest = add(this.hips, new T.Vector3(0, -.1, 0)); this.arms = {};
    for (const [k, s] of [['r', 1], ['l', -1]]) {
      const S = V(S0, s), E = V(E0, s), W = V(W0, s), a = { s }; // sh en eh zijn hulpbotten met de halve draaiing, zo houden schouder en elleboog hun volume
      a.sh = add(this.chest, S); a.up = add(this.chest, S); a.eh = add(a.up, E); a.f1 = add(a.up, E); a.f2 = add(a.f1, E.clone().lerp(W, .5)); a.hand = add(a.f2, W);
      a.uD = E.clone().sub(S).normalize(); a.fD = W.clone().sub(E).normalize(); a.hD = a.fD.clone(); a.pD = V([-.88, -.09, -.47], s).normalize().applyQuaternion(new T.Quaternion().setFromUnitVectors(V([.05, -.955, .29], s).normalize(), a.fD));
      a.now = {}; a.vel = {}; for (const c of 'bohp') { a.now[c] = V(POSES.rust.r[c], s); a.vel[c] = new T.Vector3(); } a.now.k = [...VORM.los.k]; a.now.w = .22; this.arms[k] = a;
    }
    const af = (p, q) => Math.hypot(...p.map((x, i) => x - q[i])); this.L1 = af(E0, S0); this.L2 = af(W0, E0); this.kasten = []; for (let i = 0; i < (figuur.kast || []).length; i += 3) { const [c, h, r] = figuur.kast.slice(i, i + 3); this.kasten.push({ c: new T.Vector3(...c), h: new T.Vector3(...h).subScalar(r), r }); } this.kop = null; // stand van de televisie ten opzichte van de borst
    this.nek = add(this.chest, new T.Vector3(0, .855, -.02));
    const m = this.mesh = new T.SkinnedMesh(mesh.geometry, mesh.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.add(this.hips); m.updateMatrixWorld(true); m.bind(new T.Skeleton(bones)); this.group = m; this.maat = handmaat(hand.geometry, figuur.GEWRICHT); for (const k of 'rl') this.maakArm(this.arms[k], hand, m);
    this.pose = 'rust'; this.t = 0; this.op = 0; this.beat = 0; this.hold = 1e9; this.T = 0; this.spiegel = false; this.kracht = 1; this.kantel = 0; this.R = { x: 0, y: 0, z: 0, schuif: 0, hup: 0, op: 0, kop: [0, 0, 0] };
  }
  // Kledinglaag over het lijf: hangt aan dezelfde botten en beweegt dus precies mee.
  async vest(V_, L) {
    const g = await L.parseAsync(Uint8Array.from(atob(V_.model), c => c.charCodeAt(0)).buffer, ''); let o; g.scene.traverse(x => { if (x.isMesh) o = x; }); const geo = o.geometry; let s = 0; V_.DELEN.forEach((n, i) => { geo.addGroup(s, n, i); s += n; });
    const m = new T.SkinnedMesh(geo, V_.stoffen()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.mesh.add(m); m.bind(this.mesh.skeleton, this.mesh.bindMatrix); this.jas = m;
    // wat helemaal onder het vest zit (mouwen en rug) hoeft niet mee te tekenen, dan piept het ook nergens doorheen
    const B = this.mesh.geometry, p = B.attributes.position, I = B.index, uit = [], J = B.attributes.skinIndex, G = B.attributes.skinWeight; const weg = i => { let arm = 0; for (let k = 0; k < 4; k++) { const j = J.getComponent(i, k); if (j > 1 && j < 14) arm += G.getComponent(i, k); } const y = p.getY(i); return arm > .6 || (p.getZ(i) < -.05 && Math.abs(p.getX(i)) < .36 && y > .10 && y < .84); };
    for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (!t.every(weg)) uit.push(...t); } B.setIndex(uit);
  }
  // Echte arm: onderarm, pols en hand zijn één huid, van in de mouw tot de vingertoppen. De arm hangt aan dezelfde botten als het lijf.
  // Het model is een rechterarm (vingers omhoog, palm naar +z, duim naar +x), de andere kant is gespiegeld.
  maakArm(a, src, lijf) {
    const mx = -a.s, geo = src.geometry.clone(); if (mx < 0) { for (const n of ['position', 'normal']) { const x = geo.attributes[n]; for (let i = 0; i < x.count; i++) x.setX(i, -x.getX(i)); } const I = geo.index; for (let i = 0; i < I.count; i += 3) { const k = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, k); } }
    const y = a.hD.clone(), z = a.pD.clone().addScaledVector(y, -a.pD.dot(y)).normalize(), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z), y, z)), W = a.hand.userData.w; a.zD = z.clone();
    const bones = [a.f1, a.f2, a.hand], w = v => v.applyQuaternion(q);
    a.fing = this.F.GEWRICHT.map((j, i) => { const p = j.map(v => new T.Vector3(v[0] * mx, v[1], v[2])), D = p[3].clone().sub(p[0]).normalize(), b = []; let par = a.hand, at = new T.Vector3();
      for (let k = 0; k < 3; k++) { const x = new T.Bone(), c = w(p[k].clone()); x.position.copy(c).sub(at); at = c; par.add(x); par = x; b.push(x); bones.push(x); }
      return { b, tip: w(p[3].clone().sub(p[2])), hoek: Math.atan2(D.x, D.y), ax: w(D.clone().cross(i ? new T.Vector3(0, 0, 1) : new T.Vector3(-.8 * mx, 0, .6)).normalize()) }; });
    bones.push(a.up, a.eh); geo.applyMatrix4(new T.Matrix4().compose(W, q, new T.Vector3(1, 1, 1)));
    const m = new T.SkinnedMesh(geo, src.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; lijf.add(m); lijf.updateMatrixWorld(true); m.bind(new T.Skeleton(bones)); a.mesh = m;
    if (this.F.nagels && this.nagels) this.lak(a, w, mx);
    if (this.F.horloge && a.s < 0) { const u = horloge(...this.F.horloge); u.quaternion.copy(q); u.position.copy(W).addScaledVector(y, this.F.horloge[2]).sub(a.f2.getWorldPosition(new T.Vector3())); a.f2.add(u); }
  }
  // Gelakte nagels: gebogen plaatjes op het nagelbed, vast aan het laatste kootje. Een laag lak met blanke glans erover.
  lak(a, w, mx) {
    const mat = this.lakMat ||= new T.MeshPhysicalMaterial({ color: this.F.nagels, roughness: .32, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.5 });
    this.nagels.forEach((N, i) => { const j = this.F.GEWRICHT[i][2], n = N.p.length / 3, P = new Float32Array(n * 3), M = new Float32Array(n * 3), v = new T.Vector3(); for (let k = 0; k < n; k++) { w(v.set((N.p[k * 3] / 1e4 - j[0]) * mx, N.p[k * 3 + 1] / 1e4 - j[1], N.p[k * 3 + 2] / 1e4 - j[2])).toArray(P, k * 3); w(v.set(N.n[k * 3] * mx, N.n[k * 3 + 1], N.n[k * 3 + 2])).normalize().toArray(M, k * 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(M, 3)); const I = N.i.slice(); if (mx < 0) for (let k = 0; k < I.length; k += 3) [I[k + 1], I[k + 2]] = [I[k + 2], I[k + 1]]; g.setIndex(I); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; a.fing[i].b[2].add(m); });
  }
  // Speel een gebaar, en ga daarna naar 'dan'.
  // De gebarende arm zit rechts in beeld, of links als spiegel aan staat.
  doe(naam, sec = 1.6, dan = 'rust', spiegel = this.spiegel) { if (!this.POSES[naam]) naam = 'rust'; if (naam !== this.pose || spiegel !== this.spiegel) this.T = 0; this.pose = naam; this.spiegel = spiegel; this.hold = sec; this.next = dan; }
  // High five met de ander, die d verderop staat.
  vijf(d) { this.POSES.tik = this.tikhouding(d); const ver = d > .75; this.POSES.vijf = { r: polsdoel(this.F)({ t: ver ? [d - .06, .98, .24] : [d - .10, .66, .52], e: [.5, -.9, .1], h: [.12, 1, .1], p: [1, 0, .15], v: 'plat' }), l: LOS, romp: { x: .02, y: .16, kop: [-.03, 0, 0] }, ra(R, T) { R.hup += Math.exp(-((T - .62) ** 2) / .012) * .035; } }; }
  // Tikje tegen de ander.
  tikhouding(d) { return { r: polsdoel(this.F)({ t: [Math.max(.55, d - .22), .74, .34], e: [.4, -.95, .1], h: [.96, .1, .25], p: [0, -1, .1], v: 'wijs' }), l: LOS, romp: { x: .03, z: -.04, schuif: .05, y: .14 }, a(A, T, k) { if (k === 'r') { const s = Math.pow(Math.max(0, Math.sin(T * 9)), 2) * .3; A.b[0] += s; A.o[0] += s; } } }; }
  // Reik echt naar iets of iemand: doel() geeft elke tel waar de pols in de wereld heen moet, met richting van hand (h) en palm (p).
  // vrij = de hand mag tegen het lijf van de ander aan liggen.
  reik(k, doel, sec, v = 'dicht', e = [.5, -.9, .1], vrij = true) { (this.reiken ||= {})[k] = { doel, t: sec, v, e, vrij, T: 0 }; return this.reiken[k]; }
  los(k) { if (this.reiken) { if (k) delete this.reiken[k]; else this.reiken = {}; } }
  get reikt() { return this.reiken && (this.reiken.r || this.reiken.l); }
  // Hoe diep zit punt p (met straal r) in de televisie of in die van de ander? Geeft de duw naar buiten.
  // v = waar de hand net nog was: daar gaat hij ook weer naar toe, nooit dwars door de kast heen.
  diep(p, r, v, uit) {
    let best = 0; const q = this._q ||= new T.Vector3(), w = this._w ||= new T.Vector3(), n = this._n ||= new T.Vector3(), A = 'xyz';
    if (this.kopInv) for (const [K, kop, inv] of this.dozen) {
      q.copy(p).applyMatrix4(inv).sub(K.c); const ex = Math.abs(q.x) - K.h.x, ey = Math.abs(q.y) - K.h.y, ez = Math.abs(q.z) - K.h.z, mx = Math.max(ex, ey, ez); let d;
      if (mx > 0) { n.set(Math.max(0, ex), Math.max(0, ey), Math.max(0, ez)); d = n.length(); n.divideScalar(d); n.set(n.x * Math.sign(q.x), n.y * Math.sign(q.y), n.z * Math.sign(q.z)); d -= K.r; }
      else { w.copy(v).applyMatrix4(inv).sub(K.c); const e = [ex, ey, ez], f = [0, 1, 2].map(i => Math.abs(w.getComponent(i)) - K.h.getComponent(i)); let i = f.indexOf(Math.max(...f)); if (f[i] < -.03) i = e.indexOf(mx); n.set(0, 0, 0).setComponent(i, Math.sign((f[i] > -.03 ? w : q).getComponent(i)) || 1); d = (f[i] > -.03 && Math.sign(w.getComponent(i)) !== Math.sign(q.getComponent(i)) ? -Math.abs(q.getComponent(i)) - K.h.getComponent(i) : e[i]) - K.r; }
      const z = r - d * .505; if (z > best) { best = z; uit.copy(n).transformDirection(kop); }
    }
    { const e = this._e ||= new T.Vector3(), g = this._g ||= new T.Vector3(); q.copy(p).applyMatrix4(this.chest.matrixWorld);
      if (!this.bovenarm) { const z = this.huid.diep(q, r * .8, e); if (z > best) { best = z; uit.copy(e).transformDirection(this._ci ||= new T.Matrix4()); } }
      if (this.huid2 && !this.magAan) { const z = this.huid2.diep(q, r, g); if (z > best) { best = z; uit.copy(g).transformDirection(this._ci ||= new T.Matrix4()); } } }
    if (this.lijven && !this.magAan) for (const c of this.lijven) { // het lijf van de ander is ook niet doordringbaar
      const ab = this._ab ||= new T.Vector3(); q.copy(p).applyMatrix4(this.chest.matrixWorld); ab.subVectors(c.b, c.a); const t = Math.min(1, Math.max(0, w.subVectors(q, c.a).dot(ab) / (ab.lengthSq() || 1e-6))); n.copy(q).sub(c.a).addScaledVector(ab, -t); const l = n.length(), z = c.r + r - l; if (z > best) { best = z; n.divideScalar(l || 1); uit.copy(n).transformDirection(this._ci ||= new T.Matrix4()); }
    }
    if (this.rand && !this.eerstTv) { // de rand van het scherm: armen vouwen op tijd naar binnen
      const N = this.rand; q.copy(p).applyMatrix4(this.chest.matrixWorld); const s = Math.sign(q.x - N.cx) || 1, z = Math.min(.25, s * (q.x - N.cx) + r + .02 - N.hw * (1 - q.z / N.D)); if (z > best) { best = z; uit.copy(n.set(-s, 0, 0)).transformDirection(this._ci ||= new T.Matrix4()); }
    }
    return best;
  }
  // Houdt arm en hand buiten de televisie. b en o worden zo nodig bijgesteld, de elleboog buigt mee.
  buiten(a, S, b, o, h, p, dt) {
    const { L1, L2 } = this, E = S.clone().addScaledVector(b, L1), W = E.clone().addScaledVector(o, L2), doel = W.clone(), pos = (a.vw || W).clone(), u = new T.Vector3(), d = new T.Vector3(), e = new T.Vector3(), hint = E.clone(), x = h.clone().cross(p).multiplyScalar(-a.s), G = this.F.GEWRICHT, k = a.now.k;
    // punten van de hand ten opzichte van de pols: palm, knokkels, vingers met hun kromming
    const H = [[0, .03, 0, .05], [0, .11, 0, .05]]; for (const i of [0, 1, 2, 4]) { const j = G[i], l = Math.hypot(j[3][0] - j[0][0], j[3][1] - j[0][1]), dx = (j[3][0] - j[0][0]) / l, dy = (j[3][1] - j[0][1]) / l; H.push([j[0][0], j[0][1], j[0][2], .03]); for (const f of [.5, 1]) { const c = Math.max(0, k[i]) * (f === 1 ? 1.35 : .95), m = l * f * (1 - .16 * Math.min(1.6, c)), g = i ? Math.cos(c) : 1; H.push([j[0][0] + dx * m * g, j[0][1] + dy * m * g, j[0][2] + (i ? Math.sin(c) * m : 0), .026]); } }
    const D = H.map(v => new T.Vector3().addScaledVector(x, v[0]).addScaledVector(h, v[1]).addScaledVector(p, v[2])), los = () => { d.copy(pos).sub(S); let l = d.length(), m = L1 + L2 - .006; if (l > m) { d.multiplyScalar(m / l); pos.copy(S).add(d); l = m; } d.divideScalar(l || 1); const c = Math.min(1, Math.max(-1, (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l))); e.copy(hint).sub(S); e.addScaledVector(d, -e.dot(d)).normalize(); E.copy(S).addScaledVector(d, L1 * c).addScaledVector(e, L1 * Math.sqrt(1 - c * c)); };
    const weg = pos.distanceTo(doel), mag = a.klem ? Math.min(weg, (a.vd ? a.vd.distanceTo(doel) : 0) + 2.6 * dt) : weg, n = Math.max(1, Math.min(10, Math.ceil(mag / .05))), stap = doel.clone().sub(pos).multiplyScalar(weg > 1e-6 ? mag / weg / n : 0), q = new T.Vector3(), nu = new T.Vector3(); let raak = false;
    for (let i = 0; i < n; i++) {
      nu.copy(pos); pos.add(stap); for (let j = 0; j < 16; j++) {
        this.eerstTv = j > 6; los(); let z = 0, soort = 0, t; if (!a.eigenTv) D.forEach((v, m) => { t = this.diep(q.copy(pos).add(v), H[m][3] + .012, d.copy(nu).add(v), e); if (t > z) { z = t; soort = 0; u.copy(e); } }); // hand
        if (!a.eigenTv) for (const f of [.35, .7]) { t = this.diep(q.copy(E).lerp(pos, f), .062, q.clone(), e); if (t > z) { z = t; soort = 1; u.copy(e); } } this.bovenarm = true; t = this.diep(q.copy(E), .068, q.clone(), e); if (t > z) { z = t; soort = 2; u.copy(e); } t = this.diep(q.copy(S).lerp(E, .6), .07, q.clone(), e); if (t > z) { z = t; soort = 2; u.copy(e); } this.bovenarm = false;
        if (z < .001) break; raak = true; if (soort < 2) pos.addScaledVector(u, z * (soort ? 1.3 : 1.02)); if (soort) hint.copy(E).addScaledVector(u, z * 2.5);
      }
    }
    // Geen trilling: een correctie komt snel op, gaat langzaam weg en blijft liggen zolang het verschil heel klein is.
    { const kalm = (k, nieuw) => { const c = a[k] ||= new T.Vector3(), v = this._vk ||= new T.Vector3(); v.copy(nieuw).sub(c); const l = v.length(), dood = .012; if (l > dood) c.addScaledVector(v, (1 - dood / l) * (1 - Math.exp(-dt * (nieuw.length() > c.length() - .012 ? 20 : 3)))); else if (nieuw.lengthSq() < 1e-8) c.multiplyScalar(Math.exp(-dt * 4)); return c; };
      this.eerstTv = false; los(); const Ek = E.clone(), h0 = hint.clone(); hint.copy(S).addScaledVector(b, L1); los(); const E0_ = E.clone(), cw = kalm('cw', q.copy(pos).sub(doel)), ce = kalm('ce', Ek.sub(E0_)); pos.copy(doel).add(cw); los(); hint.copy(E).add(ce); raak = raak || cw.lengthSq() + ce.lengthSq() > 1e-6; }
    if (a.vw) { const m = 8 * dt + .01, l = pos.distanceTo(a.vw); if (l > m) { pos.lerpVectors(a.vw, pos, m / l); raak = true; } } // een hand schiet nooit ineens ergens anders heen
    this.eerstTv = false; los(); a.klem = raak || pos.distanceTo(doel) > .004; a.vw = (a.vw || new T.Vector3()).copy(pos); a.vd = (a.vd || new T.Vector3()).copy(doel);
    if (a.klem) { b.copy(E).sub(S).normalize(); o.copy(pos).sub(E).normalize(); }
  }
  // Een hand die op het eigen lijf rust: heup, borst, buik of schouder. Het punt zit vast aan de stof en beweegt dus mee.
  opLijf(d, k, s, t, duur, sleutel) {
    const ci = this._cr ||= new T.Matrix4(); ci.copy(this.chest.matrixWorld).invert(); const kant = d.over ? (k === 'r' ? 'l' : 'r') : k, [q, m] = this.huid.plek(d.plek, kant); q.applyMatrix4(ci); m.transformDirection(ci);
    const h = V(d.h, s); h.addScaledVector(m, -h.dot(m)).normalize(); if (d.tik) q.addScaledVector(m, Math.max(0, Math.sin((t - .7) * 7)) * .035 * (t > .7 && t < 1.6 ? 1 : 0)); return { q, h, p: m.negate(), e: d.e, maat: d.maat || this.maat.palm, T: t, in: duur, sleutel: sleutel || d.plek + kant, boog: d.over ? .16 : .10 };
  }
  // Elleboog en pols bij een doel voor de pols W, met de elleboog aan de kant van e.
  ik(S, W, e, b, o) { const { L1, L2 } = this, d = W.clone().sub(S), l0 = d.length(), l = Math.min(l0, L1 + L2 - .004); d.divideScalar(l0 || 1); const c = Math.min(1, Math.max(-1, (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l))), y = e.clone().addScaledVector(d, -e.dot(d)).normalize(); b.copy(d).multiplyScalar(c).addScaledVector(y, Math.sqrt(1 - c * c)).normalize(); o.copy(d).multiplyScalar(l).addScaledVector(b, -L1).normalize(); }
  // Draait de elleboog weg van romp, ander en televisies als de arm er anders doorheen zou gaan.
  vrijeElleboog(a, S, W, E) {
    const b = this._vb ||= new T.Vector3(), o = this._vo ||= new T.Vector3(), q = this._vq ||= new T.Vector3(), g = this._vg ||= new T.Vector3(), as = this._va ||= new T.Vector3(), M = this.chest.matrixWorld, best = [1e9, 0]; as.copy(W).sub(S).normalize();
    for (const h of [0, .3, -.3, .6, -.6, .95, -.95, 1.3, -1.3]) { this.ik(S, W, g.copy(E).applyAxisAngle(as, h), b, o); let k = Math.abs(h - (a.zd || 0)) * .030 + Math.abs(h) * .012; for (const [t, f, r] of [[0, .85, .06], [1, .10, .055], [1, .35, .05], [1, .6, .045], [1, .8, .04]]) { q.copy(S).addScaledVector(b, this.L1 * (t ? 1 : f)); if (t) q.addScaledVector(o, this.L2 * f); q.applyMatrix4(M); k += this.huid.diep(q, r, g); if (this.huid2) k += this.huid2.diep(q, r * .8, g); } if (k < best[0]) { best[0] = k; best[1] = h; } }
    a.zd = best[1]; a.zw = (a.zw || 0) + (best[1] - (a.zw || 0)) * .10; return E.applyAxisAngle(as, a.zw);
  }
  // Legt het aanraakpunt van de hand (palm, vuist, vingertop of vingerknijp) precies op q. Kan de pols niet zo ver draaien, dan
  // draait de hand minder en schuift de arm mee, zodat het contactpunt toch klopt.
  raakpunt(a, S, b, o, h, p, D, n, dt) {
    const s = a.s, X = new T.Vector3(), W = new T.Vector3(), R = (h_, p_) => new T.Matrix4().makeBasis(h_, p_, X.clone().crossVectors(h_, p_)); if (a.vast && a.vast.sleutel !== D.sleutel) a.vast = null; if (!a.vast) { const w = a.vw ? a.vw.clone() : S.clone().addScaledVector(b, this.L1).addScaledVector(o, this.L2); a.vast = { w, q: new T.Quaternion().setFromRotationMatrix(R(h, p)), sleutel: D.sleutel, tijd: 0, e: b.clone() }; a.zw = a.zd = 0; } a.vast.tijd += dt;
    const x = Math.min(1, a.vast.tijd / (D.in || .5)), u = x * x * (3 - 2 * x), E = a.vast.e.clone().lerp(V(D.e, s).normalize(), u).normalize(), ph = D.p.clone().addScaledVector(D.h, -D.p.dot(D.h)).normalize(), Q1 = new T.Quaternion().setFromRotationMatrix(R(D.h, ph)), Q0 = a.vast.q.clone().slerp(Q1, u), M = new T.Matrix4().makeRotationFromQuaternion(Q0), z = new T.Vector3(); M.extractBasis(h, p, z);
    let m = D.maat; if (m === 'greep') { const f = i => { const g = a.fing[i]; return a.hand.worldToLocal(g.b[2].localToWorld(g.tip.clone())); }, k = f(0).add(f(1)).multiplyScalar(.5); X.crossVectors(a.hD, a.pD); m = [k.dot(a.hD), k.dot(a.pD), -k.dot(X) * s]; } // precies tussen duim en wijsvinger
    const af = () => W.copy(D.q).addScaledVector(h, -m[0]).addScaledVector(p, -m[1]).addScaledVector(X.crossVectors(h, p), (m[2] || 0) * s);
    // de stand van de hand volgt vloeiend wat de pols toelaat; het contactpunt zelf klopt elk beeld
    menselijk(b, o, h, p, s, true); Q1.setFromRotationMatrix(R(h, p)); const lim = a.vast.lim ||= Q1.clone(); if (lim.angleTo(Q1) < .30 || (a.vast.tel = (a.vast.tel || 0) + 1) > 8) { lim.copy(Q1); a.vast.tel = 0; } // geen getwijfel tussen twee standen
    (a.vast.Q ||= a.vast.q.clone()).slerp(lim, 1 - Math.exp(-dt * 14)); M.makeRotationFromQuaternion(a.vast.Q).extractBasis(h, p, z);
    af(); W.lerpVectors(a.vast.w, W, u); if (D.boog) W.addScaledVector(D.p, -D.boog * Math.sin(Math.PI * u)); if (a.vw) { const m = 14 * dt + .01, l = W.distanceTo(a.vw); if (l > m) W.lerpVectors(a.vw, W, m / l); } if (this.huid) this.vrijeElleboog(a, S, W, E);
    this.ik(S, W, E, b, o); a.cw?.set(0, 0, 0); a.ce?.set(0, 0, 0);
    a.vw = (a.vw || new T.Vector3()).copy(S).addScaledVector(b, this.L1).addScaledVector(o, this.L2); a.vd = (a.vd || new T.Vector3()).copy(a.vw); a.klem = true;
    n.b.copy(b); n.o.copy(o); n.h.copy(h); n.p.copy(p); for (const c of 'bohp') a.vel[c].set(0, 0, 0);
  }
  ruim() { return this.POSES[this.pose].ruim || .9; }
  tik() { this.beat = 1; }
  tick(dt, t, q) {
    this.hold -= dt; this.T += dt; if (this.hold < 0) { const n = this.next || 'rust'; if (n !== this.pose) this.T = 0; this.pose = n; this.next = 'rust'; this.hold = n === 'rust' ? 1e9 : 3.2; }
    this.huid?.meet(); this.beat *= Math.exp(-dt * 5); this.t += dt; const POSES = this.POSES, S0 = this.F.S0, P = POSES[this.pose], T_ = this.T, sg = this.spiegel ? -1 : 1, kr = this.kracht;
    // romp: doel uit de houding, vloeiend benaderd
    const ro = P.romp || {}, D = { x: ro.x || 0, y: ro.y || 0, z: ro.z || 0, schuif: ro.schuif || 0, hup: 0, op: ro.op || 0, kop: [...(ro.kop || [0, 0, 0])] }, R = this.R; P.ra?.(D, T_); const e_ = Math.min(1, dt * 11);
    for (const c of ['x', 'hup', 'op']) R[c] += (D[c] - R[c]) * e_; for (const c of ['y', 'z', 'schuif']) R[c] += (D[c] * (c === 'z' ? -sg : sg) - R[c]) * e_; R.kop[0] += (D.kop[0] - R.kop[0]) * e_; R.kop[1] += (D.kop[1] * sg - R.kop[1]) * e_; R.kop[2] += (-D.kop[2] * sg - R.kop[2]) * e_; this.op = R.op;
    if (this.kop) { (this.kopInv ||= new T.Matrix4()).copy(this.kop).invert(); (this._ci ||= new T.Matrix4()).copy(this.chest.matrixWorld).invert(); this.dozen = this.kasten.map(K => [K, this.kop, this.kopInv]);
      if (this.kast2) { (this.kop2 ||= new T.Matrix4()).multiplyMatrices(this._ci, this.kast2.head.matrixWorld); (this.kop2Inv ||= new T.Matrix4()).copy(this.kop2).invert(); for (const K of this.kast2.lijf.kasten) this.dozen.push([K, this.kop2, this.kop2Inv]); } } // de televisie van de ander is net zo hard
    const v = new T.Vector3(), Q = () => new T.Quaternion();
    for (const k of ['r', 'l']) {
      const a = this.arms[k], s = a.s, rol = this.spiegel ? (k === 'r' ? 'l' : 'r') : k, g = this.smal === s && BREED.has(this.pose) ? P.smal || LOS : P[rol], n = a.now, A = { b: [...g.b], o: [...g.o], h: [...g.h], p: [...g.p] };
      if (P.a && (g !== LOS || P[rol] === LOS)) { P.a(A, T_, rol, this, s); if (kr < 1) for (const c of 'boh') A[c] = A[c].map((x, i) => g[c][i] + (x - g[c][i]) * kr); }
      let vast = null; const re = this.reiken?.[k]; if (re) { re.T += dt; if ((re.t -= dt) < 0) delete this.reiken[k]; else { // plek en richtingen in de wereld, omgerekend naar de borst
        const ci = this._cr ||= new T.Matrix4(); ci.copy(this.chest.matrixWorld).invert(); const D_ = re.doel(re.T); vast = { q: D_.q.clone().applyMatrix4(ci), h: D_.h.clone().transformDirection(ci), p: D_.p.clone().transformDirection(ci), e: D_.e || re.e, maat: D_.maat, T: re.T, in: re.in }; re.nu = D_; } }
      if (!vast && P.vast && g !== LOS) { const x = P.vast(T_, rol, this); if (x?.aan) vast = this.opLijf(x.aan, k, s, T_, x.in, x.sleutel); else if (x) vast = { q: V(x.q, s).sub(this.chest.userData.w), h: V(x.h, s).normalize(), p: V(x.p, s).normalize(), e: x.e, maat: x.maat, T: T_, in: .4 }; }
      if (!vast && g.aan && this.huid) vast = this.opLijf(g.aan, k, s, T_, .5);
      this.magAan = !!re?.vrij; a.eigenTv = !!re?.eigenTv;
      for (const c of 'bohp') {
        v.set(A[c][0] * s, A[c][1], A[c][2]).normalize();
        if (c === 'o' && P !== POSES.rust) { v.y += this.beat * .16; v.x += Math.sin(t * 1.3 + s) * .025; } if (c === 'b') { v.x += Math.sin(t * .9 + s) * .012 * s; v.z += Math.sin(t * .7) * .015; }
        // bij het lopen zwaait de arm tegen het been in
        if (this.zwier && !re && (this.pose === 'rust' || this.pose === 'gewicht')) v.z -= s * this.zwier * (c === 'b' ? .13 : c === 'p' ? 0 : .20);
        // hangende armen blijven naar beneden wijzen als hij scheef staat
        if (c !== 'p' && v.y < -.5) v.x += this.kantel * (c === 'b' ? .55 : .85);
        // wijst de arm de andere kant op, ga dan met een boog buitenom in plaats van dwars door het midden
        if (c !== 'p') { const l = n[c].length(), k_ = l ? n[c].dot(v) / l : 1; if (k_ < .1) { v.x += s * (.1 - k_) * .45; v.z += (.1 - k_) * 2.1; } if (l < .55 && l > 1e-4) n[c].multiplyScalar(.55 / l); }
        const f = c === 'b' ? 95 : c === 'o' ? 130 : 170, d = c === 'b' ? 14 : c === 'o' ? 15 : 17; if (q) { a.vel[c].addScaledVector(v.sub(n[c]), f * dt).multiplyScalar(Math.exp(-d * dt)); n[c].addScaledVector(a.vel[c], dt); } else n[c].copy(v);
      }
      const vm = VORM[re ? re.v : g.v], fx = i => P.f && !re ? P.f(i, T_, rol) * (rol === 'r' || this.pose === 'typ' ? 1 : 0) : 0, e = q ? Math.min(1, dt * 9) : 1; vm.k.forEach((x, i) => n.k[i] += (x + fx(i) - n.k[i]) * Math.min(1, e * (1.7 - i * .1))); n.w += (vm.w - n.w) * e;
      const b = n.b.clone().normalize(), o = n.o.clone().normalize(), h = n.h.clone().normalize(), p = n.p.clone().addScaledVector(h, -n.p.dot(h)).normalize();
      // sleutelbeen: gaat de arm omhoog, dan schuift de schouder mee omhoog en naar binnen; naar voren reiken trekt hem naar voren
      const hef = a.hef = (a.hef || 0) + (Math.max(0, b.y + .25) - (a.hef || 0)) * (q ? Math.min(1, dt * 12) : 1), S_ = a.up.position.copy(V(S0, s)).sub(this.chest.userData.w); S_.y += this.op + hef * (this.F.hef ?? .075); S_.x -= s * hef * .035; S_.z += Math.max(0, b.z - .3) * .05;
      if (!vast) menselijk(b, o, h, p, s);
      // geen gewricht draait sneller dan een mens kan: grote sprongen worden een vloeiende draai
      if (q && a.vorig && !vast) { const m = 13 * dt + .004; for (const [c, w] of [['b', b], ['o', o], ['h', h], ['p', p]]) { const oud = a.vorig[c], hoek = oud.angleTo(w); if (hoek > m) { const d = Q().setFromUnitVectors(oud, w), t = m / hoek; w.copy(oud).applyQuaternion(Q().slerp(d, t)); } } p.addScaledVector(h, -p.dot(h)).normalize(); }
      if (vast) this.raakpunt(a, S_, b, o, h, p, vast, n, dt); else { a.vast = null; if (this.kop) this.buiten(a, S_, b, o, h, p, dt); }
      if (!vast) menselijk(b, o, h, p, s, true); // na een botsing alleen nog de pols en onderarm
      { const u = a.vorig ||= { b: new T.Vector3(), o: new T.Vector3(), h: new T.Vector3(), p: new T.Vector3() }; u.b.copy(b); u.o.copy(o); u.h.copy(h); u.p.copy(p); }
      const qu = Q().setFromUnitVectors(a.uD, b), qf = Q().setFromUnitVectors(a.fD.clone().applyQuaternion(qu), o).multiply(qu);
      const B = (h, p) => { p = p.clone().addScaledVector(h, -p.dot(h)).normalize(); return new T.Matrix4().makeBasis(h, p, new T.Vector3().crossVectors(h, p)); };
      const qh = Q().setFromRotationMatrix(B(h, p).multiply(B(a.hD, a.pD).transpose()));
      const r = qf.clone().invert().multiply(qh); if (r.w < 0) r.set(-r.x, -r.y, -r.z, -r.w); const pr = r.x * a.fD.x + r.y * a.fD.y + r.z * a.fD.z, ang = 2 * Math.atan2(pr, r.w);
      const q1 = qf.clone().multiply(Q().setFromAxisAngle(a.fD, ang * .3)), q2 = qf.clone().multiply(Q().setFromAxisAngle(a.fD, ang * .8));
      a.up.quaternion.copy(qu); a.f1.quaternion.copy(qu).invert().multiply(q1); a.f2.quaternion.copy(q1).invert().multiply(q2); a.hand.quaternion.copy(q2).invert().multiply(qh);
      a.sh.position.copy(S_); a.sh.quaternion.identity().slerp(qu, .5); a.eh.quaternion.identity().slerp(a.f1.quaternion, .5);
      a.fing.forEach((f, i) => { const c = n.k[i] + Math.sin(t * 1.1 + i * .7 + s) * .025 * q, m = i ? [.95, 1.15, .7] : [.45, .6, .8];
        f.b.forEach((x, j) => x.quaternion.setFromAxisAngle(f.ax, c * m[j])); if (i) f.b[0].quaternion.premultiply(Q().setFromAxisAngle(a.zD, f.hoek * (1 - n.w))); });
    }
  }
  punten(k) { const a = this.arms[k], g = b => b.getWorldPosition(new T.Vector3()); return [g(a.up), g(a.f1), g(a.hand), a.hand.localToWorld(V([.0, -.2, .05], a.s))]; }
}
