// Danser: leest een dans uit de map dansen en rekent per tel uit waar armen, heupen en knieën horen.
// Alle techniek staat hier, de passen zelf staan per dans in een eigen bestand (zie dansen/LEESMIJ.md).
import { polsdoel, LOS } from './gebaren.js';
import { DANSEN } from './dansen/index.js';
export const DANS = Object.fromEntries(DANSEN.map(d => [d.naam, d]));

const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), glad = u => u * u * (3 - 2 * u), meng = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u), nor = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };

// Houdingen voor een arm, op maat van dit lijf. t = plek van de pols (naar buiten, omhoog, naar voren), e = kant van de elleboog,
// h = richting van de vingers, p = handpalm, v = handvorm. tegen = de hand steekt over, k zegt welke arm bovenop ligt.
function houdingen(F, zij, eigen = {}) {
  const [sx, sy, sz] = F.S0, af = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])), L = af(F.S0, F.E0) + af(F.E0, F.W0), tv = zij ? .40 : .42, heup = F.eigen?.heupen || [.50, -.13, .05], voor = [sx - .05, sy - .03, sz + L - .02], buik = zij ? .31 : .33;
  return {
    'hangend': { t: [sx + .17, sy - L * .955, sz + .20], e: [.6, 0, -.8], h: [.02, -.95, .3], p: [-.88, -.09, -.47], v: 'los' },
    'vooruit, palm omlaag': { t: voor, e: [.75, -.65, 0], h: [-.02, .03, 1], p: [0, -1, .03], draai: 0, v: 'plat' },
    'vooruit, palm omhoog': { t: voor, e: [.55, -.85, 0], h: [.02, .03, 1], p: [0, 1, -.03], draai: 1, v: 'plat' },
    'opzij': { t: [sx + L - .03, sy, sz + .06], e: [0, -1, -.2], h: [1, 0, .05], p: [0, -1, 0], v: 'plat' },
    'omhoog': { t: [sx + .34, sy + L * .9, sz + .10], e: [1, 0, .1], h: [.05, 1, 0], p: [-.2, 0, 1], v: 'open' },
    'andere schouder': k => ({ t: [zij ? -.10 : -.13, sy - (k === 'r' ? .10 : .06), buik + (k === 'r' ? .08 : -.01)], e: [.55, -.80, .35], h: [-.80, .50, -.28], p: [-.10, -.30, -.95], v: 'leg', aan: { plek: 'voorschouder', over: true, h: [-.80, .58, 0], e: [.35, -.85, k === 'r' ? .55 : .15] } }),
    'eigen schouder': { t: [sx + .10, sy - .02, .26], e: [.75, -.60, .10], h: [-.35, .75, -.50], p: [-.20, -.50, -.85], v: 'dicht' },
    'achterhoofd': { t: [tv + .17, 1.06, -.12], e: [1, .10, -.05], h: [-.35, .72, -.60], p: [-.92, -.05, .35], v: 'dicht' },
    'voor het gezicht': { t: [.24, .98, .62], e: [.9, -.45, .1], h: [-.45, .88, -.10], p: [-.10, -.10, -1], v: 'open' },
    'andere heup': k => ({ t: [zij ? -.02 : -.05, zij ? .06 : -.03, buik + (k === 'r' ? .07 : .0)], e: [.80, -.35, .25], h: [-.72, -.66, .02], p: [-.15, .05, -1], v: 'leg', aan: { plek: 'lies', over: true, h: [-.80, -.60, 0], e: [.80, -.35, k === 'r' ? .35 : .05] } }),
    'eigen heup': { t: heup, e: [1, -.1, -.45], h: [-.38, -.6, .55], p: [-.8, -.1, -.3], v: 'heup', aan: { plek: 'heup', h: [-.1, -.55, .83], e: [1, 0, -.35] } }, ...eigen
  };
}
// Onderweg gaat een hand met een boog langs of voor het lijf, nooit door hoofd of romp.
const OMWEG = { hoofd: F => [F.S0[0] + .33, .70, .42], borst: () => [.26, .36, .56], buik: () => [.36, .16, .46] };
const hoog = n => /hoofd|gezicht|omhoog/.test(n), laag = n => /heup|hangend/.test(n);
function omweg(a, b, F) { if (a === b) return null; if (hoog(a) !== hoog(b)) return OMWEG.hoofd(F); if (/^vooruit/.test(a) && /^vooruit/.test(b)) return null; if (/andere/.test(a) || /andere/.test(b)) return laag(a) && laag(b) ? OMWEG.buik() : OMWEG.borst(); return null; }

