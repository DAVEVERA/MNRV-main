// Sieraden van Marleen: een vierkant gouden horloge en twee gouden knoopjes op de televisie.
import * as T from 'three';
const goud = () => new T.MeshStandardMaterial({ color: '#e0b24f', metalness: 1, roughness: .24, envMapIntensity: 2.2 });
// Horloge in het stelsel van de hand: y = naar de vingers, z = handpalm. rx en rz = halve dikte van de pols.
export function horloge(rx, rz) {
  const g = new T.Group(), m = goud(), add = (geo, mat) => { const x = new T.Mesh(geo, mat); x.castShadow = x.receiveShadow = true; g.add(x); return x; };
  const n = 30, o = new T.Object3D(), rij = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), m, n * 3); let i = 0; rij.castShadow = true; rij.frustumCulled = false;
  for (let k = 0; k < n; k++) { const h = k / n * Math.PI * 2, x = Math.sin(h) * rx, z = -Math.cos(h) * rz, d = Math.hypot(Math.cos(h) * rx, Math.sin(h) * rz) * Math.PI * 2 / n * .86; for (let r = -1; r <= 1; r++) { o.position.set(x, r * .0125, z); o.rotation.y = -Math.atan2(Math.sin(h) * rz, Math.cos(h) * rx); o.scale.set(d, r ? .0105 : .0125, r ? .0065 : .008); o.updateMatrix(); rij.setMatrixAt(i++, o.matrix); } }
  g.add(rij);
  const vorm = (w, h, r) => { const s = new T.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
  const kast = new T.ExtrudeGeometry(vorm(.027, .031, .007), { depth: .011, bevelSize: .002, bevelThickness: .002, bevelSegments: 3 }); kast.translate(0, 0, rz - .002); kast.rotateY(Math.PI); add(kast, m);
  const c = document.createElement('canvas'); c.width = 128; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#f7f3e8'; x.fillRect(0, 0, 128, 150); x.strokeStyle = x.fillStyle = '#2b2a28'; x.lineWidth = 3; for (let k = 0; k < 12; k++) { x.save(); x.translate(64, 75); x.rotate(k * Math.PI / 6); x.fillRect(-2, -58, 4, k % 3 ? 10 : 17); x.restore(); } x.lineWidth = 5; x.beginPath(); x.moveTo(64, 75); x.lineTo(38, 58); x.stroke(); x.lineWidth = 3.5; x.beginPath(); x.moveTo(64, 75); x.lineTo(92, 42); x.stroke();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const w = new T.PlaneGeometry(.044, .052); w.rotateY(Math.PI); w.translate(0, 0, -rz - .0115); add(w, new T.MeshPhysicalMaterial({ map: t, roughness: .3, clearcoat: 1, clearcoatRoughness: .05 }));
  return g;
}
// Gouden knoopje: drie door elkaar gevlochten ringen.
export function knoopje(r = .042) { const g = new T.Group(), m = goud(); for (let i = 0; i < 3; i++) for (const d of [-.32, .32]) { const x = new T.Mesh(new T.TorusGeometry(r * .62, r * .17, 10, 40), m); x.position.set(Math.cos(i * 2.094) * r * .38, Math.sin(i * 2.094) * r * .38, 0); x.rotation.set(.75 * Math.sin(i * 2.094), .75 * Math.cos(i * 2.094), 0); x.translateZ(d * r); x.castShadow = true; g.add(x); } return g; }
