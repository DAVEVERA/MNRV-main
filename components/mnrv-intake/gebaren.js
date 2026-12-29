// Lichaamstaal van Buis. Alles is geschreven voor de arm rechts in beeld (r). x is naar buiten, y omhoog, z naar voren.
// Een arm: b/o = richting bovenarm en onderarm, of t = plek van de pols en e = kant waar de elleboog heen wijst.
// h = richting van de hand, p = kant waar de palm heen wijst, v = handvorm.
// romp: x = voorover, z = opzij richting r, y = draai, kop = [knik, draai, kantel], schuif = gewicht opzij, op = schouders omhoog.
// a(A, T, arm) beweegt de arm, ra(R, T) beweegt de romp, f(vinger, T) beweegt vingers. ruim = halve breedte die in beeld moet passen.
export const VORM = {
  los: { k: [.35, .3, .4, .48, .56], w: .22 }, open: { k: [0, .1, .16, .22, .3], w: .7 }, plat: { k: [-.05, 0, .03, .05, .08], w: .85 }, dicht: { k: [.12, .02, .03, .05, .08], w: .2 },
  vuist: { k: [1.25, 1.5, 1.55, 1.55, 1.5], w: 0 }, duim: { k: [-.3, 1.5, 1.55, 1.55, 1.5], w: 0 }, wijs: { k: [1.1, .03, 1.4, 1.5, 1.5], w: .1 }, kin: { k: [.25, .4, 1.15, 1.3, 1.4], w: .05 }, greep: { k: [.3, .55, .62, .68, .75], w: .08 },
  geld: { k: [.75, .85, .8, 1.15, 1.25], w: .1 }, bel: { k: [-.35, 1.5, 1.55, 1.5, .02], w: .9 }, typ: { k: [.25, .5, .5, .5, .55], w: .35 }
};
export const S0 = [.378, .651, -.081], E0 = [.705, .105, -.057], W0 = [.958, -.294, .148];
const RUST = { b: [.17, -.98, .02], o: [.05, -.955, .29], h: [.02, -.95, .3], p: [-.88, -.09, -.47], v: 'los' };
const LOS = { ...RUST, b: [.24, -.95, .08], o: [.12, -.9, .38], h: [.08, -.92, .36] };
const OPEN = { b: [.2, -.93, .3], o: [.16, .3, .94], h: [.42, .3, .85], p: [-.4, .85, -.1], v: 'open' };
const sin = Math.sin, abs = Math.abs;