export class Danser {
  constructor(b, wie, dans) {
    Object.assign(this, { b, wie, dans, t: 0, rol: dans.rollen?.[wie] || {}, tel: 60 / dans.bpm, gniffel: 0, faseR: Math.random() * 9 }); const F = b.lijf.F; this.H = houdingen(F, wie === 'zij', dans.houdingen); this.naar = polsdoel(F); this.F = F;
    this.eind = (dans.aftellen + dans.tellen * dans.rondes) * this.tel; this.lijn = { r: [], l: [], heup: [] }; this.maakLijn(); this.pose = 'dans:' + dans.naam;
    const arm = { ...LOS, v: 'los' }; this.P = b.lijf.POSES[this.pose] = { ruim: 1, r: { ...arm }, l: { ...arm }, a: (A, T, k) => Object.assign(A, this.arm(k)), ra: R => this.romp(R), vast: (T, k) => { const n = this.nu(k), h = this.punt(k, n.n); return h.aan && this.t < this.eind ? { aan: h.aan, in: this.tel * .75, sleutel: n.n + n.t } : null; } };
    this.blikken = (this.rol.blikken || []).map(x => [this.tijd(x.ronde || 1, x.tel), x]).sort((a, b) => a[0] - b[0]);
  }
  per(v, ronde) { return Array.isArray(v) ? v[Math.min(v.length, ronde) - 1] : v || 0; }
  tijd(ronde, tel) { return (this.dans.aftellen + (ronde - 1) * this.dans.tellen + tel - 1) * this.tel; }
  // Van passen naar een tijdlijn per arm en voor de heupen. Rechts van de danser staat links in beeld.
  maakLijn() {
    const D = this.dans, KANT = { rechts: 'l', links: 'r' }, zet = (k, t, n) => { if (!this.H[n]) { console.error(`Dans ${D.naam}: onbekende houding "${n}"`); return; } this.lijn[k].push({ t, n }); };
    for (const [w, k] of Object.entries(KANT)) this.lijn[k].push({ t: -9, n: this.H[D.begin?.[w]] ? D.begin[w] : 'hangend' });
    for (let r = 1; r <= D.rondes; r++) for (const goed of D.passen) {
      const pas = this.rol.fouten?.find(f => (f.ronde || r) === r && f.tel === goed.tel) || goed, los = this.per(this.rol.slordig, r), t = this.tijd(r, goed.tel) + (this.per(this.rol.telaat, r) + (los ? (Math.random() - .35) * .3 * los : 0)) * this.tel;
      for (const [w, k] of Object.entries(KANT)) if (pas[w]) zet(k, t, pas[w]);
      if (pas.heupen) { const x = { 'van rechts naar links': [-1, 1], 'van links naar rechts': [1, -1], midden: [0, 0] }[pas.heupen]; if (x) this.lijn.heup.push({ t, van: x[0], naar: x[1] }); else console.error(`Dans ${D.naam}: onbekende heupen "${pas.heupen}"`); }
    }
    for (const k in this.lijn) this.lijn[k].sort((a, b) => a.t - b.t);
  }
  ronde() { return klem(Math.floor((this.t / this.tel - this.dans.aftellen) / this.dans.tellen) + 1, 1, this.dans.rondes); }
  punt(k, n) { const h = this.H[n]; return typeof h === 'function' ? h(k) : h; }
  nu(k) { const l = this.lijn[k]; let i = l.length - 1; while (i > 0 && l[i].t > this.t) i--; return l[i]; }
  arm(k) {
    const l = this.lijn[k]; let i = l.length - 1; while (i > 0 && l[i].t > this.t) i--; const nu = l[i], oud = l[Math.max(0, i - 1)], B = this.punt(k, nu.n), A = this.punt(k, oud.n), los = this.per(this.rol.slordig, this.ronde()), duur = this.tel * (los ? .95 : .72), u = glad(klem((this.t - nu.t) / duur)), w = omweg(oud.n, nu.n, this.F);
    let t = meng(A.t, B.t, u), h = nor(meng(A.h, B.h, u)), p; let e = meng(A.e, B.e, u); const via = (a, m, b_) => { const c = m.map((x, i) => 2 * x - (a[i] + b_[i]) / 2); return meng(meng(a, c, u), meng(c, b_, u), u); }; if (w) { t = via(A.t, w, B.t); if (hoog(oud.n) !== hoog(nu.n)) e = via(A.e, [.62, -.78, .05], B.e); } // halverwege precies door het tussenpunt
    if (A.draai !== undefined && B.draai !== undefined) { const a = (A.draai + (B.draai - A.draai) * u) * Math.PI; p = [-Math.sin(a), -Math.cos(a), 0]; } else p = nor(meng(A.p, B.p, u).map(x => x + 1e-4)); // de onderarm draait met de duim bovenlangs
    const s = this.t * 1.7 + this.faseR + (k === 'r' ? 2 : 0), slag = Math.abs(Math.sin(Math.PI * this.t / this.tel)); t = [t[0] + Math.sin(s) * .035 * los, t[1] + (Math.sin(s * 1.3) * .05 - (/vooruit/.test(nu.n) ? .09 : 0) * u) * los + slag * .012, t[2]];
    this.P[k].v = u > .5 ? B.v : A.v; return this.naar({ t, e, h, p, v: B.v });
  }
  // heupen en knieën: licht verend op de tel, en op de heuptellen een echte boog
  heup() { const l = this.lijn.heup; let x = 0, boog = 0; const n = l.findLast(q => q.t <= this.t); if (n) { const u = (this.t - n.t) / this.tel, vrij = 1 - glad(klem((u - 1.1) / .7)); if (u < 1.9) { const g = glad(klem(u)); x = (n.van + (n.naar - n.van) * g) * vrij; boog = Math.sin(klem(u) * Math.PI) * vrij; } } return [x, boog]; }
  romp(R) {
    const [x, boog] = this.heup(), z = this.rol.zwier ?? 1, m = Math.PI * this.t / this.tel, veer = Math.abs(Math.sin(m)), wieg = Math.sin(m), los = this.per(this.rol.slordig, this.ronde()), stil = 1 - Math.min(1, Math.abs(x) + boog);
    R.schuif += (x * .25 * z) + wieg * .022 * stil; R.z += -x * .17 * z - wieg * .014 * stil; R.y += x * .12 + boog * .05 * z; R.x += boog * .07 * z + .015 + los * .03; R.hup += -.035 - veer * .022 - boog * .05; R.kop[2] += x * .05 + wieg * .02;
    if (this.gniffel > 0) { const g = Math.min(1, this.gniffel * 3); R.hup += Math.abs(Math.sin(this.t * 14)) * .014 * g; R.op += .02 * g; R.kop[0] += (.04 + Math.sin(this.t * 14) * .025) * g; }
  }
  // Geeft de blikken die nu aan de beurt zijn. false = klaar.
  stap(dt) {
    const b = this.b, L = b.lijf; this.t += dt; this.gniffel -= dt; const B = b.benen, br = this.dans.begin?.voeten === 'schouderbreed' ? .055 : 0; B.breed = (B.breed || 0) + ((this.t < this.eind ? br : 0) - (B.breed || 0)) * Math.min(1, dt * 4);
    if (this.t >= this.eind + this.tel * 1.2) { this.stop(); return false; }
    if (L.pose !== this.pose && L.pose !== 'balans') L.doe(this.pose, 99, 'rust', false); const nu = []; while (this.blikken.length && this.blikken[0][0] <= this.t) nu.push(this.blikken.shift()[1]); for (const x of nu) if (x.gniffel) this.gniffel = x.gniffel; return nu;
  }
  stop() { this.b.benen.breed = 0; if (this.b.lijf.pose === this.pose) this.b.lijf.doe('rust', 9, 'rust', false); }
}
