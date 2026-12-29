import * as T from 'three';
// Lichaamstaal van Buis. Alles is geschreven voor de arm rechts in beeld (r). x is naar buiten, y omhoog, z naar voren.
// Een arm: b/o = richting bovenarm en onderarm, of t = plek van de pols en e = kant waar de elleboog heen wijst.
// h = richting van de hand, p = kant waar de palm heen wijst, v = handvorm.
// romp: x = voorover, z = opzij richting r, y = draai, kop = [knik, draai, kantel], schuif = gewicht opzij, op = schouders omhoog.
// a(A, T, arm) beweegt de arm, ra(R, T) beweegt de romp, f(vinger, T) beweegt vingers. ruim = halve breedte die in beeld moet passen.
export const VORM = {
  los: { k: [.16, .20, .27, .33, .40], w: .3 }, open: { k: [0, .1, .16, .22, .3], w: .7 }, plat: { k: [-.05, 0, .03, .05, .08], w: .85 }, dicht: { k: [.12, .02, .03, .05, .08], w: .2 },
  vuist: { k: [1.25, 1.5, 1.55, 1.55, 1.5], w: 0 }, duim: { k: [-.3, 1.5, 1.55, 1.55, 1.5], w: 0 }, wijs: { k: [1.1, .03, 1.4, 1.5, 1.5], w: .1 }, kin: { k: [.25, .4, 1.15, 1.3, 1.4], w: .05 }, greep: { k: [.3, .55, .62, .68, .75], w: .08 },
  geld: { k: [.75, .85, .8, 1.15, 1.25], w: .1 }, bel: { k: [-.35, 1.5, 1.55, 1.5, .02], w: .9 }, typ: { k: [.25, .5, .5, .5, .55], w: .35 },
  grijp: { k: [.42, .62, .95, 1.15, 1.25], w: .12 }, knijp: { k: [.60, .82, 1.05, 1.2, 1.3], w: .08 }, leg: { k: [.18, .20, .24, .28, .32], w: .25 },
  heup: { k: [-.15, .22, .26, .30, .36], w: .25 }, groet: { k: [.08, .06, .07, .10, .16], w: .55 }, schrap: { k: [.05, .12, .16, .2, .26], w: .75 }
};
const RUST = { b: [.17, -.98, .02], o: [.05, -.955, .29], h: [.02, -.95, .3], p: [-.88, -.09, -.47], v: 'los' };
// aan = de hand ligt echt op het eigen lijf. plek: zie Huid.plek, over = op de andere helft van het lijf, tik = kloppen.
const HEUP = { t: [.50, -.13, .05], e: [1, -.1, -.45], h: [-.38, -.6, .55], p: [-.8, -.1, -.3], v: 'heup', aan: { plek: 'heup', h: [-.1, -.55, .83], e: [1, 0, -.35] } };
const LOS = { ...RUST, b: [.24, -.95, .08], o: [.12, -.9, .38], h: [.08, -.92, .36] };
const OPEN = { b: [.2, -.93, .3], o: [.16, .3, .94], h: [.42, .3, .85], p: [-.4, .85, -.1], v: 'open' };
const sin = Math.sin, abs = Math.abs;

