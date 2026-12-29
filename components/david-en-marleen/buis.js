// Buis: 3D karakter. Hoofd en lichaam zijn losse modellen, scherm en kabels komen uit code.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Lijf } from './lijf.js';
import { Benen } from './benen.js';
import { Huid } from './huid.js';
import { FIGUUR } from './figuren.js';
import { maakTV, maakNek, SCHERM, bol } from './tv.js';
import { maakTVZij, SCHERM_ZIJ } from './tv_oranje.js';
import { gezichtZij, gezichtHij } from './gezicht.js';
import { Toneel, VLOER } from './toneel.js';
const KOP = .505; // maat van de televisies, was .57

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const HART = ['011000110', '111101111', '111111111', '111111111', '011111110', '001111100', '000111000', '000010000'], EURO = ['00011110', '00110011', '01100000', '11111100', '01100000', '11111000', '01100000', '00110011', '00011110'];
const LETTERS = { M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'] };

// Hapert de verbinding, dan haalt hij een bestand gewoon nog eens op.
const pak = async (u, n = 0) => { try { return await import(n ? u + '?nog=' + n : u); } catch (e) { if (n > 2) throw e; await new Promise(r => setTimeout(r, 400 + n * 700)); return pak(u, n + 1); } };

export class Buis {
  // zacht: rustige stand zonder flitsen, vegen en schudden. Ruis, ogen, ademen en gebaren blijven bewegen.
  // toneel: de gedeelde scène. Zonder toneel maakt hij er zelf een.
  constructor(el, zacht, toneel) {
    Object.assign(this, { el, zacht, t: 0, ptr: null, target: null, gx: 0, gy: 0, rx: 0, ry: 0, vx: 0, vy: 0, mouth: 0, talking: false, moodName: '', oog: '', stilT: 9, targetT: 0, moodT: 0, blink: 2, nodT: 9, shakeT: 9, glitch: 0, boot: 0, lean: 0, duwX: 0, duwV: 0, duwY: 0, duwW: 0, leun: 0, naar: 0 });
    this.tn = toneel || new Toneel(el); this.r = this.tn.r; this.s = this.tn.s; this.cam = this.tn.cam; this.tn.leider ||= this;
    this.spill = new T.PointLight('#8fa6ff', .5, 2.2); this.plek = new T.Group(); this.s.add(this.plek);
    this.root = new T.Group(); this.neck = new T.Group(); this.neck.position.set(0, .855, -.02); this.head = new T.Group(); this.head.scale.setScalar(KOP); this.head.position.set(0, .512 - (.57 - KOP) * .69, .02);
    this.head.add(this.spill); this.neck.add(this.head); this.root.add(this.neck); this.plek.add(this.root); this.S = SCHERM;
    this.volg = e => { this.ptr = [e.clientX, e.clientY]; this.stilT = 0; if (e.pointerType !== 'touch') this.idle = 0; }; this.los_ = () => this.ptr = null; addEventListener('pointermove', this.volg, { passive: true }); document.addEventListener('pointerleave', this.los_);
  }
  get w() { return this.tn.w; } get h() { return this.tn.h; } get cv() { return this.tn.V; } set cv(v) { this.tn.V = v; }
  // bubbel: rechthoek van de vraag. Buis schuift opzij, of op smalle schermen omhoog.
  vrij(b, smal, dicht) { this.bub = b; this.smal = smal; this.dicht = dicht; }
  // alleen wie de leiding heeft, stuurt de camera
  camera(k) {
    if (this.tn.leider === this) { this.kader(k); const V = this.cv; this.tn.licht(V.duo ? 0 : this.plek.position.x, V.duo ? 2.7 : 1.9); }
    const V = this.cv, L = this.lijf; if (L && V) { if (this.vrijuit) L.rand = null; else { const N = L.rand ||= {}; N.cx = V.x; N.hw = V.t * this.cam.aspect / 2; N.D = this.cam.position.z; } }
  }
  kader(k) {
    if (this.duo) { const D = this.duo, c = this.cam, V = this.cv ||= { ...D }; V.duo = true; for (const n of 'txy') V[n] += (D[n] - V[n]) * k; c.position.set(V.x, V.y + .1, V.t / 2 / Math.tan(c.fov * Math.PI / 360) + .4); c.lookAt(V.x, V.y, 0); return; }
    const { w, h, cam: c } = this, b = this.bub, ruim = (this.lijf ? this.lijf.ruim() : .85) * 2; let dx = 0, vol = h;
    if (b && this.smal) vol = this.dicht ? b.top + 14 : Math.max(h * .42, b.top + 34); else if (b && b.width) { const l = b.left + b.width / 2 > w / 2 ? [0, b.left] : [b.right, w]; dx = ((l[0] + l[1]) / 2 - w / 2) * .8; }
    let tall = this.smal ? this.dicht ? Math.max(1.86 * h / vol, 1.7 * h / w) : Math.max(2.92 * h / vol, ruim * 1.24 * h / w) : Math.max(2.62, ruim / (w / h) * 1.02); if (this.smal && !this.dicht) tall = Math.min(tall, 3.6 * h / vol);
    const zw = this.smal && this.lijf?.pose === 'zwaai' ? 1 : 0, y = this.smal ? 2.38 + zw * .30 - tall / 2 : Math.max(2.33 + (this.lijf?.pose === 'zwaai' ? .13 : 0) - tall / 2, tall / 2 - .86), x = this.lpx(-dx / h * tall) + zw * (this.lijf?.spiegel ? -.3 : .3), V = this.cv ||= { t: tall, x, y }; V.duo = false;
    V.t += (tall - V.t) * k; V.x += (x - V.x) * k; V.y += (y - V.y) * k; const d = V.t / 2 / Math.tan(c.fov * Math.PI / 360), par = this.kx || 0, pz = this.kz || 0;
    c.position.set(V.x - par * .25, V.y + .1 + pz * .12, d + .4); c.lookAt(V.x, V.y, 0);
  }
  // plek van het beeldscherm op de pagina, voor de antwoorden die naar binnen vliegen
  lpx(x) { return x + (this.lp ? this.lp.naar : this.plek.position.x); }
  schermPlek() { const v = new T.Vector3(this.S.x, this.S.y, this.S.z); this.head.updateWorldMatrix(true, false); this.cam.updateMatrixWorld(); this.head.localToWorld(v).project(this.cam); const b = this.el.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; }

  // ---- scherm ----
  makeScreen() {
    const SCHERM = this.S, [W, H] = this.WH = SCHERM.px || [64, 62], paars = SCHERM.paars ? 1 : 0; this.spill.position.set(SCHERM.x, 0, 1.05); if (paars) this.spill.color.set('#b45cff');
    const p = new T.PlaneGeometry(2, 2, 44, 44), P = p.attributes.position;
    for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = P.getY(i); if (SCHERM.punt) { P.setXYZ(i, ...SCHERM.punt(u, v, SCHERM)); continue; } const [x, y] = bol(u, v); P.setXYZ(i, x * 1.02, y * 1.02, SCHERM.z - .012 + .085 * (1 - u * u) * (1 - v * v * .95) + .012 * (1 - u * u)); } p.computeVertexNormals();
    const cv = o => { const c = document.createElement('canvas'); c.width = o[0]; c.height = o[1]; return c; };
    this.face = cv([W, H]); this.fx = this.face.getContext('2d', { willReadFrequently: false }); this.soft = cv([16, 15]); this.sx = this.soft.getContext('2d');
    this.ft = new T.CanvasTexture(this.face); this.ft.minFilter = this.ft.magFilter = T.LinearFilter; this.ft.generateMipmaps = false; this.st = new T.CanvasTexture(this.soft); this.st.generateMipmaps = false; this.st.minFilter = T.LinearFilter;
    this.u = { f: { value: this.ft }, g: { value: this.st }, t: { value: 0 }, gl: { value: 0 }, on: { value: 0 }, nz: { value: this.dot() }, tx: { value: this.osd() }, ta: { value: 0 }, wipe: { value: -1 }, bar: { value: new T.Vector2(.15, 0) }, kc: { value: null }, cl: { value: 0 }, jt: { value: new T.Vector2() } };
    const m = new T.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader: `uniform sampler2D f,g,nz,tx,kc;uniform float t,gl,on,ta,wipe,cl;uniform vec2 bar,jt;varying vec2 u;varying vec3 n,e;
      #define PAARS ${paars}
      float rnd(float x){return fract(sin(x*91.7)*4375.5);}
      float px(vec2 p){vec2 s=vec2(${W}.,${H}.),c=floor(p*s),q=fract(p*s);float v=texture2D(f,(c+.5)/s).r;vec2 d=smoothstep(.0,.16,q)*smoothstep(.0,.16,1.-q);return v*mix(.55,1.,d.x*d.y);}
      void main(){vec2 p=u;float ln=floor(p.y*46.);float bk=bar.y*smoothstep(.034,.02,abs(u.y-bar.x+sin(u.x*7.+t*9.)*.004));p.x+=bk*(rnd(floor(u.y*150.)+floor(t*20.))-.5)*.12;p.x+=gl*(rnd(ln+floor(t*24.))-.5)*.16+sin(p.y*9.+t*1.3)*.0012;
      float ab=.0035+gl*.03;vec3 k=vec3(px(p+vec2(ab,0)),px(p),px(p-vec2(ab,0)));float b=texture2D(g,p).r;
      vec2 c=u-.5;float vig=1.-dot(c,c)*1.5;float ph=u.y*138.*6.2832/3.;float scan=1.-.16*(1.-smoothstep(.6,2.2,fwidth(ph)))*(.5+.5*sin(ph));float roll=smoothstep(.0,.12,fract(u.y+t*.09))*smoothstep(.3,.12,fract(u.y+t*.09));
      vec2 q1=abs(mod(u*.94+jt+1.,2.)-1.);
      vec3 ns=max(pow(texture2D(nz,vec2(u.x+bk*.1,u.y)).rgb,vec3(2.2))-.003,0.)*.75+max(pow(texture2D(nz,q1).rgb,vec3(2.2))-.004,0.)*.75;float nl=dot(ns,vec3(.33));
      vec3 bg=mix(vec3(.001,.002,.010),vec3(.003,.010,.062),vig*vig)*(1.+roll*.5);bg+=(ns*1.5+vec3(.25,.4,1.)*nl*1.4)*(.45+.55*vig)*(1.+roll*.7);bg+=vec3(.02,.05,.24)*b;
      bg+=bk*(vec3(.02,.03,.06)+ns*7.);
      #if PAARS
      // haar beeld: het paars uit de opname, van blauwpaars onder naar magenta boven, met langzaam lopend licht
      float loop=.5+.5*sin(t*1.25);vec3 pa=mix(vec3(.235,.013,.72),vec3(.40,.006,.80),smoothstep(-.1,1.1,u.x*.4+u.y*.6+(loop-.5)*.55));
      bg=pa*(.50+.42*vig)*(1.+roll*.22)*(.86+nl*9.)+ns*vec3(1.1,.35,1.3)+bk*(vec3(.12,.03,.2)+ns*5.)+vec3(.05,.01,.06)*b;
      vec2 sz=vec2(${W}.,${H}.);vec4 fk=texture2D(f,(floor(p*sz)+.5)/sz);bg=mix(bg,vec3(.018,.002,.06),clamp(fk.b-fk.r,0.,1.)*.93);bg=mix(bg,vec3(1.,.10,.42),clamp(fk.g-fk.r,0.,1.)*.62);
      #endif
      #if !PAARS
      if(cl>.5){vec2 r_=vec2(ab,0);vec3 cc=vec3(texture2D(kc,p+r_).r,texture2D(kc,p).g,texture2D(kc,p-r_).b);bg=pow(cc,vec3(2.2))*(.55+.5*vig)*(1.+roll*.25)+ns*1.2;k*=0.;b=0.;}
      #endif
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
    if ((S.oogT -= dt) < 0) this.oog = ''; if ((S.oog -= dt) < 0) { const L = this.S.paars ? ['boog', 'lonk', 'streep', 'bloem', 'rol'] : ['boog', 'streep', 'blok', 'wenk', 'rol'], k = L[Math.random() * L.length | 0]; this.oog = k; this.moodA = 0; S.oogT = k === 'blok' ? R(.25, .5) : R(.6, 1.6); S.oog = S.oogT + R(4, 9); if (k === 'blok') this.glitch = Math.max(this.glitch, .35); }
    if (this.zacht) return;
    if (S.veegT >= 0) { S.veegT += dt / .75; if (S.veegT > 1) S.veegT = -1; } else if ((S.veeg -= dt) < 0) { S.veegT = 0; S.veeg = R(9, 17); } u.wipe.value = S.veegT;
    if ((S.balk -= dt) < 0) { S.balkT = 1; S.balk = R(5, 11); u.bar.value.x = Math.random() < .75 ? R(.1, .2) : R(.8, .9); } S.balkT = Math.max(0, S.balkT - dt / 1.1); u.bar.value.y = Math.min(1, S.balkT * 4) * (.7 + .3 * Math.sin(this.t * 40)); u.bar.value.x += dt * .012;
    if ((S.tekst -= dt) < 0) { S.tekstT = 1; S.tekst = R(6, 13); } S.tekstT = Math.max(0, S.tekstT - dt / .9); u.ta.value = Math.min(1, S.tekstT * 3) * .5;
  }
  drawFace(dt) {
    const c = this.fx, [W, H] = this.WH; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; const R = (x, y, w, h) => c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    if (this.boot < 1.9) {
      if (this.boot > .7) [...'MNRV'].forEach((l, i) => { if (this.boot > .7 + i * .12) LETTERS[l].forEach((row, y) => [...row].forEach((b, x) => b === '1' && R(W / 2 - 23 + i * 12 + x * 2, 24 + y * 2, 2, 2))); });
    } else {
      const x = this.gx * 6, y = -this.gy * 4, m = this.moodT > 0 ? this.moodName : this.oog;
      const bl = this.blink < .16 ? Math.abs(this.blink - .08) / .08 : 1;
      if (this.S.paars) gezichtZij(c, R, this, m, W, HART, EURO); else if (!gezichtHij(c, R, this, m)) for (const s of [-1, 1]) {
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
  async load(wie = 'hij') {
    const F = FIGUUR[wie];
    self.createImageBitmap = undefined; // laat texturen via <img> laden, dat mag binnen strenge CSP
    const L = new GLTFLoader(), [M, P, N] = await Promise.all([pak('./models.js'), pak(F.model), pak(F.been)]); this.S = F.oranje ? SCHERM_ZIJ : SCHERM; this.makeScreen(); this.ruis(M.noise); if (wie === 'hij') setTimeout(() => this.laadClip().catch(e => console.error(e)), window.HOLD ? 0 : 3500);
    const [b, hd] = await Promise.all([P.body, P.hand].map(d => L.parseAsync(Uint8Array.from(atob(d), c => c.charCodeAt(0)).buffer, '')));
    const prep = (g, fn) => g.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.material.side = T.FrontSide; if (o.material.map) o.material.map.anisotropy = 8; fn(o.material); });
    prep(b, m => {
      m.metalness = 0; m.normalScale?.set(1.15, 1.15);
    });
    this.tv = F.oranje ? maakTVZij() : await maakTV(M); this.head.add(this.tv.groep); let bm; b.scene.traverse(o => { if (o.isMesh) bm = o; }); let hm; hd.scene.traverse(o => { if (o.isMesh) hm = o; }); bm.material.side = T.DoubleSide; hm.material = this.huid(hm.material, F.huid); this.lijf = new Lijf(bm, hm, F, F.nagels ? (await pak('./nagels.js')).NAGELS : null); if (F.vest) await this.lijf.vest(await pak('./vest.js'), L); { const g = await L.parseAsync(Uint8Array.from(atob(N.model), c => c.charCodeAt(0)).buffer, ''); prep(g, m => { m.metalness = 0; }); let o; g.scene.traverse(x => { if (x.isMesh) o = x; }); this.benen = new Benen(this.lijf, o, N.BOT, wie); this.lijf.huid = new Huid(this.lijf, o); } this.root.add(this.lijf.group); const ch = this.lijf.chest; ch.attach(this.neck); this.neckY = this.neck.position.y; this.makeCables();
    this.root.updateMatrixWorld(true); if (P.nek) ch.attach(this.hals = await maakNek(P.nek, this.root, hm.material)); else this.hals = { top: this.lijf.nek }; // zij heeft een hals die al aan het lijf vastzit
    if (this.dood) return; this.tn.leden.push(this); this.r.compile(this.s, this.cam); this.tn.start();
  }
  huid(o, tint) {
    for (const x of [o.map, o.normalMap]) if (x) x.anisotropy = 8;
    return new T.MeshPhysicalMaterial({ map: o.map, normalMap: o.normalMap, normalScale: new T.Vector2(1.1, 1.1), color: tint, roughness: tint === FIGUUR.zij.huid ? .52 : .58, sheen: .25, sheenRoughness: .5, sheenColor: '#ff9a80', specularIntensity: .6 });
  }
  makeCables() {
    const mat = new T.MeshStandardMaterial({ color: this.tv.kabelKleur || '#5d574c', roughness: .6 });
    this.cables = (this.tv.kabels || [[-.772, .10, -.17, .07, .0], [-.772, .07, -.13, .058, .035]]).map(([x, y, z, seg, off]) => {
      const p = []; for (let i = 0; i < 14; i++) p.push(this.tv.kabels ? new T.Vector3(x * KOP, 1.367 - (.57 - KOP) * .69 + y * KOP - i * seg, z * KOP - .02) : new T.Vector3(-.53, 1.43 - i * seg, off)); const mesh = new T.Mesh(new T.BufferGeometry(), mat); mesh.castShadow = true; mesh.frustumCulled = false; this.plek.add(mesh);
      const plug = new T.Group(), k = new T.Mesh(new T.CylinderGeometry(.024, .013, .07, 14), mat); k.position.y = -.03; plug.add(k);
      for (const s of [-1, 1]) { const q = new T.Mesh(new T.CylinderGeometry(.004, .004, .045, 8), new T.MeshStandardMaterial({ color: '#ccc', metalness: 1, roughness: .3 })); q.position.set(s * .011, -.085, 0); plug.add(q); }
      plug.traverse(o => o.castShadow = true); this.plek.add(plug); return { a: new T.Vector3(x, y, z), p, o: p.map(v => v.clone()), seg, mesh, plug };
    });
  }
  stepCables(dt) {
    const v = new T.Vector3(), px = this.plek.position.x, L = this.lijf, W_ = o => { const q = o.getWorldPosition(new T.Vector3()); q.x -= px; return q; }, ab = new T.Vector3(), cp = new T.Vector3(), C = [];
    { const sx = this.stapX || 0, ds = (sx - (this.cSx ?? sx)) * .92; this.cSx = sx; for (const c of this.cables) for (const q of [...c.p, ...c.o]) q.x += ds; } // het snoer loopt mee met zijn stappen
    // het snoer hangt om het lijf heen, hoe hij ook gedraaid staat
    for (const s of [-1, 1]) { const p = y => { const q = L.chest.localToWorld(new T.Vector3(s * .12, y, -.01)); q.x -= px; return q; }; C.push([p(-.35), p(.68), .25]); } for (const k of 'rl') { const A = L.arms[k], n = [W_(A.up), W_(A.f1), W_(A.hand)]; C.push([n[0], n[1], .125], [n[1], n[2], .09]); }
    this.head.updateWorldMatrix(true, false);
    for (const c of this.cables) {
      for (let s = 0; s < 3; s++) {
        const h = Math.min(dt, .033) / 3; c.p.forEach((p, i) => { if (!i) return; v.copy(p).sub(c.o[i]).multiplyScalar(.93).clampLength(0, .025); c.o[i].copy(p); p.add(v); p.y -= 13 * h * h; p.x += (this.mobielK ? this.kx || 0 : 0) * 5 * h * h; });
        for (let k = 0; k < 10; k++) { c.p[0].copy(c.a); this.head.localToWorld(c.p[0]); c.p[0].x -= px;
          for (let i = 1; i < c.p.length; i++) { const a = c.p[i - 1], b = c.p[i]; v.copy(b).sub(a); const l = v.length() || 1e-6; v.multiplyScalar((l - c.seg) / l); if (i === 1) b.sub(v); else { a.addScaledVector(v, .5); b.addScaledVector(v, -.5); }
            for (const [A, B, R] of C) { ab.subVectors(B, A); const f = clamp(cp.copy(b).sub(A).dot(ab) / ab.lengthSq(), 0, 1); cp.copy(A).addScaledVector(ab, f); v.copy(b).sub(cp); const l = v.length(); if (l < R && l > 1e-5) { v.multiplyScalar(Math.min(.008, R - l) / l); b.add(v); c.o[i].add(v); } } } }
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
  doe(n, s, d, m) {
    if (/^duim/.test(n) || /^duim/.test(d || '')) { const nu = performance.now(); if (nu - (Buis.duimT ?? -1e9) < 90000) { if (/^duim/.test(n)) n = 'open'; if (/^duim/.test(d || '')) d = 'gewicht'; } else Buis.duimT = nu; } // een duim omhoog blijft bijzonder
    if (n === 'antenne' || n === 'knop') { if (this.knop(d)) return; n = 'denk'; }
    this.lijf?.doe(n, s, d, m);
  }
  // Alleen hij: draait aan de knop van zijn eigen televisie en valt dan even in een ander programma.
  knop(dan = 'rust') {
    const L = this.lijf, tv = this.tv; if (!L || !this.clipV || this.S.paars || this.zacht || this.mobielK || L.reikt || this.t < (this.knopT || 0)) return false; this.knopT = this.t + 22;
    const k = tv.knoppen[0], v = (x, y, z) => new T.Vector3(x, y, z).normalize(), P = new T.Vector3(), D = 6.4, zacht = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }; let stand = 0;
    L.doe('knopstand', D, dan, false); this.kijkVast = D;
    const u0 = k.userData, h0 = u0.doel, HD = new T.Vector3(); let vorig = 0;
    // de vingers pakken de knop vast en draaien hem echt mee; daarna laten ze los, draait de pols terug en pakken ze opnieuw
    const slag = [[.80, 1.10, -.55], [1.75, 2.05, -.55], [5.55, 5.90, .9]], los = [[1.12, 1.70], [2.10, 5.45]]; let gedaan = 0;
    const re = L.reik('r', t => {
      if (this.aard) { this.kijk = [0, -.02, 0]; this.blikT = .4; } // blijf naar de bezoeker kijken, dan is het scherm te zien
      let w = 0, open = 1 - zacht(t, .52, .74) + zacht(t, D - .55, D - .25); for (const [a, b, d] of slag) { const e = b < 5 ? los.find(q => q[0] > b - .05) : null; w += d * zacht(t, a, b) * (1 - (e ? zacht(t, e[0] + .10, e[0] + .42) : zacht(t, D - .4, D - .1))); }
      for (const [a, b] of los) open += zacht(t, a, a + .14) * (1 - zacht(t, b - .16, b)); let hoek = 0; slag.forEach(([a, b, d], i) => { hoek += d * zacht(t, a, b); if (t > b - .06 && stand === i) { stand++; if (i === 0) this.glitch = 1; if (i === 1) { this.clipAan(); this.glitch = 1; } if (i === 2) { this.clipUit(); this.glitch = 1; } } }); u0.doel = h0 + hoek; u0.hoek += (u0.doel - u0.hoek) * .5; if (t > D - .1) u0.doel = h0 + hoek;
      const M = this.head.matrixWorld, c = Math.cos(w), s = Math.sin(w), draai = (x, y, z_) => v(x * c - y * s, x * s + y * c, z_).transformDirection(M), h = draai(-.42, .34, -.84), p = draai(-.55, -.80, -.05), z = v(0, 0, 1).transformDirection(M), ver = Math.max(0, 1 - zacht(t, .30, .66) * (1 - zacht(t, D - .5, D - .1))); k.getWorldPosition(P); re.v = open > .5 ? 'grijp' : 'knijp';
      return { q: P.clone().addScaledVector(z, .030 + open * .012 + ver * .20), h, p, maat: 'greep', e: [.35 + .45 * zacht(t, .25, .62), -.92 + .57 * zacht(t, .25, .62), .10 + .30 * zacht(t, .25, .62)] };
    }, D - .1, 'grijp', [.80, -.35, .40], false); re.in = .55; re.eigenTv = true; return true;
  }
  // Het filmpje (clip.js) dat voorbijkomt als hij aan de knop draait. Zonder geluid.
  async laadClip() {
    const { clip } = await import('./clip.js'), v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: URL.createObjectURL(new Blob([Uint8Array.from(atob(clip), c => c.charCodeAt(0))], { type: 'video/mp4' })) }); v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.addEventListener('loadeddata', () => { const t = new T.VideoTexture(v); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; this.u.kc.value = t; this.clipV = v; }, { once: true }); v.load();
  }
  clipAan() { const v = this.clipV; if (!v) return; v.currentTime = 0; v.play().catch(() => {}); this.clipWil = true; }
  clipUit() { this.clipWil = false; this.clipV?.pause(); this.u.cl.value = 0; }
  // Telefoon kantelen: x en z van -1 tot 1. Schudden geeft een schrikreactie.
  // Loop naar plek x, in s seconden. De voeten zetten zelf hun stappen.
  loop(x, v = 2.2) { if (typeof v !== 'number' || Math.abs(x - this.plek.position.x) < .02 || v > 50) { this.plek.position.x = x; this.lp = null; return; } this.lp = { naar: x, v }; }
  // Eén manier van verplaatsen: eerst draaien in de looprichting, dan optrekken, doorlopen en op tijd afremmen.
  verplaats(dt) {
    this.stapX ||= 0; this.stapV ||= 0;
    const l = this.lp, wat = l ? 'plek' : 'stap', nu = l ? this.plek.position.x : this.stapX || 0, doel = l ? l.naar : this.stapDoel || 0, rest = doel - nu, A = 3.6; let w = this.wandel;
    if (w && (w.wat !== wat || Math.sign(rest) !== w.r && Math.abs(rest) > .05)) w = this.wandel = null;
    if (!w && Math.abs(rest) > .26 && !this.mobielK) w = this.wandel = { wat, r: Math.sign(rest), v: 0, max: l ? l.v : clamp(.9 + Math.abs(rest) * .45, 1, 1.6) };
    if (w) {
      const gedraaid = clamp(1 - (Math.abs((this.naarN || 0) - w.r * 1.25) - .45) / .7, .12, 1), top = Math.min(w.max * gedraaid, Math.sqrt(2 * A * Math.abs(rest)) + .02); w.v += clamp(top - w.v, -A * 1.6 * dt, A * dt); const stap = Math.min(Math.abs(rest), w.v * dt) * w.r; if (l) this.plek.position.x += stap; else this.stapX = nu + stap; this.stapV = l ? 0 : w.v * w.r;
      w.eind = (l ? doel + (this.stapX || 0) : this.plek.position.x + doel); const x0 = this.plek.position.x + (this.stapX || 0); w.straks = t => { const d = Math.abs(w.eind - x0), rem = w.v * w.v / (2 * A), vrij = Math.max(0, d - rem) / Math.max(.3, w.v); return x0 + w.r * (t <= vrij ? Math.min(d, Math.max(w.v, Math.min(w.max, w.v + .8)) * t) : Math.min(d, w.v * vrij + rem * (1 - (1 - Math.min(1, (t - vrij) * A / Math.max(.3, w.v))) ** 2))); };
      if (Math.abs(rest) < .012) { if (l) { this.plek.position.x = doel; this.lp = null; } else this.stapX = doel; this.wandel = null; this.stapV = 0; }
    } else { const wil = clamp(rest * 3, -.55, .55); this.stapV = (this.stapV || 0) + (wil - (this.stapV || 0)) * Math.min(1, dt * 6); this.stapX = nu + this.stapV * dt; if (l) { this.plek.position.x = doel; this.lp = null; this.stapX = 0; } }
  }
  kantelUit() { this.mobielK = false; this.kdx = this.kdz = 0; }
  // Een zet of tikje van buiten: r = kant waar hij heen gaat, k = hoe hard, laag = onder de schouders.
  zetje(r, k = 1, laag = 0) { if (this.zacht) k *= .4; this.duwV -= r * k * (laag ? .9 : 1.5); this.duwW += r * k * (laag ? .5 : 1.8); }
  bots(r, k = 1) { this.zetje(r, Math.min(2, k * 2)); this.mood('groot', .8); this.glitch = Math.max(this.glitch, .5); this.tv?.prik(); }
  been(n, s, k) { if (!this.zacht) this.benen?.doe(n, s, k); }
  kantel(x, z) { this.kdx = clamp(x, -1, 1); this.kdz = clamp(z, -1, 1); this.kT = 1; this.mobielK = true; }
  schrik() { if ((this.schrikT || 0) > 0) return; this.schrikT = 2.4; this.mood('groot', 1.5); this.doe('verbaasd', 1.3); this.shakeT = 0; this.glitch = 1; }
  mood(n, s) { this.moodName = n; this.moodT = s; this.moodA = 0; }
  draai(i, n) { this.tv?.draai(i, n); }
  nod() { this.nodT = 0; }
  // Hele lijf: springen, een rondje draaien, een stap opzij (stapDoel) en door de knieën (bukDoel).
  hop(n = 1) { if (!this.zacht) { this.hopN = n; this.hopT = 0; } }
  rondje(r = 1) { if (!this.zacht && !(this.draaiT < 1)) { this.draaiT = 0; this.draaiR = r; } }
  shake() { this.shakeT = 0; this.glitch = 1; this.mood('nee', 1.1); }
  // Opruimen als de bezoeker voor de ander kiest.
  weg() { this.dood = true; this.video?.pause(); this.clipV?.pause(); removeEventListener('pointermove', this.volg); document.removeEventListener('pointerleave', this.los_); this.tn.leden = this.tn.leden.filter(b => b !== this); this.s.remove(this.plek); this.plek.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) m[k]?.isTexture && m[k].dispose(); m.dispose?.(); } }); }
  tick(dt) {
    this.t += dt; const t = this.t, q = 1, z = this.zacht; this.boot += Math.min(dt * 1.0, .05); this.u.t.value = t * q; this.u.on.value = clamp((this.boot - .25) * 1.6, 0, 1);
    this.blink -= dt; if (this.blink < 0) this.blink = Math.random() < .2 ? .3 : 1.8 + Math.random() * 3.6; this.moodT -= dt; this.moodA = (this.moodA || 0) + dt; this.nodT += dt; this.shakeT += dt; this.lean *= Math.exp(-dt * 1.2); this.targetT -= dt;
    if (!z && Math.random() < dt * .09) this.glitch = .5; this.glitch *= Math.exp(-dt * 7); this.u.gl.value = this.glitch > .03 && !z ? this.glitch * q : 0;
    this.mouthTo = (this.mouthTo || 0) * Math.exp(-dt * 9); this.mouth += (this.mouthTo - this.mouth) * Math.min(1, dt * 26);
    const b = this.el.getBoundingClientRect(), cx = b.left + b.width / 2 + (this.cv ? (this.plek.position.x - this.cv.x) / this.cv.t * b.height : 0), cy = b.top + b.height * .36; let x = 0, y = 0;
    if (this.target && (this.targetT > 0 || !this.ptr)) { const e = this.target[0].getBoundingClientRect(); x = e.left + 20 + Math.min(e.width - 40, 420) * this.target[1] - cx; y = e.top + e.height / 2 - cy; }
    else if (this.ptr) { x = this.ptr[0] - cx; y = this.ptr[1] - cy; } else { x = Math.sin(t * .5) * 160 * q; y = Math.sin(t * .37) * 60 * q; }
    this.stilT += dt; const rust = (this.wg = (this.wg || 0) + ((this.stilT > 2.5 && this.targetT < 0 ? 1 : 0) - (this.wg || 0)) * Math.min(1, dt * .8)) * (z ? .55 : 1), wx = (Math.sin(t * .31) * .5 + Math.sin(t * .173 + 2) * .32) * rust, wy = Math.sin(t * .23 + 1) * .25 * rust;
    const tx = clamp(x * (1 - rust * .75) / Math.max(420, innerWidth * .5), -1, 1), ty = clamp(-y / Math.max(380, innerHeight * .6), -1, 1), k = 1 - Math.exp(-dt * 11); this.gx += (tx - this.gx) * k; this.gy += (ty - this.gy) * k;
    if (this.kijk) { const [k_, b_, c_ = 0] = this.kijk, a_ = clamp(k_ - (this.naarN || 0) * .92, -1.05, 1.05), A = this.aard || { veer: 60, demp: 11.5 }, f = this.ruisF || 0, a = a_ + Math.sin(t * 1.7 + f * 3) * .022 + Math.sin(t * .83 + f) * .03, b = b_ + Math.sin(t * 1.31 + f * 2) * .02, e = 1 - Math.exp(-dt * 14); this.gx += (clamp(a * 1.5, -1, 1) - this.gx) * e; this.gy += (clamp(b * 2, -1, 1) - this.gy) * e; this.vx += ((a - this.rx) * A.veer - this.vx * A.demp) * dt; this.vy += ((-b - this.ry) * A.veer - this.vy * A.demp) * dt; this.rv = (this.rv || 0) + ((c_ - (this.rol || 0)) * A.veer * .8 - (this.rv || 0) * A.demp) * dt; this.rol = (this.rol || 0) + this.rv * dt; } else {
    this.vx += (((tx + wx) * .62 - this.rx) * 38 - this.vx * 9.5) * dt; this.vy += ((-(ty + wy) * .24 - this.ry) * 38 - this.vy * 9.5) * dt; this.rol = (this.rol || 0) * Math.exp(-dt * 4); this.rv = 0; }
    this.rx += this.vx * dt; this.ry += this.vy * dt;
    const nod = this.nodT < .7 ? Math.sin(this.nodT / .7 * Math.PI * 2) * .13 * (1 - this.nodT / .7) : 0, sh = this.shakeT < .75 ? Math.sin(this.shakeT * (z ? 12 : 26)) * (z ? .08 : .16) * (1 - this.shakeT / .75) : 0;
    this.schrikT = (this.schrikT || 0) - dt; this.ontvT = (this.ontvT || 0) - dt;
    // Kantelen, alleen als de bezoeker dat aanzet. De vloer kantelt met de telefoon mee: eerst val je om, daarna zet je je schrap
    // en sta je weer recht ten opzichte van de echte wereld. Het zware hoofd komt altijd te laat. Kantelt het te ver, dan glijdt hij weg.
    const aan = this.mobielK, kx = aan ? this.kdx || 0 : 0, kz = aan ? this.kdz || 0 : 0; for (const [n, d_, f, w] of [['kx', kx, 90, 9], ['kz', kz, 80, 10], ['ks', kx, 9, 5.4], ['ku', kz, 9, 5.4]]) { const v = n + '_v'; this[v] = (this[v] || 0) + ((d_ - (this[n] || 0)) * f - (this[v] || 0) * w) * dt; this[n] = (this[n] || 0) + this[v] * dt; }
    const val = clamp(this.kx - this.ks, -1.2, 1.2), valz = clamp(this.kz - this.ku, -1.2, 1.2), KL = aan ? -val * .46 + this.ks * .30 : 0, KZ = aan ? valz * .30 - this.ku * .16 : 0, K = clamp(this.kx, -1.2, 1.2); this.bobV = (this.bobV || 0) + ((-val * .55 + this.ks * .12 - (this.bob || 0)) * 70 - (this.bobV || 0) * 3.4) * dt; this.bob = clamp((this.bob || 0) + this.bobV * dt, -.6, .6); this.jaV = (this.jaV || 0) + ((valz * .5 - (this.ja || 0)) * 70 - (this.jaV || 0) * 3.6) * dt; this.ja = clamp((this.ja || 0) + this.jaV * dt, -.45, .45);
    { const g = Math.abs(K) > .5 ? (K - Math.sign(K) * .5) * 3.4 : -(this.glX || 0) * 1.6; this.glV = ((this.glV || 0) + g * dt) * Math.exp(-dt * 2.6); this.glX = (this.glX || 0) + this.glV * dt; const m = this.glMax ?? .55; if (Math.abs(this.glX) > m) { this.glX = Math.sign(this.glX) * m; if (Math.abs(this.glV) > .3) this.bots(-Math.sign(this.glX), Math.abs(this.glV)); this.glV *= -.35; } }
    const L = this.lijf, R = L ? L.R : { x: 0, y: 0, z: 0, schuif: 0, hup: 0, kop: [0, 0, 0] };
    if (L && aan) { const w = Math.max(Math.abs(val) * 1.5, Math.abs(K) * .95); if (w > .55 && L.pose !== 'balans' && !L.reikt) { this.doe('balans', 1.1); this.mood('groot', 1); this.wiebel = 1; } else if (w > .45 && L.pose === 'balans') L.hold = Math.max(L.hold, .5); else if (this.wiebel && w < .15 && L.pose !== 'balans') { this.wiebel = 0; this.doe('schouders', 1.2, 'gewicht'); this.mood('streep', 1.1); } }
    // iemand raakt of duwt hem: het lijf veert mee en komt terug
    this.duwV += (-this.duwX * 85 - this.duwV * 8.5) * dt; this.duwX = clamp(this.duwX + this.duwV * dt, -.3, .3); this.duwW += (-this.duwY * 80 - this.duwW * 8) * dt; this.duwY = clamp(this.duwY + this.duwW * dt, -.45, .45); this.leunN = (this.leunN || 0) + (this.leun - (this.leunN || 0)) * Math.min(1, dt * 3.2); { const w = this.wandel, ver = w ? Math.abs(w.eind - this.plek.position.x - (this.stapX || 0)) : 0, wil = w && (ver > .38 || !w.eind) ? w.r * 1.25 : this.naar; this.naarV = (this.naarV || 0) + ((wil - (this.naarN || 0)) * 30 - (this.naarV || 0) * 11) * dt; this.naarV = clamp(this.naarV, -4.2, 4.2); this.naarN = (this.naarN || 0) + this.naarV * dt; }
    this.neck.rotation.set(this.ry + R.kop[0] + (nod + this.lean * .05 + this.mouth * .025) + Math.sin(t * 1.1) * .008 + this.ja, this.rx + R.kop[1] + this.duwY * .35 + sh + Math.sin(t * .6) * .02, -this.rx * .09 + R.kop[2] + Math.sin(t * .8) * .012 + this.bob - this.duwX * .5 - (this.rol || 0));
    { const n = this.neck.rotation; n.x = clamp(n.x, -.5, .55); n.y = clamp(n.y, -1.15, 1.15); n.z = clamp(n.z, -.42, .42); } // verder draait een nek niet
    this.hals?.top.quaternion.copy(this.neck.quaternion);
    const f0 = this.ruisF || 0, g0 = z ? .3 : 1; this.verplaats(dt);
    let hy = 0, dr = 0, tr = 0; if (this.hopN > 0) { this.hopT += dt * 2.5; if (this.hopT >= this.hopN) this.hopN = 0; else hy = Math.sin(this.hopT % 1 * Math.PI) * .15; } if (this.draaiT < 1) { this.draaiT += dt / 1.05; const u = Math.min(1, this.draaiT); dr = (u * u * (3 - 2 * u)) * Math.PI * 2 * this.draaiR; hy += Math.sin(u * Math.PI) * .05; }
    this.plekV = this.wandel?.wat === 'plek' ? this.wandel.v : 0;
    const px = this.plek.position.x, draait = this.draaiT < 1, B = { gang: this.wandel && this.wandel.eind !== undefined ? this.wandel : null, x: px + this.stapX + (this.glX || 0), z: 0, yaw: dr + this.naarN, vx: this.stapV + (this.glV || 0) + (this.plekV || 0), lucht: hy, vrij: this.hopN > 0 || draait, haast: Math.abs(K) > .4 || Math.abs(this.glV || 0) > .25, wip: aan ? clamp(valz * .8, -.35, .5) : 0 }; tr = -clamp(this.stapV + (this.plekV || 0), -1.5, 1.5) * .02;
    const adem = Math.sin(t * .95 + f0 * 2) * .008 * g0, BN = this.benen, hz = BN ? BN.heupZ + R.schuif * .5 : 0, wieg = Math.sin(t * .62 + f0) * .018 * g0; // rustig van het ene op het andere been
    this.root.rotation.set(KZ * .6, this.rx * .10 + dr + this.naarN + Math.sin(t * .7 + f0) * .04 * g0 + this.duwY * .3, KL * .55 + tr + adem + this.duwX * .35 + this.leunN * .5);
    // het lijf kantelt om de voeten, niet om de navel
    const as = this.root.rotation.z * 1.5; this.root.position.set(B.x - px + R.schuif + wieg - as + (BN ? BN.heupZ * .35 : 0), Math.max(0, R.hup) * .4 + Math.min(0, R.hup) + hy, KZ * .9); const br = Math.sin(t * 1.6); if (L) {
      const c = L.chest, h = L.hips; L.kracht = z ? .7 : 1; L.kantel = this.root.rotation.z * -1; this.neck.updateMatrix(); this.head.updateMatrix(); (L.kop ||= new T.Matrix4()).multiplyMatrices(this.neck.matrix, this.head.matrix); L.tick(dt, t, q); c.scale.set(1 + br * .003, 1 + br * .003, 1 + br * .01); this.neck.position.y = this.neckY + br * .003;
      h.rotation.set(0, R.y * .25, hz); c.rotation.set(R.x + this.lean * .02 + KZ * .5, this.rx * .12 + R.y * .75 + this.duwY * .8, R.z - hz * 1.15 + Math.sin(t * .55) * .012 + KL * .45 + this.duwX * .75 + this.leunN * .6); BN?.tick(dt, B, this.root, q); this.root.updateMatrixWorld(true);
    }
    if (this.clipWil && !this.lijf?.reikt) this.clipUit(); if (this.clipWil && !this.u.cl.value && this.clipV.readyState > 1 && this.clipV.currentTime > 0) this.u.cl.value = 1; this.camera(1 - Math.exp(-dt * 3.2));
    if (q) this.storing(dt); this.tv?.tick(dt, this.neck.rotation.y + this.root.rotation.y, this.neck.rotation.x); this.drawFace(dt); if (this.cables) this.stepCables(dt);
  }
}
