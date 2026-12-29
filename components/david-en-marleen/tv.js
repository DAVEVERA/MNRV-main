// De televisie van Buis, opgebouwd in code. Maten komen uit de foto van de voorkant (1136 x 908).
import * as T from 'three';
const K = 1.6 / 1136, X = x => (x - 568) * K, Y = y => (454 - y) * K, HW = .8, HH = 454 * K, VZ = .62;
export const SCHERM = { x: X(462), y: Y(454), hw: 346 * K, hh: 336 * K, z: .545 };
// Bol getrokken rechthoek, zoals een oude beeldbuis.
export const bol = (u, v, s = SCHERM) => [u * s.hw * (1 - .052 * v * v), v * s.hh * (1 - .06 * u * u)];
const DRAAI = [[995, 315], [995, 468]], KLEIN = [[959, 98], [1031, 98], [957, 174], [1032, 174]];

const ring = (hw, hh, r, z, cx = 0, cy = 0, n = 8) => { const p = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; p.push([cx + sx * (hw - r) + Math.cos(a) * r, cy + sy * (hh - r) + Math.sin(a) * r, z]); } return p; };
// Verbindt ringen tot een huid. uv: 'foto' (voorkant) of 'hout' (nerf per vlak).
function loft(rings, uv, dicht) {
  const n = rings[0].length, idx = []; for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; idx.push(a, a + n, b, b, a + n, b + n); }
  const pos = rings.flat(); if (dicht) { const l = rings.at(-1), c = [0, 1, 2].map(k => l.reduce((s, p) => s + p[k], 0) / n), q = pos.push(...l, c) - 1, o = q - n; for (let i = 0; i < n; i++) idx.push(o + i, q, o + (i + 1) % n); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos.flat(), 3)); g.setIndex(idx); g.computeVertexNormals(); return vakUV(g, uv);
}
function vakUV(g, uv) {
  if (uv === 'foto') { const p = g.attributes.position, u = []; for (let i = 0; i < p.count; i++) u.push(p.getX(i) / 1.6 + .5, p.getY(i) / (HH * 2) + .5); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g; }
  g = g.toNonIndexed(); const p = g.attributes.position, u = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z);
    for (let k = 0; k < 3; k++) { a.fromBufferAttribute(p, i + k); if (x >= y && x >= z) u.push(a.z * .62 + .3, a.y * .62 + .5); else if (y >= z) u.push(a.z * .62 + .1, a.x * .62 + .5); else u.push(a.y * .62, a.x * .62 + .5); } }
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g;
}
const tex = d => new Promise((ok, nee) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; ok(t); }; i.onerror = nee; i.src = 'data:image/webp;base64,' + d; });