const maak = () => ({
  rust: { r: RUST, l: RUST },
  gewicht: { r: LOS, l: RUST, romp: { z: .05, schuif: .06, kop: [0, .05, -.06] } },
  open: { r: OPEN, l: { ...OPEN, o: [.1, .22, .96] }, romp: { x: .03, kop: [0, 0, .04] } },
  uitleg: { r: { ...OPEN, o: [.08, .48, .87], h: [.22, .6, .77], p: [-.65, .55, .3] }, l: LOS, romp: { z: .03, kop: [.02, 0, .07] }, a(A, T, k) { if (k === 'r') { A.o[0] += sin(T * 2.6) * .16; A.o[1] += sin(T * 5.2) * .07; A.h[0] += sin(T * 2.6 - .5) * .25; } } },
  // Grote, blije zwaai: hele arm hoog in de lucht, heel het lijf doet mee.
  // zwaaien: elleboog laag naast het lijf, hand komt via voren omhoog, onderarm wiegt, hand sleept erachteraan en na een paar slagen dooft het uit
  zwaai: { ruim: .95, r: { b: [.60, -.72, .34], o: [.26, .95, .20], h: [.24, .96, .14], p: [-.10, -.10, 1], v: 'groet' }, l: LOS, romp: { x: -.015, z: -.02, op: .01, kop: [-.02, 0, .05] },
    a(A, T, k) { if (k !== 'r') return; const op = Math.min(1, T / .42), e = op * op * (3 - 2 * op), g = Math.min(1, Math.max(0, T - .38) * 3) * (T < 1.7 ? 1 : Math.max(.25, 1 - (T - 1.7) * 1.2)), f = (T - .38) * 9.2, w = sin(f); A.o = [.10 + (A.o[0] - .10) * e + w * .30 * g, .30 + (A.o[1] - .30) * e, .95 + (A.o[2] - .95) * e]; A.b[0] += w * .035 * g; A.h = [A.o[0] + sin(f - .8) * .16 * g, A.o[1] + .04, A.o[2] - .04]; },
    ra(R, T) { R.z += sin((T - .38) * 9.2 - .7) * .006; R.kop[2] += sin(T * 2.2) * .025; } },
  denk: { r: { b: [-.02, -.72, .69], o: [-.42, .88, .22], h: [-.35, .9, .2], p: [-.5, 0, -.85], v: 'kin' }, l: { b: [.1, -.97, .22], o: [-.84, .2, .5], h: [-.95, .2, .22], p: [0, -.2, -1], v: 'greep' }, romp: { x: .05, z: .03, kop: [-.05, .12, -.1] }, f: (i, T) => i === 1 ? Math.max(0, sin(T * 3.1)) * .35 : 0 },
  duim: { r: { b: [.16, -.86, .48], o: [-.02, .52, .85], h: [-.1, .12, .99], p: [-1, 0, -.1], v: 'duim' }, l: LOS, romp: { x: .04, kop: [.04, 0, .06] }, a(A, T, k) { if (k === 'r') A.o[2] += Math.exp(-T * 4) * sin(T * 16) * .3; } },
  duimen: { r: { b: [.2, -.84, .5], o: [.02, .5, .86], h: [-.1, .14, .99], p: [-1, 0, -.1], v: 'duim' }, l: { b: [.2, -.84, .5], o: [.02, .5, .86], h: [-.1, .14, .99], p: [-1, 0, -.1], v: 'duim' }, romp: { x: -.03, op: .03 }, a(A, T) { A.o[1] += sin(T * 7) * .08; }, ra(R, T) { R.hup += abs(sin(T * 3.5)) * .02; } },
  schouders: { r: { b: [.2, -.94, .28], o: [.24, .46, .85], h: [.5, .3, .81], p: [-.25, .9, 0], v: 'open' }, l: { b: [.2, -.94, .28], o: [.24, .46, .85], h: [.5, .3, .81], p: [-.25, .9, 0], v: 'open' }, romp: { op: .065, x: -.02, kop: [.03, 0, .17] } },
  stop: { r: { b: [.2, -.82, .53], o: [.05, .72, .69], h: [0, .98, .15], p: [0, -.1, 1], v: 'dicht' }, l: LOS, romp: { x: -.07, z: -.03, kop: [-.04, 0, -.05] } },
  nee: { r: { b: [.18, -.84, .5], o: [.02, .86, .5], h: [0, 1, .08], p: [-.2, 0, 1], v: 'wijs' }, l: HEUP, romp: { x: -.03, z: .03 }, a(A, T, k) { if (k === 'r') { A.o[0] += sin(T * 11) * .2; A.h[0] += sin(T * 11 - .4) * .5; } } },
  wijs: { r: { b: [.2, -.86, .47], o: [.02, .32, .95], h: [.52, .22, .82], p: [-.4, -.75, .5], v: 'wijs' }, l: LOS, romp: { z: .05, x: .03, kop: [0, .1, .05] }, a(A, T, k) { if (k === 'r') { const s = Math.max(0, sin(T * 5)) * Math.exp(-T * .5) * .2; A.o[0] += s; A.h[0] += s; } } },
  luister: { r: { b: [.12, -.95, .28], o: [-.36, .13, .92], h: [-.8, -.12, .58], p: [-.45, -.25, -.85], v: 'greep' }, l: { b: [.12, -.95, .3], o: [-.5, .0, .72], h: [-.86, -.02, .3], p: [-.25, -.1, -.95], v: 'greep' }, romp: { x: .07, kop: [.02, .04, .1] } },
  oor: { r: { t: [.70, 1.06, .22], e: [1, -.35, -.1], h: [-.25, .95, .1], p: [-.3, 0, 1], v: 'dicht' }, l: LOS, romp: { x: .1, z: .09, kop: [.02, -.2, .16] } },
  juich: { ruim: 1.2, r: { b: [.74, .40, .34], o: [.2, .97, .14], h: [.05, .99, .1], p: [-.3, 0, 1], v: 'vuist' }, l: { b: [.74, .40, .34], o: [.2, .97, .14], h: [.05, .99, .1], p: [-.3, 0, 1], v: 'vuist' }, romp: { op: .05, x: -.07, kop: [-.08, 0, 0] }, a(A, T) { const w = abs(sin(T * 6.4)); A.b[1] += w * .22 - .1; A.o[0] += (1 - w) * .3; }, ra(R, T) { R.hup += abs(sin(T * 6.4)) * .06; R.kop[2] += sin(T * 6.4) * .07; } },
  // klappen: de handpalmen raken elkaar echt, voor de borst. De ene hand ligt iets schuin op de andere.
  klap: { r: { t: [.10, .40, .56], e: [.8, -.7, 0], h: [-.10, .62, .78], p: [-1, 0, 0], v: 'dicht' }, l: { t: [.10, .37, .56], e: [.8, -.7, 0], h: [-.10, .6, .78], p: [-1, 0, 0], v: 'dicht' }, romp: { x: .02, kop: [-.02, 0, .05] },
    vast(T, k, L) { const w = Math.pow(abs(sin(Math.max(0, T - .4) * 8.2)), .8) * (T > .4 ? 1 : 0), o = .17 * w; return { q: [o + .002, .47 + (k === 'r' ? .012 : 0), .60], h: k === 'r' ? [-.06 + w * .1, .72, .69] : [-.02 + w * .1, .52, .85], p: [-1, 0, w * .12], e: [.75, -.7, -.05], maat: L.maat.vlak }; },
    ra(R, T) { R.kop[2] += sin(T * 4.1) * .04; R.hup += abs(sin(T * 4.1)) * .008; } },
  hart: { r: { t: [.24, .47, .33], e: [.8, -.75, .1], h: [-.93, .3, .06], p: [-.05, 0, -1], v: 'leg', aan: { plek: 'borst', over: true, h: [-.92, .38, 0], e: [.6, -.8, 0], tik: 1 } }, l: LOS, romp: { x: .06, z: .02, kop: [.06, 0, .12] }, a(A, T, k) { if (k === 'r') A.o[2] += Math.max(0, sin(T * 6)) * .05; } },
  heupen: { r: HEUP, l: HEUP, romp: { x: -.06, z: .03, op: .01, kop: [-.04, 0, .05] } },
  verbaasd: { r: { t: [.70, 1.02, .26], e: [.9, -.6, .2], h: [.06, 1, .08], p: [-1, 0, .1], v: 'open' }, l: { t: [.64, 1.04, .20], e: [.9, -.6, .2], h: [-.02, 1, .08], p: [-1, 0, .1], v: 'open' }, romp: { x: -.1, op: .05, kop: [-.05, 0, 0] }, ra(R, T) { R.kop[1] += Math.exp(-T * 2) * sin(T * 22) * .08; } },
  antenne: { r: { t: [.72, 1.24, .22], e: [1, -.5, .1], h: [-.12, .98, .1], p: [-1, 0, .1], v: 'vuist' }, l: LOS, romp: { z: -.04, op: .04, kop: [.05, 0, .13] }, a(A, T, k) { if (k === 'r') { const w = Math.max(0, sin(T * 9)); A.o[0] += .22 - w * .3; A.h[0] += .4 - w * .5; } }, ra(R, T) { R.kop[2] += Math.max(0, sin(T * 9 - .5)) * .04; } },
  geld: { r: { t: [.46, .45, .46], e: [.7, -.8, -.1], h: [.02, .82, .56], p: [-.3, .35, -.88], v: 'geld' }, l: LOS, romp: { x: .06, z: .04, kop: [.03, .05, .1] }, f: (i, T) => i === 0 ? sin(T * 8) * .16 : i < 3 ? sin(T * 8 + 1.6) * .14 : 0 },
  typ: { r: { t: [.25, .22, .50], e: [.8, -.6, -.2], h: [-.2, -.1, .95], p: [0, -1, -.1], v: 'typ' }, l: { t: [.25, .22, .50], e: [.8, -.6, -.2], h: [-.2, -.1, .95], p: [0, -1, -.1], v: 'typ' }, romp: { x: .08, kop: [.12, 0, .03] }, a(A, T, k) { A.o[1] += sin(T * 13 + (k === 'r' ? 0 : 2)) * .03; }, f: (i, T, k) => Math.max(0, sin(T * 15 + i * 1.9 + (k === 'r' ? 0 : 2.4))) * .5 },
  bel: { r: { t: [.72, 1.02, .24], e: [.9, -.6, .1], h: [-.12, .98, .06], p: [-1, 0, .15], v: 'bel' }, l: LOS, romp: { z: .06, kop: [0, .08, .16] }, a(A, T, k) { if (k === 'r') A.h[0] += sin(T * 14) * .06; } },
  buig: { r: { t: [-.02, .22, .38], e: [.9, -.6, .2], h: [-.95, .02, .1], p: [0, 0, -1], v: 'leg', aan: { plek: 'maag', over: true, h: [-1, .05, 0], e: [.8, -.6, .1] } }, l: { ...LOS, b: [.42, -.88, -.18], o: [.4, -.86, -.1] }, romp: { x: .42, kop: [.18, 0, 0] } },
  // spierballen, handkus, giechelen achter de hand, fluisteren en in slaap vallen
  spier: { ruim: 1.05, r: { b: [.93, .16, .1], o: [-.12, .98, .12], h: [-.42, .9, .05], p: [-.6, -.3, .7], v: 'vuist' }, l: { b: [.93, .16, .1], o: [-.12, .98, .12], h: [-.42, .9, .05], p: [-.6, -.3, .7], v: 'vuist' }, romp: { x: -.05, op: .03 }, a(A, T, k) { const w = Math.pow(abs(sin(T * 3.1 + (k === 'r' ? 0 : 1.2))), 3); A.o[0] -= w * .4; A.b[1] += w * .13; } },
  kus: { r: { t: [.16, .78, .64], e: [.35, -.95, .05], h: [-.30, .93, .15], p: [0, 0, -1], v: 'dicht' }, l: LOS, romp: { x: .05, z: .02 }, a(A, T, k) { if (k !== 'r') return; const u = Math.min(1, Math.max(0, (T - .6) * 1.9)), w = u * u * (3 - 2 * u), m = (x, y) => x.map((v, i) => v + (y[i] - v) * w); A.b = m(A.b, [.34, -.62, .71]); A.o = m(A.o, [.30, .30, .90]); A.h = m(A.h, [.26, .30, .92]); A.p = m(A.p, [-.1, 1, -.25]); } },
  giechel: { r: { t: [.17, .74, .62], e: [.35, -.95, .1], h: [-.52, .84, .1], p: [0, 0, -1], v: 'dicht' }, l: { b: [.1, -.97, .22], o: [-.84, .2, .5], h: [-.95, .2, .22], p: [0, -.2, -1], v: 'greep' }, romp: { x: .08, op: .02 }, ra(R, T) { R.hup += abs(sin(T * 13)) * .012; R.kop[0] += sin(T * 13) * .035; R.kop[2] += sin(T * 2.6) * .07; } },
  fluister: { r: { t: [.60, 1.02, .34], e: [.7, -.8, -.1], h: [-.1, .97, .15], p: [-.45, 0, -.9], v: 'dicht' }, l: LOS, romp: { z: -.09, schuif: .09, y: .12 }, ra(R, T) { R.kop[0] += sin(T * 9) * .02; } },
  slaap: { r: LOS, l: RUST, romp: { x: .1, z: .05, op: -.02, kop: [.22, 0, .2] }, ra(R, T) { R.kop[0] += sin(T * 1.7) * .07 + Math.min(.12, T * .04); R.hup += sin(T * 1.7) * .008; } },
  strek: { ruim: 1.0, r: { b: [.84, .5, .12], o: [.1, .98, .05], h: [-.05, .98, 0], p: [0, .3, 1], v: 'vuist' }, l: { b: [.84, .5, .12], o: [.1, .98, .05], h: [-.05, .98, 0], p: [0, .3, 1], v: 'vuist' }, romp: { x: -.12, op: .06, kop: [-.14, 0, .1] }, ra(R, T) { R.z += sin(T * 1.5) * .07; } },
  // evenwicht zoeken: ellebogen los gebogen, armen maken kleine cirkels, en de arm aan de hoge kant gaat omhoog
  balans: { ruim: 1.05, r: { b: [.72, -.66, .20], o: [.74, -.10, .62], h: [.80, .06, .56], p: [-.10, -1, .12], v: 'schrap' }, l: { b: [.66, -.72, .16], o: [.70, -.22, .66], h: [.76, -.04, .60], p: [-.10, -1, .12], v: 'schrap' }, smal: { b: [.34, -.92, .22], o: [.30, -.25, .90], h: [.36, -.05, .90], p: [-.15, -1, .1], v: 'schrap' }, romp: { op: .02, x: .03 },
    a(A, T, k, L, s) { const f = T * 6.2 + (k === 'r' ? 0 : 2.3), e = Math.min(1, T * 3), sch = Math.max(-.45, Math.min(.6, -(L?.kantel || 0) * s * 1.6)); A.b[1] += (sin(f) * .15 + sch) * e; A.b[2] += Math.cos(f) * .15 * e; A.o[1] += (sin(f - .7) * .20 + sch * .8) * e; A.o[2] += Math.cos(f - .7) * .12 * e; A.h[1] += (sin(f - 1.3) * .22 + sch * .7) * e; } },
  // een zet krijgen: het bovenlijf veert terug, de ellebogen buigen en de handen komen even half omhoog
  opvang: { r: { b: [.30, -.93, .16], o: [.22, -.10, .97], h: [.20, .12, .97], p: [-.55, -.80, .20], v: 'open' }, l: { b: [.36, -.91, .10], o: [.30, -.30, .90], h: [.28, -.10, .95], p: [-.55, -.80, .20], v: 'los' }, romp: { x: -.05 }, a(A, T) { const w = Math.exp(-T * 3.2) * sin(T * 7); A.o[1] += w * .45; A.h[1] += w * .5; A.b[0] += w * .12; }, ra(R, T) { R.x -= Math.exp(-T * 4) * .10; } },
  // een zet geven: eerst inzakken en terug, dan met het hele bovenlijf erachteraan
  duwen: { r: LOS, l: LOS, ra(R, T) { const t = Math.min(1, Math.max(0, (T - .42) / .28)), u = Math.min(1, T / .4), uit = Math.min(1, Math.max(0, (T - .85) / .5)); R.x += (-.07 * u * (1 - t) + .17 * t) * (1 - uit); R.hup -= .02 * t * (1 - uit); } },
  knopstand: { r: LOS, l: LOS, romp: { x: .02, z: -.02, kop: [.03, -.10, -.03] } },
  // dansen en spelen
  disco: { ruim: 1.1, r: { b: [.7, .45, .35], o: [.5, .85, .15], h: [.5, .86, .1], p: [0, 0, 1], v: 'wijs' }, l: HEUP, a(A, T, k) { if (k !== 'r') return; const w = .5 + .5 * Math.tanh(sin(T * 4.4) * 1.7), m = (x, y) => x.map((v, i) => v + (y[i] - v) * w); A.b = m(A.b, [.05, -.8, .6]); A.o = m(A.o, [-.62, -.18, .72]); A.h = m(A.h, [-.66, -.30, .68]); A.p = m([-.2, -.1, 1], [-.35, -.80, -.45]); }, ra(R, T) { const w = sin(T * 4.4); R.z += w * .09; R.schuif += w * .08; R.y += w * .16; R.hup += abs(sin(T * 4.4)) * .03; R.kop[2] -= w * .12; } },
  robot: { r: { b: [.42, -.88, .2], o: [.1, .05, .99], h: [.05, .05, 1], p: [-1, 0, 0], v: 'dicht' }, l: { b: [.42, -.88, .2], o: [.1, .05, .99], h: [.05, .05, 1], p: [-1, 0, 0], v: 'dicht' }, a(A, T, k) { const n = Math.floor(T * 2.6), u = ((n + (k === 'r' ? 0 : 2)) % 4); A.o = [[.1, .05, .99], [.15, .96, .25], [.3, .05, .95], [.12, -.9, .42]][u].slice(); A.h = A.o.slice(); }, ra(R, T) { const n = Math.floor(T * 2.6) % 4; R.y += [.16, 0, -.16, 0][n]; R.kop[1] += [-.3, .12, .3, -.12][n]; R.kop[2] += [.08, -.08, .08, -.08][n]; R.hup += Math.exp(-((T * 2.6) % 1) * 7) * .02; } },
  gitaar: { r: { t: [.10, .14, .44], e: [1, -.2, -.2], h: [-.75, -.3, .45], p: [0, -.2, -1], v: 'greep' }, l: { t: [.58, .50, .40], e: [.6, -.9, 0], h: [.1, .75, .4], p: [-.6, .5, -.4], v: 'greep' }, romp: { x: -.05, z: -.05, kop: [.04, .12, .1] }, a(A, T, k) { if (k === 'r') { const w = sin(T * 15); A.o[1] += w * .16; A.h[1] += w * .4; } else A.o[0] += sin(T * 2.7) * .1; }, ra(R, T) { R.kop[0] += Math.pow(abs(sin(T * 7.5)), 2) * .13; R.x += sin(T * 3.7) * .04; R.hup += abs(sin(T * 7.5)) * .018; } },
  drum: { r: { t: [.27, .30, .52], e: [.9, -.6, 0], h: [-.15, .2, .95], p: [-.3, -.9, 0], v: 'vuist' }, l: { t: [.27, .30, .52], e: [.9, -.6, 0], h: [-.15, .2, .95], p: [-.3, -.9, 0], v: 'vuist' }, romp: { x: .04 }, a(A, T, k) { const w = Math.max(0, sin(T * 12 + (k === 'r' ? 0 : Math.PI))), z = sin(T * 3) * .22; A.o[1] += w * .7; A.h[1] += w * .7; A.o[0] += z; }, ra(R, T) { R.kop[0] += abs(sin(T * 6)) * .1; R.y += sin(T * 3) * .1; R.hup += abs(sin(T * 6)) * .015; } },
  boks: { r: { t: [.24, .50, .44], e: [.7, -.9, 0], h: [-.1, .75, .55], p: [-.9, 0, -.3], v: 'vuist' }, l: { t: [.24, .50, .44], e: [.7, -.9, 0], h: [-.1, .75, .55], p: [-.9, 0, -.3], v: 'vuist' }, romp: { x: .08, op: .03 }, a(A, T, k) { const j = Math.max(0, sin(T * 7 + (k === 'r' ? 0 : 2.4))) ** 5; A.b = [A.b[0], A.b[1] * (1 - j) - .25 * j, A.b[2] + j * 1.3]; A.o = [A.o[0] + j * .5, A.o[1] * (1 - j), A.o[2] + j * 1.4]; A.h = [0, .75 - j * .7, .55 + j * .6]; }, ra(R, T) { R.schuif += sin(T * 5.5) * .05; R.y += sin(T * 7) * .13; R.hup += abs(sin(T * 5.5)) * .03; } },
  golf: { ruim: 1.15, r: { b: [.86, -.30, .14], o: [.80, .06, .58], h: [.84, .06, .52], p: [0, -1, .1], v: 'plat' }, l: { b: [.86, -.30, .14], o: [.80, .06, .58], h: [.84, .06, .52], p: [0, -1, .1], v: 'plat' }, a(A, T, k) { const f = T * 5 - (k === 'r' ? 1.6 : 0); A.b[1] += sin(f - (k === 'r' ? 0 : 1.2)) * .3; A.o[1] += sin(f - .7) * .55; A.h[1] += sin(f - (k === 'r' ? 1.4 : 0)) * .7; }, ra(R, T) { R.z += sin(T * 5 - .8) * .07; R.hup += sin(T * 5 - 1) * .02; R.kop[2] -= sin(T * 5 - 1) * .1; } },
  // met de elleboog porren, en een heupstoot: de heup gaat naar de ander, het hoofd er juist vandaan
  elleboog: { r: { b: [.70, -.66, .12], o: [-.70, .30, .60], h: [-.8, .3, .5], p: [0, -1, 0], v: 'vuist' }, l: LOS, romp: { z: .05, schuif: .05, y: .1 }, a(A, T, k) { if (k === 'r') { const w = Math.max(0, sin(T * 9)); A.b[0] += w * .35; A.b[1] += w * .25; } } },
  heupstoot: { r: { b: [.5, -.8, .25], o: [.1, .55, .8], h: [0, .8, .6], p: [-1, 0, 0], v: 'vuist' }, l: { b: [.5, -.8, .25], o: [.1, .55, .8], h: [0, .8, .6], p: [-1, 0, 0], v: 'vuist' }, ra(R, T) { const u = Math.max(0, Math.sin(Math.min(1, T / .62) * Math.PI)); R.schuif += (T < .2 ? -.07 : .33) * u; R.z -= .18 * u; R.kop[2] += .12 * u; } },
  dans: { r: { b: [.3, -.86, .4], o: [.1, .6, .78], h: [0, .8, .6], p: [-1, 0, 0], v: 'vuist' }, l: { b: [.3, -.86, .4], o: [.1, .6, .78], h: [0, .8, .6], p: [-1, 0, 0], v: 'vuist' }, a(A, T, k) { const w = sin(T * 6.5 + (k === 'r' ? 0 : Math.PI)); A.o[1] += w * .42; A.b[2] += w * .22; }, ra(R, T) { R.schuif += sin(T * 6.5) * .07; R.z += sin(T * 6.5 + .6) * .07; R.y += sin(T * 6.5) * .14; R.hup += abs(sin(T * 6.5)) * .035; R.kop[2] -= sin(T * 6.5) * .12; } }
});

