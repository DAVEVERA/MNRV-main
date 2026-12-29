// Eén toneel voor hij en zij samen: zelfde licht, zelfde vloer, zelfde camera. Zo staan ze echt naast elkaar,
// vallen hun schaduwen op elkaar en kan de een voor of achter de ander langs.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export const VLOER = -2.27;

export class Toneel {
  constructor(el) {
    this.el = el; this.leden = []; this.leider = null; this.V = null; const r = this.r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(this.pr = Math.min(devicePixelRatio, 1.75)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; el.prepend(r.domElement);
    const s = this.s = new T.Scene(), pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .03).texture; s.environmentIntensity = .42; this.cam = new T.PerspectiveCamera(24, 1, .1, 40);
    const key = this.key = new T.DirectionalLight('#fff1dc', 2.9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .02; this.licht(0, 2.7);
    const rim = new T.DirectionalLight('#ffd9c2', 2.2); rim.position.set(3, 1.8, -2.6); const rim2 = new T.DirectionalLight('#eef0ff', 1.5); rim2.position.set(-3, 1, -2.4); s.add(key, key.target, rim, rim2);
    const vl = new T.Mesh(new T.PlaneGeometry(14, 8), new T.ShadowMaterial({ opacity: .13, color: '#2b211a' })); vl.rotation.x = -Math.PI / 2; vl.position.y = VLOER; vl.receiveShadow = true; s.add(vl);
    new ResizeObserver(() => this.maat()).observe(el); this.maat();
  }
  // schaduwlicht volgt wie er in beeld is
  licht(x, b) { b = Math.max(b, this.breed || 0); if (this.lb === b && Math.abs((this.lx ?? 9) - x) < .02) return; this.lb = b; this.lx = x; const k = this.key, c = k.shadow.camera; k.position.set(x - 2.3, 4.9, 4.6); k.target.position.set(x, -.3, 0); Object.assign(c, { left: -b, right: b, top: 2.75, bottom: -2.7, near: .5, far: 13 }); c.updateProjectionMatrix(); }
  maat() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.leider?.camera(1); }
  start() { if (this.loopt || window.HOLD) return; this.loopt = true; this.last = performance.now(); this.r.setAnimationLoop(n => this.frame(n)); }
  stap(dt) { this.elke?.(dt); for (const b of [...this.leden]) b.tick(dt); }
  teken() { this.r.render(this.s, this.cam); }
  frame(now) {
    if (!this.w || !this.el.clientWidth || !this.el.clientHeight || innerWidth < 60 || innerHeight < 60) { this.last = now; return; } // nog geen beeld (de app opent de pagina soms met breedte 0): wachten
    const d = Math.min(.3, (now - this.last) / 1000 || 0), n = Math.max(1, Math.ceil(d / .034)); this.last = now; try { for (let i = 0; i < n; i++) this.stap(d / n); } catch (e) { if (!this.fout) console.error(e); this.fout = 1; } this.teken(); // een fout in een beweging zet het beeld nooit stil
    // te traag? dan iets minder pixels
    if (d > 0 && !document.hidden) { this.fg = (this.fg || .016) * .95 + d * .05; this.fn = (this.fn || 0) + 1; if (this.fn > 70 && this.fg > .027 && this.pr > .8) { this.pr = Math.max(.75, this.pr * .8); this.r.setPixelRatio(this.pr); this.maat(); this.fn = 0; this.fg = .016; } }
  }
}
