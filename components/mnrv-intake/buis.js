// Buis: 3D karakter. Hoofd en lichaam zijn losse modellen, scherm en kabels komen uit code.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Lijf } from './lijf.js';
import { maakTV, maakNek, SCHERM, bol } from './tv.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const W = 64, H = 62, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const HART = ['011000110', '111101111', '111111111', '111111111', '011111110', '001111100', '000111000', '000010000'], EURO = ['00011110', '00110011', '01100000', '11111100', '01100000', '11111000', '01100000', '00110011', '00011110'];
const LETTERS = { M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'] };

export class Buis {
  // zacht: rustige stand zonder flitsen, vegen en schudden. Ruis, ogen, ademen en gebaren blijven bewegen.
  constructor(el, zacht) {
    Object.assign(this, { el, zacht, t: 0, ptr: null, target: null, gx: 0, gy: 0, rx: 0, ry: 0, vx: 0, vy: 0, mouth: 0, talking: false, moodName: '', oog: '', stilT: 9, targetT: 0, moodT: 0, blink: 2, nodT: 9, shakeT: 9, glitch: 0, boot: 0, lean: 0 });
    const r = this.r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(this.pr = Math.min(devicePixelRatio, 1.75)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; el.prepend(r.domElement);
    const s = this.s = new T.Scene(), pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), .03).texture; s.environmentIntensity = .42;
    this.cam = new T.PerspectiveCamera(24, 1, .1, 30);
    const key = new T.DirectionalLight('#fff1dc', 2.9); key.position.set(-2.2, 3.6, 3.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
    Object.assign(key.shadow.camera, { left: -1.7, right: 1.7, top: 2.2, bottom: -1.3, near: .5, far: 9 }); key.target.position.set(0, .8, 0);
    const rim = new T.DirectionalLight('#ffd9c2', 2.2); rim.position.set(3, 1.8, -2.6); const rim2 = new T.DirectionalLight('#eef0ff', 1.5); rim2.position.set(-3, 1, -2.4);
    this.spill = new T.PointLight('#8fa6ff', .5, 2.2); this.spill.position.set(SCHERM.x, 0, 1.05);
    s.add(key, key.target, rim, rim2);
    this.root = new T.Group(); this.neck = new T.Group(); this.neck.position.set(0, .855, -.02); this.head = new T.Group(); this.head.scale.setScalar(.57); this.head.position.set(0, .512, .02);
    this.head.add(this.spill); this.neck.add(this.head); this.root.add(this.neck); s.add(this.root);
    this.makeScreen(); new ResizeObserver(() => this.size()).observe(el); this.size();
    addEventListener('pointermove', e => { this.ptr = [e.clientX, e.clientY]; this.stilT = 0; if (e.pointerType !== 'touch') this.idle = 0; }, { passive: true });
    document.addEventListener('pointerleave', () => this.ptr = null);
  }
  size() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.camera(1);
  }
  // bubbel: rechthoek van de vraag. Buis schuift opzij, of op smalle schermen omhoog.
  vrij(b, smal) { this.bub = b; this.smal = smal; }
  camera(k) {
    const { w, h, cam: c } = this, b = this.bub, ruim = (this.lijf ? this.lijf.ruim() : .85) * 2; let dx = 0, vol = h;
    if (b && this.smal) vol = Math.max(h * .42, b.top + 34); else if (b && b.width) { const l = b.left + b.width / 2 > w / 2 ? [0, b.left] : [b.right, w]; dx = ((l[0] + l[1]) / 2 - w / 2) * .8; }
    let tall = this.smal ? Math.max(2.72 * h / vol, ruim * 1.06 * h / w) : Math.max(2.62, ruim / (w / h) * 1.02); if (this.smal) tall = Math.min(tall, 3.3 * h / vol);
    const zw = this.smal && this.lijf?.pose === 'zwaai' ? 1 : 0, y = this.smal ? 2.38 + zw * .14 - tall / 2 : Math.max(2.33 - tall / 2, tall / 2 - .86), x = -dx / h * tall + zw * (this.lijf?.spiegel ? -.3 : .3), V = this.cv ||= { t: tall, x, y };
    V.t += (tall - V.t) * k; V.x += (x - V.x) * k; V.y += (y - V.y) * k; const d = V.t / 2 / Math.tan(c.fov * Math.PI / 360), par = this.kx || 0, pz = this.kz || 0;
    c.position.set(V.x - par * .25, V.y + .1 + pz * .12, d + .4); c.lookAt(V.x, V.y, 0);
  }
  // plek van het beeldscherm op de pagina, voor de antwoorden die naar binnen vliegen
  schermPlek() { const v = new T.Vector3(SCHERM.x, SCHERM.y, SCHERM.z); this.head.updateWorldMatrix(true, false); this.cam.updateMatrixWorld(); this.head.localToWorld(v).project(this.cam); const b = this.el.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; }

  // ---- scherm ----
  makeScreen() {
    const p = new T.PlaneGeometry(2, 2, 44, 44), P = p.attributes.position;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i), [x, y] = bol(u, v); P.setXYZ(i, x * 1.02, y * 1.02, SCHERM.z - .012 + .085 * (1 - u * u) * (1 - v * v * .95) + .012 * (1 - u * u)); } p.computeVertexNormals();
    const cv = o => { const c = document.createElement('canvas'); c.width = o[0]; c.height = o[1]; return c; };
    this.face = cv([W, H]); this.fx = this.face.getContext('2d', { willReadFrequently: false }); this.soft = cv([16, 15]); this.sx = this.soft.getContext('2d');
    this.ft = new T.CanvasTexture(this.face); this.ft.minFilter = this.ft.magFilter = T.LinearFilter; this.ft.generateMipmaps = false; this.st = new T.CanvasTexture(this.soft); this.st.generateMipmaps = false; this.st.minFilter = T.LinearFilter;
    this.u = { f: { value: this.ft }, g: { value: this.st }, t: { value: 0 }, gl: { value: 0 }, on: { value: 0 }, nz: { value: this.dot() }, tx: { value: this.osd() }, ta: { value: 0 }, wipe: { value: -1 }, bar: { value: new T.Vector2(.15, 0) }, jt: { value: new T.Vector2() } };
    const m = new T.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: `uniform sampler2D f,g,nz,tx;uniform float t,gl,on,ta,wipe;uniform vec2 bar,jt;varying vec2 u;varying vec3 n,e;
      float rnd(float x){return fract(sin(x*91.7)*4375.5);}
      float px(vec2 p){vec2 s=vec2(${W}.,${H}.),c=floor(p*s),q=fract(p*s);float v=texture2D(f,(c+.5)/s).r;vec2 d=smoothstep(.0,.16,q)*smoothstep(.0,.16,1.-q);return v*mix(.55,1.,d.x*d.y);}
      void main(){vec2 p=u;float ln=floor(p.y*46.);float bk=bar.y*smoothstep(.034,.02,abs(u.y-bar.x+sin(u.x*7.+t*9.)*.004));p.x+=bk*(rnd(floor(u.y*150.)+floor(t*20.))-.5)*.12;p.x+=gl*(rnd(ln+floor(t*24.))-.5)*.16+sin(p.y*9.+t*1.3)*.0012;
      float ab=.0035+gl*.03;vec3 k=vec3(px(p+vec2(ab,0)),px(p),px(p-vec2(ab,0)));float b=texture2D(g,p).r;
      vec2 c=u-.5;float vig=1.-dot(c,c)*1.5;float ph=u.y*138.*6.2832/3.;float scan=1.-.16*(1.-smoothstep(.6,2.2,fwidth(ph)))*(.5+.5*sin(ph));float roll=smoothstep(.0,.12,fract(u.y+t*.09))*smoothstep(.3,.12,fract(u.y+t*.09));
      vec2 q1=abs(mod(u*.94+jt+1.,2.)-1.);
      vec3 ns=max(pow(texture2D(nz,vec2(u.x+bk*.1,u.y)).rgb,vec3(2.2))-.003,0.)*.75+max(pow(texture2D(nz,q1).rgb,vec3(2.2))-.004,0.)*.75;float nl=dot(ns,vec3(.33));
      vec3 bg=mix(vec3(.001,.002,.010),vec3(.003,.010,.062),vig*vig)*(1.+roll*.5);bg+=(ns*1.5+vec3(.25,.4,1.)*nl*1.4)*(.45+.55*vig)*(1.+roll*.7);bg+=vec3(.02,.05,.24)*b;
      bg+=bk*(vec3(.02,.03,.06)+ns*7.);
      float tr=step(.35,rnd(floor(u.y*60.)+floor(t*14.)));bg+=vec3(.07,.17,.75)*texture2D(tx,vec2(u.x+(rnd(ln+floor(t*18.))-.5)*.02,u.y)).r*ta*mix(.35,1.,tr);
      vec3 col=bg*scan+k*vec3(1.35,1.24,1.02)*(.9+.1*scan)+vec3(.5,.5,.75)*b*.16;
      if(wipe>=0.){float wy=1.25-wipe*1.5;float d=smoothstep(.16,.09,abs(u.y-wy));col*=1.-.94*d;col+=vec3(.10,.13,.24)*smoothstep(.012,.0,abs(u.y-wy+.13));}
      float w=clamp(on*2.4,0.,1.),hh=clamp(on*2.4-1.,0.,1.);float open=step(abs(c.x),w*.5+.001)*step(abs(c.y),max(.006,hh*.5+.001));col=mix(vec3(.004),mix(vec3(1.2),col,hh),open);
      vec3 N=normalize(n),E=normalize(e),R=reflect(-E,N);
      vec2 q=R.xy/max(R.z,.2)-vec2(-.62,.58);float win=smoothstep(.26,.2,abs(q.x))*smoothstep(.3,.24,abs(q.y))*smoothstep(.0,.03,abs(q.x-.02));
      float fr=pow(1.-max(dot(N,E),0.),3.);col+=vec3(1.,.9,.78)*win*.11+vec3(1.,.5,.25)*fr*.4+.004;
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }` });
    this.screen = new T.Group(); this.screen.position.set(SCHERM.x, SCHERM.y, 0); this.screen.add(new T.Mesh(p, m)); this.head.add(this.screen);
  }
  // Klein grijs plaatje tot de ruisvideo loopt.
  dot() { const d = new T.DataTexture(new Uint8Array([6, 6, 8, 255]), 1, 1); d.needsUpdate = true; return d; }
  // Vage tekst boven en onder in beeld, zoals bij een oude monitor.
  osd() {
    const c = document.createElement('canvas'); c.width = 384; c.height = 372; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 384, 372); x.fillStyle = '#fff'; x.font = '15px monospace';
    this.osdT = null; const teken = r => { x.fillStyle = '#000'; x.fillRect(0, 0, 384, 372); x.fillStyle = '#fff'; x.fillText('MNRV INTAKE', 34, 40); x.fillText('KANAAL 03', 268, 40); x.fillText(r ? 'ONTVANGEN' : 'SIGNAAL ZOEKEN', 34, 58); x.fillText(r || 'BEELD OK', 34, 338); if (!r) x.fillText('SYNC 50 HZ', 258, 338); if (this.osdT) this.osdT.needsUpdate = true; }; teken(); this.osdTeken = teken;
    const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; this.osdT = t; return t;
  }
  // Antwoord komt binnen: tekst in beeld en een korte tik op het signaal.
  ontvang(txt) { this.osdTeken(String(txt).toUpperCase().slice(0, 30)); this.u.ta.value = 1; if (this.st8) { this.st8.tekstT = 2.4; this.st8.tekst = 8; } this.ontvT = 2.2; if (!this.zacht) this.glitch = .45; clearTimeout(this.osdK); this.osdK = setTimeout(() => this.osdTeken(), 4200); }
  ruis(b64) {
    const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, src: URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'video/mp4' })) }); v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    const zet = () => { const t = new T.VideoTexture(v); t.colorSpace = T.SRGBColorSpace; t.minFilter = t.magFilter = T.LinearFilter; this.u.nz.value = t; };
    v.addEventListener('loadeddata', zet, { once: true }); this.video = v;
    const speel = () => v.play().catch(() => {}); { speel(); addEventListener('pointerdown', speel, { once: true }); document.addEventListener('visibilitychange', () => document.hidden || speel()); }
  }
  // Eindeloze, willekeurige reeks: oogvormen, veeg, balk onderin en tekst.
  storing(dt) {
    // Tweede laag van dezelfde ruis springt 24 keer per seconde, zodat het beeld nooit stilstaat.
    if ((this.jT = (this.jT || 0) - dt) < 0) { this.jT = this.zacht ? 1 / 12 : 1 / 24; this.u.jt.value.set(Math.random() * 2, Math.random() * 2); }
    const S = this.st8 ||= { oog: 5, oogT: 0, veeg: 7, veegT: -1, balk: 3, balkT: 0, tekst: 4, tekstT: 0 }, u = this.u, R = (a, b) => a + Math.random() * (b - a);
    if (this.boot < 2.2) return;
    if (this.zacht) { u.wipe.value = -1; u.bar.value.y = 0; u.ta.value = clamp((this.ontvT || 0) * 2, 0, .6); }
    if ((S.oogT -= dt) < 0) this.oog = ''; if ((S.oog -= dt) < 0) { const k = ['boog', 'streep', 'boog', 'blok'][Math.random() * 4 | 0]; this.oog = k; S.oogT = k === 'blok' ? R(.25, .5) : R(.6, 1.6); S.oog = S.oogT + R(4, 9); if (k === 'blok') this.glitch = Math.max(this.glitch, .35); }
    if (this.zacht) return;
    if (S.veegT >= 0) { S.veegT += dt / .75; if (S.veegT > 1) S.veegT = -1; } else if ((S.veeg -= dt) < 0) { S.veegT = 0; S.veeg = R(9, 17); } u.wipe.value = S.veegT;
    if ((S.balk -= dt) < 0) { S.balkT = 1; S.balk = R(5, 11); u.bar.value.x = Math.random() < .75 ? R(.1, .2) : R(.8, .9); } S.balkT = Math.max(0, S.balkT - dt / 1.1); u.bar.value.y = Math.min(1, S.balkT * 4) * (.7 + .3 * Math.sin(this.t * 40)); u.bar.value.x += dt * .012;
    if ((S.tekst -= dt) < 0) { S.tekstT = 1; S.tekst = R(6, 13); } S.tekstT = Math.max(0, S.tekstT - dt / .9); u.ta.value = Math.min(1, S.tekstT * 3) * .5;
  }
  drawFace(dt) {
    const c = this.fx; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; const R = (x, y, w, h) => c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    if (this.boot < 1.9) {
      if (this.boot > .7) [...'MNRV'].forEach((l, i) => { if (this.boot > .7 + i * .12) LETTERS[l].forEach((row, y) => [...row].forEach((b, x) => b === '1' && R(9 + i * 12 + x * 2, 24 + y * 2, 2, 2))); });
    } else {
      const x = this.gx * 6, y = -this.gy * 4, m = this.moodT > 0 ? this.moodName : this.oog;
      const bl = this.blink < .16 ? Math.abs(this.blink - .08) / .08 : 1;
      for (const s of [-1, 1]) {
        const cx = 32 + s * 13 + x, cy = 29 + y;
        if (m === 'blij') { for (let i = 0; i < 7; i++) R(cx - 8 + i, cy + 3 - i, 3, 4), R(cx + 5 - i, cy + 3 - i, 3, 4); }
        else if (m === 'nee') { for (let i = 0; i < 7; i++) R(cx - 5 + (s < 0 ? i : 7 - i), cy - 8 + i, 3, 3), R(cx - 5 + (s < 0 ? i : 7 - i), cy + 5 - i, 3, 3); }
        else if (m === 'boog') { for (let i = -8; i <= 8; i++) R(cx + i, cy - 4 + Math.round(i * i / 11), 1, 4); }
        else if (m === 'groot') { R(cx - 9, cy - 9, 18, 20); R(cx - 7, cy - 11, 14, 24); c.fillStyle = '#000'; R(cx - 2, cy - 2, 5, 6); c.fillStyle = '#fff'; }
        else if (m === 'hart') HART.forEach((r, y) => [...r].forEach((q, x) => q === '1' && R(cx - 9 + x * 2, cy - 7 + y * 2, 2, 2)));
        else if (m === 'euro') EURO.forEach((r, y) => [...r].forEach((q, x) => q === '1' && R(cx - 8 + x * 2, cy - 9 + y * 2, 2, 2)));
        else if (m === 'knipoog') { if (s > 0) for (let i = -8; i <= 8; i++) R(cx + i, cy - 3 + Math.round(i * i / 14), 1, 4); else { R(cx - 5, cy - 10, 10, 20); R(cx - 7, cy - 7, 14, 14); c.fillStyle = '#000'; R(cx - 3 + this.gx * 4, cy - 3, 7, 7); c.fillStyle = '#fff'; R(cx - 2 + this.gx * 4, cy - 2, 2, 2); } }
        else if (m === 'sip') { for (let i = -8; i <= 8; i++) R(cx + i, cy - 5 + Math.round((s < 0 ? 8 - i : 8 + i) * .32), 1, 9); c.fillStyle = '#000'; R(cx - 3, cy + 1, 5, 4); c.fillStyle = '#fff'; }
        else if (m === 'boos') { for (let i = -8; i <= 8; i++) R(cx + i, cy - 5 + Math.round((s < 0 ? 8 + i : 8 - i) * .38), 1, 10); c.fillStyle = '#000'; R(cx - 3, cy + 2, 5, 4); c.fillStyle = '#fff'; }
        else if (m === 'streep') R(cx - 9, cy - 2, 18, 4);
        else if (m === 'blok') R(cx - 9, cy - 7, 18, 14);
        else { const h = Math.max(2, (20 - this.mouth * 4) * bl); R(cx - 5, cy - h / 2, 10, h); if (h > 7) { R(cx - 7, cy - h / 2 + 3, 14, h - 6); R(cx - 6, cy - h / 2 + 1, 12, h - 2); const px = cx - 3 + this.gx * 4, py = cy - 4 - this.gy * 4; c.fillStyle = '#000'; R(px, py + 1, 7, 7); R(px + 1, py, 5, 9); c.fillStyle = '#fff'; R(px + 1, py + 2, 2, 2); c.fillStyle = '#fff'; } }
      }
    }
    this.sx.drawImage(this.face, 0, 0, 16, 15); this.ft.needsUpdate = this.st.needsUpdate = true;
  }
  // ---- modellen ----
  async load() {
    self.createImageBitmap = undefined; // laat texturen via <img> laden, dat mag binnen strenge CSP
    const L = new GLTFLoader(), M = await import('./models.js'); this.ruis(M.noise);
    const [b, hd] = await Promise.all([M.body, M.hand].map(d => L.parseAsync(Uint8Array.from(atob(d), c => c.charCodeAt(0)).buffer, '')));
    const prep = (g, fn) => g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.material.side = T.FrontSide; if (o.material.map) o.material.map.anisotropy = 8; fn(o.material); });
    prep(b, m => {
      m.metalness = 0; m.normalScale?.set(1.15, 1.15);
    });
    this.tv = await maakTV(M); this.head.add(this.tv.groep); let bm; b.scene.traverse(o => { if (o.isMesh) bm = o; }); let hm; hd.scene.traverse(o => { if (o.isMesh) hm = o; }); bm.material.side = T.DoubleSide; hm.material = this.huid(hm.material); this.lijf = new Lijf(bm, hm); this.root.add(this.lijf.group); const ch = this.lijf.chest; ch.attach(this.neck); this.neckY = this.neck.position.y; this.makeCables();
    this.root.updateMatrixWorld(true); ch.attach(this.hals = await maakNek(M.nek, this.root));
    this.r.compile(this.s, this.cam); this.last = performance.now(); if (!window.HOLD) this.r.setAnimationLoop(n => this.frame(n));
  }
  // Huid: foto van de handrug en van de palm, gemengd op basis van de stand van het oppervlak, met fijn reliëf uit de foto zelf.
  huid(o) {
    const palm = o.emissiveMap; for (const x of [o.map, palm]) { x.anisotropy = 8; x.colorSpace = T.SRGBColorSpace; }
    const m = new T.MeshPhysicalMaterial({ map: o.map, roughness: .56, sheen: .25, sheenRoughness: .5, sheenColor: '#ff9a80', specularIntensity: .7 });
    m.onBeforeCompile = s => {
      s.uniforms.palm = { value: palm };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=normal.z;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D palm;varying float vR;
        vec3 huid(vec2 u){return mix(texture2D(palm,u).rgb,texture2D(map,u).rgb,smoothstep(-.3,.3,vR));}
        float hoogte(vec2 u){return dot(huid(u),vec3(.3,.6,.1));}`.replace('vec3 huid', '\n#ifdef USE_MAP\nuniform sampler2D map;\n#endif\nvec3 huid'))
        .replace('#include <map_pars_fragment>', '')
        .replace('#include <map_fragment>', 'diffuseColor.rgb*=huid(vMapUv)*vec3(.88,.78,.75);')
        .replace('#include <normal_fragment_maps>', `{vec2 u=vMapUv,dx=dFdx(u),dy=dFdy(u);float h0=hoogte(u);vec2 dh=vec2(hoogte(u+dx)-h0,hoogte(u+dy)-h0)*.011;
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1)*faceDirection;normal=normalize(abs(det)*normal-sign(det)*(dh.x*R1+dh.y*R2));}`);
    };
    return m;
  }
  makeCables() {
    const mat = new T.MeshStandardMaterial({ color: '#5d574c', roughness: .6 });
    this.cables = [[-.772, .10, -.17, .07, .0], [-.772, .07, -.13, .058, .035]].map(([x, y, z, seg, off]) => {
      const p = []; for (let i = 0; i < 14; i++) p.push(new T.Vector3(-.53, 1.43 - i * seg, off)); const mesh = new T.Mesh(new T.BufferGeometry(), mat); mesh.castShadow = true; mesh.frustumCulled = false; this.s.add(mesh);
      const plug = new T.Group(), k = new T.Mesh(new T.CylinderGeometry(.024, .013, .07, 14), mat); k.position.y = -.03; plug.add(k);
      for (const s of [-1, 1]) { const q = new T.Mesh(new T.CylinderGeometry(.004, .004, .045, 8), new T.MeshStandardMaterial({ color: '#ccc', metalness: 1, roughness: .3 })); q.position.set(s * .011, -.085, 0); plug.add(q); }
      plug.traverse(o => o.castShadow = true); this.s.add(plug); return { a: new T.Vector3(x, y, z), p, o: p.map(v => v.clone()), seg, mesh, plug };
    });
  }
  stepCables(dt) {
    const v = new T.Vector3(), arm = y => y > .93 ? .2 : y > .8 ? T.MathUtils.lerp(.44, .2, (y - .8) / .13) : .44, caps = this.lijf.punten('l'), rad = [.15, .125, .085, .07], ab = new T.Vector3(), cp = new T.Vector3();
    this.head.updateWorldMatrix(true, false);
    for (const c of this.cables) {
      for (let s = 0; s < 3; s++) {
        const h = Math.min(dt, .033) / 3; c.p.forEach((p, i) => { if (!i) return; v.copy(p).sub(c.o[i]).multiplyScalar(.965).clampLength(0, .03); c.o[i].copy(p); p.add(v); p.y -= 6 * h * h; p.x += (this.kx || 0) * 4 * h * h; });
        for (let k = 0; k < 10; k++) { c.p[0].copy(c.a); this.head.localToWorld(c.p[0]);
          for (let i = 1; i < c.p.length; i++) { const a = c.p[i - 1], b = c.p[i]; v.copy(b).sub(a); const l = v.length() || 1e-6; v.multiplyScalar((l - c.seg) / l); if (i === 1) b.sub(v); else { a.addScaledVector(v, .5); b.addScaledVector(v, -.5); }
            const w = arm(b.y) + .02; if (b.x > -w && Math.abs(b.z) < .24) { const m = Math.min(.004, b.x + w); b.x -= m; c.o[i].x -= m; }
            for (let j = 0; j < 3; j++) { ab.copy(caps[j + 1]).sub(caps[j]); const f = clamp(cp.copy(b).sub(caps[j]).dot(ab) / ab.lengthSq(), 0, 1); cp.copy(caps[j]).addScaledVector(ab, f); v.copy(b).sub(cp); const l = v.length(), R = T.MathUtils.lerp(rad[j], rad[j + 1], f) + .012; if (l < R && l > 1e-5) { v.multiplyScalar(Math.min(.006, R - l) / l); b.add(v); c.o[i].add(v); } } } }
      }
      c.mesh.geometry.dispose(); c.mesh.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(c.p), 40, .0085, 7);
      const e = c.p[13]; c.plug.position.copy(e); c.plug.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), v.copy(e).sub(c.p[11]).normalize());
    }
  }
  // ---- gedrag ----
  lookAt(el, x) { this.target = el ? [el, x ?? .5] : null; this.targetT = 1.6; }
  typed() { this.lean = 1; this.targetT = 1.6; }
  talk(v) { this.talking = v; if (!v) this.mouthTo = 0; }
  syllable() { if (Math.random() < .3) this.lijf?.tik(); this.mouthTo = .55 + Math.random() * .45; }
  doe(n, s, d, m) { this.lijf?.doe(n, s, d, m); }
  // Telefoon kantelen: x en z van -1 tot 1. Schudden geeft een schrikreactie.
  kantel(x, z) { this.kdx = clamp(x, -1, 1); this.kdz = clamp(z, -1, 1); this.kT = 1; this.mobielK = true; }
  schrik() { if ((this.schrikT || 0) > 0) return; this.schrikT = 2.4; this.mood('groot', 1.5); this.doe('verbaasd', 1.3); this.shakeT = 0; this.glitch = 1; }
  mood(n, s) { this.moodName = n; this.moodT = s; }
  draai(i, n) { this.tv?.draai(i, n); }
  nod() { this.nodT = 0; }
  shake() { this.shakeT = 0; this.glitch = 1; this.mood('nee', 1.1); }
  frame(now) { let d = Math.min(.3, (now - this.last) / 1000 || 0); this.last = now; const n = Math.max(1, Math.ceil(d / .034)); for (let i = 0; i < n; i++) this.tick(d / n); this.r.render(this.s, this.cam);
    // te traag? dan iets minder pixels
    if (d > 0 && !document.hidden) { this.fg = (this.fg || .016) * .95 + d * .05; this.fn = (this.fn || 0) + 1; if (this.fn > 70 && this.fg > .027 && this.pr > .8) { this.pr = Math.max(.75, this.pr * .8); this.r.setPixelRatio(this.pr); this.size(); this.fn = 0; this.fg = .016; } } }
  tick(dt) {
    this.t += dt; const t = this.t, q = 1, z = this.zacht; this.boot += Math.min(dt * 1.0, .05); this.u.t.value = t * q; this.u.on.value = clamp((this.boot - .25) * 1.6, 0, 1);
    this.blink -= dt; if (this.blink < 0) this.blink = Math.random() < .2 ? .3 : 1.8 + Math.random() * 3.6; this.moodT -= dt; this.nodT += dt; this.shakeT += dt; this.lean *= Math.exp(-dt * 1.2); this.targetT -= dt;
    if (!z && Math.random() < dt * .09) this.glitch = .5; this.glitch *= Math.exp(-dt * 7); this.u.gl.value = this.glitch > .03 && !z ? this.glitch * q : 0;
    this.mouthTo = (this.mouthTo || 0) * Math.exp(-dt * 9); this.mouth += (this.mouthTo - this.mouth) * Math.min(1, dt * 26);
    const b = this.el.getBoundingClientRect(), cx = b.left + b.width / 2 + (this.cv ? -this.cv.x / this.cv.t * b.height : 0), cy = b.top + b.height * .36; let x = 0, y = 0;
    if (this.target && (this.targetT > 0 || !this.ptr)) { const e = this.target[0].getBoundingClientRect(); x = e.left + 20 + Math.min(e.width - 40, 420) * this.target[1] - cx; y = e.top + e.height / 2 - cy; }
    else if (this.ptr) { x = this.ptr[0] - cx; y = this.ptr[1] - cy; } else { x = Math.sin(t * .5) * 160 * q; y = Math.sin(t * .37) * 60 * q; }
    this.stilT += dt; const rust = (this.wg = (this.wg || 0) + ((this.stilT > 2.5 && this.targetT < 0 ? 1 : 0) - (this.wg || 0)) * Math.min(1, dt * .8)) * (z ? .55 : 1), wx = (Math.sin(t * .31) * .5 + Math.sin(t * .173 + 2) * .32) * rust, wy = Math.sin(t * .23 + 1) * .25 * rust;
    const tx = clamp(x * (1 - rust * .75) / Math.max(420, innerWidth * .5), -1, 1), ty = clamp(-y / Math.max(380, innerHeight * .6), -1, 1), k = 1 - Math.exp(-dt * 11); this.gx += (tx - this.gx) * k; this.gy += (ty - this.gy) * k;
    this.vx += (((tx + wx) * .62 - this.rx) * 38 - this.vx * 9.5) * dt; this.vy += ((-(ty + wy) * .24 - this.ry) * 38 - this.vy * 9.5) * dt; this.rx += this.vx * dt; this.ry += this.vy * dt;
    const nod = this.nodT < .7 ? Math.sin(this.nodT / .7 * Math.PI * 2) * .13 * (1 - this.nodT / .7) : 0, sh = this.shakeT < .75 ? Math.sin(this.shakeT * (z ? 12 : 26)) * (z ? .08 : .16) * (1 - this.shakeT / .75) : 0;
    this.schrikT = (this.schrikT || 0) - dt; this.ontvT = (this.ontvT || 0) - dt;
    // evenwicht: kantelen van de telefoon (of heel licht de muis) duwt hem opzij, daarna veert hij terug
    const kx = this.mobielK ? (this.kdx || 0) : this.gx * .12, kz = this.mobielK ? (this.kdz || 0) : 0; this.kv = (this.kv || 0) + ((kx - (this.kx || 0)) * 55 - (this.kv || 0) * 7) * dt; this.kx = (this.kx || 0) + this.kv * dt; this.kw = (this.kw || 0) + ((kz - (this.kz || 0)) * 50 - (this.kw || 0) * 8) * dt; this.kz = (this.kz || 0) + this.kw * dt;
    const K = this.kx, L = this.lijf, R = L ? L.R : { x: 0, y: 0, z: 0, schuif: 0, hup: 0, kop: [0, 0, 0] };
    if (L && this.mobielK) { const w = Math.abs(K); if (w > .62 && ['rust', 'gewicht', 'luister', 'heupen'].includes(L.pose)) { this.doe('balans', 1.1); this.mood('groot', 1); } else if (w > .55 && L.pose === 'balans') L.hold = Math.max(L.hold, .5); }
    this.neck.rotation.set(this.ry + R.kop[0] + (nod + this.lean * .05 + this.mouth * .025) + Math.sin(t * 1.1) * .008 + this.kz * .18, this.rx + R.kop[1] + sh + Math.sin(t * .6) * .02, -this.rx * .09 + R.kop[2] + Math.sin(t * .8) * .012 - K * .2);
    this.hals?.top.quaternion.copy(this.neck.quaternion);
    this.root.rotation.set(this.kz * .05, this.rx * .12 + K * .1, -K * .20); this.root.position.set(R.schuif - K * .19 + K * .12, R.hup, 0); const br = Math.sin(t * 1.6); if (L) {
      const c = L.chest; L.kracht = z ? .7 : 1; L.kantel = K; L.tick(dt, t, q); c.scale.set(1 + br * .003, 1 + br * .003, 1 + br * .01); this.neck.position.y = this.neckY + br * .003;
      c.rotation.set(R.x + this.lean * .02 + this.kz * .10, this.rx * .12 + R.y, R.z + Math.sin(t * .55) * .012 + K * .11); this.root.updateMatrixWorld(true);
      if (L.pose === 'antenne') this.tv?.prik();
    }
    this.camera(1 - Math.exp(-dt * 3.2));
    if (q) this.storing(dt); this.tv?.tick(dt, this.neck.rotation.y + this.root.rotation.y, this.neck.rotation.x); this.drawFace(dt); if (this.cables) this.stepCables(dt);
  }
}