const min = (a, b) => a.map((x, i) => x - b[i]), plus = (a, b, f = 1) => a.map((x, i) => x + b[i] * f), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = a => Math.hypot(...a), nor = a => a.map(x => x / (len(a) || 1));
// Rekent een polsdoel (t) om naar armrichtingen, voor een lijf met deze schouder, elleboog en pols.
export function polsdoel({ S0, E0, W0 }) {
  const L1 = len(min(E0, S0)), L2 = len(min(W0, E0));
  return A => { let d = min(A.t, S0), D = Math.min(len(d), L1 + L2 - .012); d = nor(d); const c = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), e = nor(plus(A.e, d, -dot(A.e, d))), E = plus(d.map(x => x * L1 * c), e, L1 * Math.sqrt(Math.max(0, 1 - c * c))); return { ...A, b: nor(E), o: nor(plus(d.map(x => x * D), E, -1)) }; };
}
// Alle houdingen voor een lijf. eigen = houdingen die bij dit lijf net anders moeten.
export function houdingen(F) {
  const naar = polsdoel(F), POSES = maak(), eigen = F.eigen || {};
  for (const [naam, P] of Object.entries(POSES)) for (const k of 'rl') { const A = P[k], eg = eigen[naam]; if (eg && !A.t && k === 'r') { P.r = { ...A, ...eg }; continue; } if (!A.t) continue; P[k] = naar(Array.isArray(eg) ? { ...A, t: eg } : A); }
  return POSES;
}
// Grenzen van het menselijk lichaam, voor de arm rechts in beeld (gespiegeld voor de andere). Alles in de borst gerekend:
// de bovenarm draait niet verder dan de schouder toelaat, de onderarm draait hooguit een kwartslag elke kant op,
// en de pols buigt en kantelt maar beperkt. Past b, o, h en p aan.
const NEER = new T.Vector3(0, -1, 0), VOOR = new T.Vector3(0, 0, 1), GR = Math.PI / 180, klem = (x, a, b) => Math.min(b, Math.max(a, x)), q_ = new T.Quaternion(), f0 = new T.Vector3(), fo = new T.Vector3(), N = new T.Vector3(), F = new T.Vector3(), po = new T.Vector3(), th = new T.Vector3();
export function menselijk(b, o, h, p, s, hand) {
  for (const v of [b, o, h, p]) v.x *= s; let buig = Math.acos(klem(b.dot(o), -1, 1)) / GR; const max = 142; // elleboog
  if (buig > max && !hand) { o.applyAxisAngle(N.crossVectors(b, o).normalize(), -(buig - max) * GR); buig = max; }
  if (!hand) { // bovenarm: niet verder naar achteren of voor de borst langs dan een schouder toelaat
    const bz = b.z, bx = b.x, op = klem((b.y + .2) / .9, 0, 1); b.z = Math.max(b.z, -.42 + op * .37); b.x = Math.max(b.x, -.30 - .12 * klem(b.z, 0, 1)); if (b.y > .30) b.y = .30 + (b.y - .30) * .75; if (b.z !== bz || b.x !== bx) b.normalize(); else b.normalize();
  }
  if (buig > 12) {
    f0.copy(VOOR).applyQuaternion(q_.setFromUnitVectors(NEER, b)); fo.copy(o).addScaledVector(b, -o.dot(b)).normalize(); const psi = Math.atan2(N.crossVectors(f0, fo).dot(b), f0.dot(fo)) / GR, m = klem(psi, -88, 78) - psi; if (m && !hand) { const w = Math.min(1, (buig - 12) / 20); q_.setFromAxisAngle(b, m * GR * w); for (const v of [o, h, p]) v.applyQuaternion(q_); }
    N.crossVectors(b, o).normalize(); F.copy(b).negate().addScaledVector(o, b.dot(o)).normalize(); po.copy(p).addScaledVector(o, -p.dot(o)); const rol = Math.atan2(po.dot(F), po.dot(N)) / GR, r = 80 + klem((62 - buig) / 50, 0, 1) * 100, d = klem(rol, -r, r) - rol; if (d) { q_.setFromAxisAngle(o, -d * GR); if (N.copy(po).applyQuaternion(q_).dot(F) * Math.sign(rol) > 0 || Math.abs(d) < 90) for (const v of [h, p]) v.applyQuaternion(q_); }
  }
  po.copy(p).addScaledVector(o, -p.dot(o)).normalize(); th.crossVectors(po, o); const al = Math.atan2(h.dot(po), h.dot(o)) / GR, be = Math.asin(klem(h.dot(th), -1, 1)) / GR, a2 = klem(al, -58, 62) * GR, b2 = klem(be, -28, 17) * GR; h.set(0, 0, 0).addScaledVector(o, Math.cos(a2) * Math.cos(b2)).addScaledVector(po, Math.sin(a2) * Math.cos(b2)).addScaledVector(th, Math.sin(b2)).normalize(); p.copy(po).addScaledVector(h, -po.dot(h)).normalize();
  for (const v of [b, o, h, p]) v.x *= s;
}
export { LOS };