export const POSES = {
  rust: { r: RUST, l: RUST },
  gewicht: { r: LOS, l: RUST, romp: { z: .05, schuif: .06, kop: [0, .05, -.06] } },
  open: { r: OPEN, l: { ...OPEN, o: [.1, .22, .96] }, romp: { x: .03, kop: [0, 0, .04] } },
  uitleg: { r: { ...OPEN, o: [.08, .48, .87], h: [.22, .6, .77], p: [-.65, .55, .3] }, l: LOS, romp: { z: .03, kop: [.02, 0, .07] }, a(A, T, k) { if (k === 'r') { A.o[0] += sin(T * 2.6) * .16; A.o[1] += sin(T * 5.2) * .07; A.h[0] += sin(T * 2.6 - .5) * .25; } } },
  // Grote, blije zwaai: hele arm hoog in de lucht, heel het lijf doet mee.
  zwaai: { ruim: 1.12, r: { b: [.62, .52, .42], o: [.12, .98, .12], h: [.06, 1, .06], p: [0, 0, 1], v: 'plat' }, l: { ...LOS, b: [.34, -.92, .12], o: [.3, -.82, .45] }, romp: { x: -.05, z: -.05, op: .05, kop: [-.06, 0, .08] },
    a(A, T, k) { const w = sin(T * 9.2), g = Math.min(1, T * 2.2); if (k === 'r') { A.b[0] += w * .24 * g; A.b[1] += abs(w) * .12; A.o[0] += w * .78 * g; A.h[0] += sin(T * 9.2 - .55) * 1.05 * g; } else { A.b[0] += sin(T * 4.6) * .1; A.o[0] += sin(T * 4.6) * .14; } },
    ra(R, T) { const g = Math.min(1, T * 2.2); R.z += sin(T * 9.2 - .5) * .045 * g; R.schuif += sin(T * 4.6) * .05 * g; R.hup += abs(sin(T * 4.6)) * .035 * g; R.kop[2] += sin(T * 4.6 + .4) * .1 * g; R.kop[0] -= abs(sin(T * 4.6)) * .05; } },
  denk: { r: { b: [-.02, -.72, .69], o: [-.42, .88, .22], h: [-.35, .9, .2], p: [-.5, 0, -.85], v: 'kin' }, l: { b: [.1, -.97, .22], o: [-.84, .2, .5], h: [-.95, .2, .22], p: [0, -.2, -1], v: 'greep' }, romp: { x: .05, z: .03, kop: [-.05, .12, -.1] }, f: (i, T) => i === 1 ? Math.max(0, sin(T * 3.1)) * .35 : 0 },
  duim: { r: { b: [.16, -.86, .48], o: [-.02, .52, .85], h: [-.1, .12, .99], p: [-1, 0, -.1], v: 'duim' }, l: LOS, romp: { x: .04, kop: [.04, 0, .06] }, a(A, T, k) { if (k === 'r') A.o[2] += Math.exp(-T * 4) * sin(T * 16) * .3; } },
  duimen: { r: { b: [.2, -.84, .5], o: [.02, .5, .86], h: [-.1, .14, .99], p: [-1, 0, -.1], v: 'duim' }, l: { b: [.2, -.84, .5], o: [.02, .5, .86], h: [-.1, .14, .99], p: [-1, 0, -.1], v: 'duim' }, romp: { x: -.03, op: .03 }, a(A, T) { A.o[1] += sin(T * 7) * .08; }, ra(R, T) { R.hup += abs(sin(T * 3.5)) * .02; } },
  schouders: { r: { b: [.2, -.94, .28], o: [.24, .46, .85], h: [.5, .3, .81], p: [-.25, .9, 0], v: 'open' }, l: { b: [.2, -.94, .28], o: [.24, .46, .85], h: [.5, .3, .81], p: [-.25, .9, 0], v: 'open' }, romp: { op: .065, x: -.02, kop: [.03, 0, .17] } },
  stop: { r: { b: [.2, -.82, .53], o: [.05, .72, .69], h: [0, .98, .15], p: [0, -.1, 1], v: 'dicht' }, l: LOS, romp: { x: -.07, z: -.03, kop: [-.04, 0, -.05] } },
  nee: { r: { b: [.18, -.84, .5], o: [.02, .86, .5], h: [0, 1, .08], p: [-.2, 0, 1], v: 'wijs' }, l: { t: [.50, -.13, .05], e: [1, -.1, -.45], h: [-.38, -.6, .55], p: [-.8, -.1, -.3], v: 'greep' }, romp: { x: -.03, z: .03 }, a(A, T, k) { if (k === 'r') { A.o[0] += sin(T * 11) * .2; A.h[0] += sin(T * 11 - .4) * .5; } } },
  wijs: { r: { b: [.2, -.86, .47], o: [.02, .32, .95], h: [.52, .22, .82], p: [-.4, -.75, .5], v: 'wijs' }, l: LOS, romp: { z: .05, x: .03, kop: [0, .1, .05] }, a(A, T, k) { if (k === 'r') { const s = Math.max(0, sin(T * 5)) * Math.exp(-T * .5) * .2; A.o[0] += s; A.h[0] += s; } } },
  luister: { r: { b: [.12, -.95, .28], o: [-.36, .13, .92], h: [-.8, -.12, .58], p: [-.45, -.25, -.85], v: 'greep' }, l: { b: [.12, -.95, .3], o: [-.5, .0, .72], h: [-.86, -.02, .3], p: [-.25, -.1, -.95], v: 'greep' }, romp: { x: .07, kop: [.02, .04, .1] } },
  oor: { r: { t: [.60, 1.18, .16], e: [1, -.35, -.1], h: [-.25, .95, .1], p: [-.3, 0, 1], v: 'dicht' }, l: LOS, romp: { x: .1, z: .09, kop: [.02, -.2, .16] } },
  juich: { ruim: 1.02, r: { b: [.55, .42, .42], o: [.1, .98, .12], h: [.05, .99, .1], p: [-.3, 0, 1], v: 'vuist' }, l: { b: [.55, .42, .42], o: [.1, .98, .12], h: [.05, .99, .1], p: [-.3, 0, 1], v: 'vuist' }, romp: { op: .05, x: -.07, kop: [-.08, 0, 0] }, a(A, T) { const w = abs(sin(T * 6.4)); A.b[1] += w * .22 - .1; A.o[0] += (1 - w) * .3; }, ra(R, T) { R.hup += abs(sin(T * 6.4)) * .06; R.kop[2] += sin(T * 6.4) * .07; } },
  klap: { r: { t: [.075, .40, .56], e: [.8, -.7, 0], h: [-.12, .62, .78], p: [-1, 0, 0], v: 'dicht' }, l: { t: [.075, .37, .56], e: [.8, -.7, 0], h: [-.12, .6, .78], p: [-1, 0, 0], v: 'dicht' }, romp: { x: .02, kop: [-.02, 0, .06] }, a(A, T) { const w = Math.pow(abs(sin(T * 7.5)), .7); A.o[0] += w * .34; A.h[0] += w * .12; }, ra(R, T) { R.hup += abs(sin(T * 3.75)) * .02; R.kop[2] += sin(T * 3.75) * .06; } },
  hart: { r: { t: [.24, .47, .33], e: [.8, -.75, .1], h: [-.93, .3, .06], p: [-.05, 0, -1], v: 'dicht' }, l: LOS, romp: { x: .06, z: .02, kop: [.06, 0, .12] }, a(A, T, k) { if (k === 'r') A.o[2] += Math.max(0, sin(T * 6)) * .05; } },
  heupen: { r: { t: [.50, -.13, .05], e: [1, -.1, -.45], h: [-.38, -.6, .55], p: [-.8, -.1, -.3], v: 'greep' }, l: { t: [.50, -.13, .05], e: [1, -.1, -.45], h: [-.38, -.6, .55], p: [-.8, -.1, -.3], v: 'greep' }, romp: { x: -.06, z: .03, op: .01, kop: [-.04, 0, .05] } },
  verbaasd: { r: { t: [.585, 1.04, .20], e: [.9, -.6, .2], h: [-.02, 1, .08], p: [-1, 0, .1], v: 'open' }, l: { t: [.585, 1.04, .20], e: [.9, -.6, .2], h: [-.02, 1, .08], p: [-1, 0, .1], v: 'open' }, romp: { x: -.1, op: .05, kop: [-.05, 0, 0] }, ra(R, T) { R.kop[1] += Math.exp(-T * 2) * sin(T * 22) * .08; } },
  antenne: { r: { t: [.50, 1.66, .12], e: [1, .25, .1], h: [-.62, .78, .02], p: [-.7, -.6, .2], v: 'geld' }, l: LOS, romp: { z: -.04, op: .04, kop: [.05, 0, .13] }, a(A, T, k) { if (k === 'r') { A.h[0] += sin(T * 4) * .14; A.o[1] += sin(T * 2) * .04; } }, f: (i, T) => i < 3 ? sin(T * 4 + i) * .16 : 0 },
  geld: { r: { t: [.46, .45, .46], e: [.7, -.8, -.1], h: [.02, .82, .56], p: [-.3, .35, -.88], v: 'geld' }, l: LOS, romp: { x: .06, z: .04, kop: [.03, .05, .1] }, f: (i, T) => i === 0 ? sin(T * 8) * .16 : i < 3 ? sin(T * 8 + 1.6) * .14 : 0 },
  horloge: { r: { t: [.17, .56, .50], e: [1, -.2, .2], h: [-.78, -.55, .08], p: [-.35, -.75, -.4], v: 'wijs' }, l: { t: [.16, .33, .44], e: [.9, -.6, .1], h: [-.97, .06, .2], p: [0, -.9, -.4], v: 'dicht' }, romp: { x: .07, kop: [.14, -.05, .05] }, a(A, T, k) { if (k === 'r') { const s = abs(sin(T * 5.5)); A.o[1] += s * .13; A.h[1] += s * .2; } } },
  typ: { r: { t: [.25, .22, .50], e: [.8, -.6, -.2], h: [-.2, -.1, .95], p: [0, -1, -.1], v: 'typ' }, l: { t: [.25, .22, .50], e: [.8, -.6, -.2], h: [-.2, -.1, .95], p: [0, -1, -.1], v: 'typ' }, romp: { x: .08, kop: [.12, 0, .03] }, a(A, T, k) { A.o[1] += sin(T * 13 + (k === 'r' ? 0 : 2)) * .03; }, f: (i, T, k) => Math.max(0, sin(T * 15 + i * 1.9 + (k === 'r' ? 0 : 2.4))) * .5 },
  bel: { r: { t: [.60, 1.06, .20], e: [.9, -.6, .1], h: [-.12, .98, .06], p: [-1, 0, .15], v: 'bel' }, l: LOS, romp: { z: .06, kop: [0, .08, .16] }, a(A, T, k) { if (k === 'r') A.h[0] += sin(T * 14) * .06; } },
  buig: { r: { t: [-.02, .22, .38], e: [.9, -.6, .2], h: [-.95, .02, .1], p: [0, 0, -1], v: 'dicht' }, l: { ...LOS, b: [.42, -.88, -.18], o: [.4, -.86, -.1] }, romp: { x: .42, kop: [.18, 0, 0] } },
  strek: { ruim: 1.0, r: { b: [.5, .62, .2], o: [-.2, .98, 0], h: [-.3, .95, 0], p: [0, .3, 1], v: 'vuist' }, l: { b: [.5, .62, .2], o: [-.2, .98, 0], h: [-.3, .95, 0], p: [0, .3, 1], v: 'vuist' }, romp: { x: -.12, op: .06, kop: [-.14, 0, .1] }, ra(R, T) { R.z += sin(T * 1.5) * .07; } },
  balans: { ruim: 1.15, r: { b: [.9, -.32, .16], o: [.92, .12, .3], h: [.9, .25, .3], p: [-.1, -1, .1], v: 'plat' }, l: { b: [.9, -.32, .16], o: [.92, .12, .3], h: [.9, .25, .3], p: [-.1, -1, .1], v: 'plat' }, romp: { op: .03 }, a(A, T, k) { const w = sin(T * 5 + (k === 'r' ? 0 : 2.6)) * .16; A.b[1] += w; A.o[1] += w * 1.4; } },
  dans: { r: { b: [.3, -.86, .4], o: [.1, .6, .78], h: [0, .8, .6], p: [-1, 0, 0], v: 'vuist' }, l: { b: [.3, -.86, .4], o: [.1, .6, .78], h: [0, .8, .6], p: [-1, 0, 0], v: 'vuist' }, a(A, T, k) { const w = sin(T * 6.5 + (k === 'r' ? 0 : Math.PI)); A.o[1] += w * .42; A.b[2] += w * .22; }, ra(R, T) { R.schuif += sin(T * 6.5) * .07; R.z += sin(T * 6.5 + .6) * .07; R.y += sin(T * 6.5) * .14; R.hup += abs(sin(T * 6.5)) * .035; R.kop[2] -= sin(T * 6.5) * .12; } }
};

// Reken polsdoelen om naar armrichtingen.
const L1 = .637, L2 = .565, min = (a, b) => a.map((x, i) => x - b[i]), plus = (a, b, f = 1) => a.map((x, i) => x + b[i] * f), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), len = a => Math.hypot(...a), nor = a => a.map(x => x / (len(a) || 1));
for (const P of Object.values(POSES)) for (const k of 'rl') { const A = P[k]; if (!A.t) continue; let d = min(A.t, S0), D = Math.min(len(d), L1 + L2 - .012); d = nor(d); const c = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), e = nor(plus(A.e, d, -dot(A.e, d))), E = plus(d.map(x => x * L1 * c), e, L1 * Math.sqrt(Math.max(0, 1 - c * c))); P[k] = { ...A, b: nor(E), o: nor(plus(d.map(x => x * D), E, -1)) }; }