export async function maakTV(M) {
  const [voor, hout, achter] = await Promise.all([tex(M.voor), tex(M.hout), tex(M.achter)]), g = new T.Group(), tv = { groep: g };
  const mHout = new T.MeshPhysicalMaterial({ map: hout, color: '#a39a86', roughness: .5, clearcoat: .3, clearcoatRoughness: .35, bumpMap: hout, bumpScale: .6 });
  const mVoor = new T.MeshPhysicalMaterial({ map: voor, roughness: .52, clearcoat: .12, clearcoatRoughness: .5, color: '#f3e9d6' }), mAchter = new T.MeshStandardMaterial({ map: achter, roughness: .75 }), mPlastic = new T.MeshStandardMaterial({ color: '#35261f', roughness: .72 });
  const mZwart = new T.MeshStandardMaterial({ color: '#0f0f10', roughness: .55 }), mStaal = new T.MeshStandardMaterial({ color: '#c9c7c2', metalness: 1, roughness: .27 }), mMat = new T.MeshStandardMaterial({ color: '#8f8d88', metalness: 1, roughness: .45 });
  const add = (geo, mat, par = g) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  // kast
  add(loft([ring(HW - .012, HH - .012, .045, VZ), ring(HW - .003, HH - .003, .05, VZ - .006), ring(HW, HH, .052, VZ - .02), ring(HW, HH, .052, -.08), ring(HW - .012, HH - .012, .05, -.1)], 'hout'), mHout);
  add(loft([ring(HW - .012, HH - .012, .045, VZ), ring(X(1108), Y(31), .03, VZ), ring(X(1106), Y(33), .028, VZ - .012), ring(X(1100), Y(40), .02, VZ - .02)].reverse(), 'foto'), mVoor);
  // frontplaat met uitsparing
  const vorm = new T.Shape(ring(X(1100), Y(40), .02, 0).map(p => new T.Vector2(p[0], p[1]))), bx = X(460.5), by = Y(454), bw = 382.5 * K, bh = 374 * K;
  vorm.holes.push(new T.Path(ring(bw, bh, .028, 0, bx, by).reverse().map(p => new T.Vector2(p[0], p[1])))); const plaat = new T.ShapeGeometry(vorm); plaat.translate(0, 0, VZ - .02); add(vakUV(plaat, 'foto'), mVoor);
  // lijst rond het scherm, verzonken naar het glas
  const N = 12, buiten = (d, z) => ring(bw - d, bh - d, .028, z, bx, by, N);
  // extra punten op de lange zijden zodat de bolling rond loopt
  const dicht = r => r.flatMap((p, i) => { const q = r[(i + 1) % r.length]; return (i + 1) % (N + 1) ? [p] : Array.from({ length: 10 }, (_, k) => p.map((v, c) => v + (q[c] - v) * k / 10)); });
  const bolRand = (z, s) => dicht(ring(1, 1, .1, z, 0, 0, N)).map(([u, v]) => { const [a, b] = bol(u, v); return [SCHERM.x + a * s, SCHERM.y + b * s, z]; });
  add(loft([dicht(buiten(0, VZ - .02)), dicht(buiten(.003, VZ + .008)), dicht(buiten(.012, VZ + .012)), bolRand(SCHERM.z + .012, 1.008), bolRand(SCHERM.z - .01, .99)].reverse(), 'foto'), mVoor);
  // draaiknoppen
  tv.knoppen = DRAAI.map(([x, y], i) => { const k = new T.Group(); k.position.set(X(x), Y(y), VZ - .02); g.add(k); const cil = (r, r2, d, m, z) => { const c = new T.CylinderGeometry(r2, r, d, 48); c.rotateX(Math.PI / 2); c.translate(0, 0, z + d / 2); return add(c, m, k); };
    cil(.083, .08, .018, mZwart, 0); cil(.074, .07, .035, mMat, .012); cil(.066, .062, .012, mStaal, .046); cil(.044, .042, .012, mZwart, .05);
    const rib = new T.InstancedMesh(new T.BoxGeometry(.004, .004, .03), mZwart, 44), o = new T.Object3D(); for (let j = 0; j < 44; j++) { const a = j / 44 * Math.PI * 2; o.position.set(Math.cos(a) * .073, Math.sin(a) * .073, .03); o.rotation.z = a; o.updateMatrix(); rib.setMatrixAt(j, o.matrix); } k.add(rib);
    const b = new T.BoxGeometry(.136, .017, .022); b.translate(0, 0, .072); add(b, mStaal, k); k.userData = { hoek: i ? .3 : -.65, doel: i ? .3 : -.65, v: 0 }; k.rotation.z = k.userData.hoek; return k; });
  KLEIN.forEach(([x, y]) => { for (const [r, r2, d, m, z] of [[.031, .03, .01, mMat, 0], [.02, .018, .03, mStaal, .01]]) { const c = new T.CylinderGeometry(r2, r, d, 28); c.rotateX(Math.PI / 2); c.translate(X(x), Y(y), VZ - .02 + z + d / 2); add(c, m); } });
  // achterkast
  add(loft([ring(HW - .012, HH - .012, .05, -.1), ring(.765, .56, .05, -.1, 0, -.02)], 'hout'), mPlastic);
  add(loft([ring(.765, .56, .05, -.1, 0, -.02), ring(.675, .465, .05, -.8, 0, -.045), ring(.655, .445, .05, -.83, 0, -.045)], 'hout'), mHout);
  const kap = new T.PlaneGeometry(1.31, .89); kap.rotateY(Math.PI); kap.translate(0, -.045, -.831); const ku = kap.attributes.uv; for (let i = 0; i < 4; i++) ku.setXY(i, .08 + ku.getX(i) * .84, .06 + ku.getY(i) * .8); add(kap, mAchter);
  add(loft([ring(.31, .2, .04, -.82, 0, .0), ring(.29, .18, .04, -.93, 0, 0), ring(.275, .165, .035, -.945, 0, 0)], 'hout', true), mPlastic);
  const sl = new T.InstancedMesh(new T.BoxGeometry(.012, .016, .036), mZwart, 2 * 4 * 12), o = new T.Object3D(); let q = 0; for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) { const z = -.2 - c * .047, f = (-.1 - z) / .7; o.position.set(s * (.765 - .09 * f - .001), -.26 - r * .035, z); o.rotation.y = s * .128; o.updateMatrix(); sl.setMatrixAt(q++, o.matrix); } g.add(sl);
  const tule = new T.TorusGeometry(.035, .014, 10, 24); tule.rotateY(Math.PI / 2); tule.translate(-.757, .085, -.15); add(tule, mZwart);
  // onderstel
  add(loft([ring(.6, .42, .03, .04), ring(.62, .44, .03, .035), ring(.62, .44, .03, 0)], 'hout').rotateX(-Math.PI / 2).translate(0, -HH - .037, .13), mPlastic);
  // dichte bodem, anders kijk je van onderen de kast in
  const bodem = (w, d, y, z) => { const p = new T.PlaneGeometry(w, d); p.rotateX(Math.PI / 2); p.translate(0, y, z); add(p, mPlastic); }; bodem(1.24, .88, -HH - .036, .13); bodem(HW * 2 - .03, VZ + .08, -HH + .002, (VZ - .1) / 2); { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([-.745, -.572, -.09, .745, -.572, -.09, .655, -.503, -.81, -.655, -.503, -.81], 3)); b.setIndex([0, 2, 1, 0, 3, 2]); b.computeVertexNormals(); b.setAttribute('uv', new T.Float32BufferAttribute(8, 2)); add(b, new T.MeshStandardMaterial({ color: '#35261f', roughness: .72, side: T.DoubleSide })); }
  // rubberen manchet waar de hals de kast in gaat
  const rub = new T.LatheGeometry([[.4, .004], [1.17, .004], [1.165, -.012], [1.12, -.024], [1.07, -.032], [1.03, -.033], [1.0, -.026], [.985, 0]].map(([r, y]) => new T.Vector2(r, y)), 64); rub.scale(.222, 1, .198); rub.translate(0, -HH - .037, .007); rub.computeVertexNormals(); add(rub, new T.MeshStandardMaterial({ color: '#1b1a1a', roughness: .82, side: T.DoubleSide }));
  // antenne
  const top = tv.top = new T.Group(); top.position.set(0, HH, .15); g.add(top); const d = new T.SphereGeometry(.1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2); d.scale(1, .72, 1); add(d, mZwart, top); const v = new T.CylinderGeometry(.112, .118, .014, 36); v.translate(0, .007, 0); add(v, mPlastic, top);
  tv.sprieten = [-1, 1].map(s => { const h = new T.Group(); h.position.set(s * .028, .055, 0); h.rotation.z = -s * .56; top.add(h); let y = 0, par = h; const del = [];
    for (const [r, l] of [[.0105, .3], [.0078, .3], [.0052, .27]]) { const j = new T.Group(); j.position.y = y; par.add(j); const c = new T.CylinderGeometry(r, r, l, 12); c.translate(0, l / 2, 0); add(c, mStaal, j); const b = new T.CylinderGeometry(r * 1.25, r * 1.25, .012, 12); b.translate(0, l, 0); add(b, mMat, j); y = l; par = j; del.push(j); }
    const t = new T.SphereGeometry(.0135, 14, 10); t.translate(0, .27, 0); add(t, mStaal, par); add(new T.SphereGeometry(.024, 16, 12), mMat, h); return { h, del, s, x: 0, z: 0, vx: 0, vz: 0 }; });
  // draai knop i een stand verder
  tv.draai = (i, n = 1) => { tv.knoppen[i].userData.doel -= n * Math.PI / 6; };
  tv.prik = () => { const a = tv.sprieten[1]; a.vz += (Math.random() - .5) * .5; a.vx += (Math.random() - .5) * .5; };
  let ry = 0, rx = 0, wy = 0, wx = 0;
  tv.tick = (dt, hy, hx) => {
    if (dt <= 0) return; const ny = (hy - ry) / dt, nx = (hx - rx) / dt, ay = clamp((ny - wy) / dt, 60), ax = clamp((nx - wx) / dt, 60); ry = hy; rx = hx; wy = ny; wx = nx;
    for (const a of tv.sprieten) { a.vz += (-ay * a.s * .012 - ax * .01 * a.s - a.z * 260 - a.vz * 5) * dt; a.vx += (-ax * .16 - ay * .07 * a.s - a.x * 230 - a.vx * 5) * dt; a.z = clamp(a.z + a.vz * dt, .12); a.x = clamp(a.x + a.vx * dt, .12); a.del.forEach((j, i) => j.rotation.set(a.x * (.5 + i * .5), 0, a.z * (.5 + i * .5))); }
    for (const k of tv.knoppen) { const u = k.userData; u.v += ((u.doel - u.hoek) * 420 - u.v * 26) * dt; u.hoek += u.v * dt; k.rotation.z = u.hoek; }
  };
  return tv;
}
// Hals: ovaal, met schuine halsspieren, adamsappel en kuiltje, bekleed met huid.
export async function maakNek(d, ouder, stof) {
  // Eén doorlopende hals: begint diep in de kraag en eindigt in de televisie, zodat er nergens een rand te zien is.
  const t = await tex(d); t.wrapS = t.wrapT = T.MirroredRepeatWrapping; const nu = 72, nv = 60, y0 = .66, y1 = 1.24, p = [], uv = [], kl = [], idx = [], L = [[.66, .110, .080, -.004], [.80, .113, .087, .000], [.90, .121, .106, .006], [1.0, .122, .108, .004], [1.24, .124, .110, .004]];
  const G = (x, s) => Math.exp(-x * x / (2 * s * s)), S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let j = 0; j <= nv; j++) { const y = y0 + (y1 - y0) * j / nv; let k = 0; while (k < 3 && y > L[k + 1][0]) k++; const f = (y - L[k][0]) / (L[k + 1][0] - L[k][0]), w = f * f * (3 - 2 * f), m = c => L[k][c] + (L[k + 1][c] - L[k][c]) * w;
    for (let i = 0; i <= nu; i++) { const a = (i / nu - .5) * Math.PI * 2, sp = .42 + (y - .80) * 2.6, b = 1 + .028 * G(Math.abs(a) - sp, .20) * S(.76, .86, y) + .03 * G(a, .17) * G(y - .925, .03) - .03 * G(a, .16) * G(y - .80, .035); // a = 0 is voorkant
      p.push(Math.sin(a) * m(1) * b, y, m(3) + Math.cos(a) * m(2) * b); uv.push(.5 + a / Math.PI * .9, (y - y0) * 1.9); const s = 1 - .42 * S(.90, 1.05, y) - .30 * S(.84, .76, y); kl.push(s, s * .97, s * .95); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(kl, 3)); g.setIndex(idx); g.computeVertexNormals();
  // onderkant zit vast aan de romp, bovenkant draait en kantelt met de televisie mee
  const PV = new T.Vector3(0, .855, -.02), si = [], sw = []; for (let i = 0; i < p.length; i += 3) { const w = S(.78, .99, p[i + 1]); si.push(0, 1, 0, 0); sw.push(1 - w, w, 0, 0); }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
  const m = new T.SkinnedMesh(g, new T.MeshPhysicalMaterial({ map: t, vertexColors: true, color: stof.color, roughness: .58, bumpMap: t, bumpScale: 2.4, sheen: .25, sheenRoughness: .5, sheenColor: '#ff9a80', specularIntensity: .6 })); m.castShadow = true; m.receiveShadow = false; ouder.add(m); // geen harde schaduwrand op de hals, de donkerte zit zacht in de huid
  const b0 = new T.Bone(), b1 = new T.Bone(); b1.position.copy(PV); b0.add(b1); m.add(b0); m.frustumCulled = false; m.updateMatrixWorld(true); m.bind(new T.Skeleton([b0, b1])); m.top = b1; return m;
}
const clamp = (v, m) => Math.max(-m, Math.min(m, v));
