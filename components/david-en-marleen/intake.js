// Vragen, praten, bubbels en kantelen. Het 3D deel staat in buis.js, de lichaamstaal in gebaren.js.
import { Buis } from './buis.js';
import { FIGUUR } from './figuren.js';
import { Duo } from './duo.js';
import { Toneel } from './toneel.js';
import { ZIN, ik, kies, TERUGVRAAG } from './gesprek.js';
import { denk, WETEN, zetBank, tekstVan, oor, oren, kanHoren } from './interview.js';

// ---- Hier pas je de intake aan ----
// gebaar = tijdens het praten, dan = daarna, oog = blik. Alle namen staan in gebaren.js (POSES) en buis.js (drawFace).
// Wat hij zegt staat in gesprek.js, de opnames in stem_m.js (hij) en stem_v.js (zij).
const STEPS = [
  { id: 'naam', label: 'Naam', gebaar: 'zwaai', tijd: 4.6, dan: 'luister', oog: 'blij', type: 'text', ph: 'Je naam', auto: 'name', need: 'Ik heb nog geen naam.' },
  { id: 'bedrijf', label: 'Bedrijf', gebaar: 'hart', dan: 'oor', oog: 'hart', type: 'text', ph: 'Bedrijfsnaam, of laat leeg', auto: 'organization' },
  { id: 'wat', label: 'Project', gebaar: 'uitleg', dan: 'wijs', type: 'multi', opts: ['Website', 'Webshop', 'AI agent', 'Voice agent', 'Automatisering', 'Portaal of planner', 'Iets anders'], need: 'Kies er minstens één.' },
  { id: 'doel', label: 'Doel', gebaar: 'open', dan: 'denk', type: 'area', ph: 'Vertel maar', need: 'Eén zin is al genoeg.' },
  { id: 'budget', label: 'Budget', gebaar: 'geld', dan: 'schouders', oog: 'euro', type: 'one', opts: ['Tot € 2.500', '€ 2.500 tot € 7.500', '€ 7.500 tot € 20.000', 'Meer dan € 20.000', 'Weet ik nog niet'], need: 'Kies wat het dichtst in de buurt komt.' },
  { id: 'wanneer', label: 'Planning', gebaar: 'denk', dan: 'heupen', type: 'one', opts: ['Zo snel mogelijk', 'Binnen drie maanden', 'Binnen een half jaar', 'Geen haast'], need: 'Kies een moment.' },
  { id: 'mail', label: 'Mailadres', gebaar: 'typ', dan: 'luister', type: 'email', ph: 'jij@bedrijf.nl', auto: 'email', need: 'Dit mailadres klopt niet helemaal.' },
  { id: 'check', gebaar: 'denk', dan: 'heupen', type: 'check' }
];
// Reactie op een antwoord: [gebaar, blik], om de beurt.
const REACTIE = [['klap', 'blij'], ['open', 'blij'], ['dans', 'blij'], ['hart', 'knipoog'], ['juich', 'blij']];
// Wat hij uit zichzelf doet als het even stil is.
const PAUZE = [['gewicht', 3.5], ['heupen', 4], ['knop', 6.3, 'streep'], ['denk', 3.5], ['strek', 2.6, 'streep'], ['oor', 2.6], ['dans', 2.4, 'blij'], ['zwaai', 2.2, 'blij'], ['disco', 2.8, 'blij'], ['robot', 3, 'blok'], ['gitaar', 3, 'blij'], ['drum', 2.6, 'blij'], ['golf', 2.4, 'blij'], ['spier', 2.4, 'knipoog']];
async function verstuur(antwoorden) {
  const hp = document.getElementById('hp-website');
  try {
    const res = await fetch('/api/buis-intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...antwoorden, wie: ik.naam, website: hp ? hp.value : '' })
    });
    let data = null;
    try { data = await res.json(); } catch {}
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || 'Versturen lukt nu niet. Mail gerust direct naar info@mnrv.nl.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Versturen lukt nu niet. Mail gerust direct naar info@mnrv.nl.' };
  }
}
// -----------------------------------

// Het vrije gesprek (interview.js). De vaste vragen hierboven zijn alleen de reserve, voor als er geen verbinding met de AI is.
const VRIJ = { id: 'vrij', label: 'Jouw antwoord', type: 'area', ph: 'Vertel maar', need: 'Zeg of typ iets, dan gaan we verder.' };
let vrij = false, rond = false, log = [], zin = null, gezegd_ = [];
const nu = () => !vrij ? STEPS[step] : rond ? STEPS[STEPS.length - 1] : VRIJ;
const $ = i => document.getElementById(i), wacht = ms => new Promise(r => setTimeout(r, ms));
let step = 0, a = {}, klaar = false, tik = 0, typer = 0, luisterTot = 0, vorige = 0, bezig = false, stil = Date.now(), pauze = 0;
// Wie op zijn apparaat minder beweging wil, krijgt vanzelf een rustiger Buis.
let zacht = matchMedia('(prefers-reduced-motion:reduce)').matches;
try { const k = localStorage.getItem('buis-effecten'); if (k) zacht = k === 'uit'; } catch {}
let buis = new Proxy({}, { get: () => () => [0, 0] }); // tot er gekozen is
let toneel = null; const doek = () => { if (!toneel) { const l = document.createElement('div'); l.className = 'laag'; $('stage').prepend(l); toneel = window.toneel = new Toneel(l); } return new Buis(toneel.el, zacht, toneel); }; // samen op één toneel

// ---- Stem: ingesproken zinnen, met korte piepjes als reserve. Gaat aan zodra iemand met Buis praat. ----
let STEM = {}, ctx = null, on = false, clip = null; const buf = {};
const geluid = () => { if (on) return; on = true; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch {} }; // gaat aan zodra iemand met Buis praat
function stilNu() { const c = clip; clip = null; if (c) { c.klaar = null; try { c.bron.stop(); } catch {} clearTimeout(c.t); buis.talk(false); } }
// Speelt een zin af en laat Buis op het volume meebewegen. Geeft false als er geen stem is.
function spreek(namen, klaar, fallbackTekst) {
  stilNu(); const rij = [].concat(namen || []).filter(n => STEM[n]); if (!on || !ctx) return 0; if (!rij.length) { if (fallbackTekst) spreekTts(fallbackTekst, klaar); return 0; } const c = clip = { klaar }; ctx.resume?.(); buis.talk(true);
  const zin = i => {
    const naam = rij[i], [b64, duur] = STEM[naam]; let weg = false; const af = () => { if (weg || clip !== c) return; weg = true; clearTimeout(c.t); if (i + 1 < rij.length) { c.t = setTimeout(() => zin(i + 1), 140); return; } clip = null; buis.talk(false); c.klaar?.(); };
    c.t = setTimeout(af, duur * 1000 + 1500); // vangnet
    (buf[naam] ||= ctx.decodeAudioData(Uint8Array.from(atob(b64), x => x.charCodeAt(0)).buffer)).then(b => {
      if (clip !== c || weg) return; const n = c.bron = ctx.createBufferSource(), m = ctx.createAnalyser(), d = new Uint8Array(m.fftSize = 512); n.buffer = b; n.connect(m).connect(ctx.destination); n.onended = af; n.start(); let hoog = 0;
      const kijk = () => { if (clip !== c || weg) return; m.getByteTimeDomainData(d); let v = 0; for (const x of d) v = Math.max(v, Math.abs(x - 128)); if (v > 26 && v > hoog * 1.25) buis.syllable(); hoog = Math.max(v, hoog * .8); requestAnimationFrame(kijk); }; kijk();
    }).catch(() => { delete buf[naam]; af(); });
  };
  zin(0); return rij.reduce((t, n) => t + STEM[n][1] + .14, 0);
}

function spreekTts(text, klaar) {
  const voice = ik.naam === 'Marleen' ? 'zij' : 'hij';
  const c = clip = { klaar, bron: { stop() {} } };
  fetch('/api/buis-tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voice })
  }).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(ab => ctx.decodeAudioData(ab)).then(b => {
    if (clip !== c) return;
    buis.talk(true);
    const n = c.bron = ctx.createBufferSource(), m = ctx.createAnalyser(), d = new Uint8Array(m.fftSize = 512);
    n.buffer = b; n.connect(m).connect(ctx.destination);
    n.onended = () => { if (clip !== c) return; clip = null; buis.talk(false); c.klaar?.(); };
    n.start();
    let hoog = 0;
    const kijk = () => { if (clip !== c) return; m.getByteTimeDomainData(d); let v = 0; for (const x of d) v = Math.max(v, Math.abs(x - 128)); if (v > 26 && v > hoog * 1.25) buis.syllable(); hoog = Math.max(v, hoog * .8); requestAnimationFrame(kijk); };
    kijk();
  }).catch(() => { if (clip === c) { clip = null; buis.talk(false); c.klaar?.(); } });
}

function piep(f, d = .055) {
  if (!on || !ctx) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter();
  o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .82, t + d);
  l.type = 'lowpass'; l.frequency.value = 1500; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(l).connect(g).connect(ctx.destination); o.start(t); o.stop(t + d);
}

// ---- Kantelen van de telefoon. Staat uit tot de bezoeker het kleine knopje aanzet. ----
(() => {
  const M = window.DeviceOrientationEvent, knop = $('kantel'); if (!M || !matchMedia('(pointer:coarse)').matches) return; let nul = null, aan = false, gezien = false, vorigeA = null, klok = 0; knop.hidden = false;
  const wie = () => duo ? Object.values(duo.p) : [buis];
  const hoek = e => {
    if (e.gamma == null) return; gezien = true;
    let x = e.gamma, z = e.beta; const d = screen.orientation?.angle ?? window.orientation ?? 0; if (d === 90) [x, z] = [e.beta, -e.gamma]; else if (d === 270 || d === -90) [x, z] = [-e.beta, e.gamma];
    if (!nul) nul = [x, z]; nul[0] += (x - nul[0]) * .002; nul[1] += (z - nul[1]) * .006; // went langzaam aan hoe je hem vasthoudt
    for (const b of wie()) b.kantel((x - nul[0]) / 32, (z - nul[1]) / 34);
  };
  const schud = e => { const g = e.accelerationIncludingGravity; if (!g || g.x == null) return; const n = [g.x, g.y, g.z]; if (vorigeA && Math.hypot(...n.map((v, i) => v - vorigeA[i])) > 17) for (const b of wie()) b.schrik(); vorigeA = n; };
  const zet = v => { aan = v; nul = vorigeA = null; clearTimeout(klok); knop.setAttribute('aria-pressed', v); knop.setAttribute('aria-label', v ? 'Kantelen uitzetten' : 'Kantelen aanzetten'); const f = v ? addEventListener : removeEventListener; f('deviceorientation', hoek); f('devicemotion', schud); if (!v) for (const b of wie()) b.kantelUit(); };
  const meld = t => { const m = $('kantelt'); m.textContent = t; m.hidden = !t; clearTimeout(meld.t); if (t) meld.t = setTimeout(() => m.hidden = true, 3200); };
  knop.onclick = async () => {
    if (aan) { zet(false); meld(''); return; } gezien = false; let mag = true; for (const E of [M, window.DeviceMotionEvent]) try { if (E?.requestPermission && await E.requestPermission() !== 'granted' && E === M) mag = false; } catch { if (E === M) mag = false; }
    if (!mag) { meld('Je telefoon geeft hier geen toestemming om te kantelen.'); return; } zet(true); meld('Kantel je telefoon maar.'); klok = setTimeout(() => { if (!gezien) { zet(false); meld('Kantelen werkt hier niet. Open de link in je browser.'); } }, 1500);
  };
})();
// Tik op Buis en hij reageert.
$('stage').addEventListener('click', () => { if (bezig) return; stil = Date.now(); const [g, m] = [['zwaai', 'blij'], ['verbaasd', 'groot'], ['dans', 'blij'], ['knop', 'blij']][tik++ % 4]; buis.mood(m, 1.4); buis.doe(g, 1.9, 'gewicht'); });

// ---- Bubbel ----
const smal = matchMedia('(max-width:940px),(max-aspect-ratio:11/10)'), bel = $('bel');
// Buis blijft altijd in beeld. Het podium houdt zijn volle hoogte, ook als het toetsenbord opent, en de bubbel schuift er dan boven.
const html = document.documentElement, vv = window.visualViewport, top_ = (() => { try { return window.top === window; } catch { return false; } })(); let H0 = innerHeight, B0 = innerWidth, typt = false;
const zicht = () => { if (top_ && vv && vv.height < H0 * .8) return vv.height; if (innerHeight < H0 * .8) return innerHeight; return H0 * .53; }; // anders: schatting, zodat het veld al boven het toetsenbord staat voordat het opent
function meet() {
  if (!typt || innerWidth !== B0) { H0 = innerHeight; B0 = innerWidth; }
  const s = smal.matches, y = s && typt ? Math.max(0, vv?.offsetTop || 0) : 0, h = bel.offsetHeight, w = bel.offsetWidth, l = bel.offsetLeft, st = $('stage').style; st.height = s ? H0 + 'px' : ''; st.bottom = s ? 'auto' : ''; st.top = y + 'px';
  const t = s ? (typt ? Math.max(96, zicht() - h - 10) : H0 - h - 12) : (innerHeight - h) / 2;
  html.style.setProperty('--ty', t + y + 'px'); html.style.setProperty('--bh', H0 - t - 12 + 'px'); buis.vrij({ left: l, right: l + w, top: t, width: w, height: h }, s, s && typt);
  if (s && (scrollX || scrollY)) scrollTo(0, 0);
}
new ResizeObserver(meet).observe(bel); addEventListener('resize', meet); smal.onchange = meet; vv?.addEventListener('resize', meet); vv?.addEventListener('scroll', meet); addEventListener('scroll', meet);
function typen(aan) {
  const e = $('field').querySelector('input,textarea'); if (aan && !e) return; stopHoren(); if (aan) { stilNu(); praat = false; html.classList.remove('gesprek'); } typt = !!aan; html.classList.toggle('typ', typt && smal.matches); knoppen(); meet();
  if (aan) { $('hoor').textContent = ''; e.focus({ preventScroll: true }); } else e?.blur();
}
const veer = 'cubic-bezier(.2,1.5,.4,1)';
function speel(el, van, naar, ms, e) { return el.animate([van, naar], { duration: zacht ? 260 : ms, easing: zacht ? 'ease-out' : e, fill: 'both' }).finished.catch(() => {}); }
let bleef = false;
async function weg(tekst) {
  bleef = praat || vrij; // in een gesprek blijft de bubbel gewoon staan
  const r = bel.getBoundingClientRect(), k = bel.classList.contains('links') ? 1 : -1; if (!bleef) piep(520, .05);
  if (!bleef) speel(bel, { opacity: 1, transform: 'none' }, zacht ? { opacity: 0 } : { opacity: 0, transform: `translate(${smal.matches ? -k * 60 : k * 40}px,${smal.matches ? 40 : -70}px) scale(.72) rotate(${k * 4}deg)` }, 380, 'cubic-bezier(.5,0,.8,.4)');
  if (tekst) { // het antwoord vliegt de televisie in
    const p = document.createElement('div'); p.className = 'antwoord'; p.textContent = tekst; document.body.append(p); const [x, y] = buis.schermPlek(), w = p.offsetWidth, x0 = r.left + r.width / 2 - w / 2, y0 = r.top + r.height / 2;
    buis.lookAt(p, .5); const m = [{ transform: `translate(${x0}px,${y0}px) scale(.8)`, opacity: 0 }, { transform: `translate(${x0}px,${y0 - 30}px) scale(1.06)`, opacity: 1, offset: .25 }, { transform: `translate(${(x0 + x - w / 2) / 2}px,${Math.min(y0, y) - 60}px) scale(.9)`, opacity: 1, offset: .62 }, { transform: `translate(${x - w / 2}px,${y - 20}px) scale(.12)`, opacity: .4 }];
    const vlucht = p.animate(zacht ? [m[1], { ...m[1], opacity: 0 }] : m, { duration: zacht ? 420 : 760, easing: 'ease-in-out', fill: 'both' }).finished.catch(() => {}).then(() => { p.remove(); buis.ontvang(tekst); if (!bleef) piep(700, .08); }); await (bleef ? wacht(320) : vlucht);
  } else await wacht(200);
}
function komt() {
  const k = bel.classList.contains('links') ? -1 : 1;
  return speel(bel, zacht ? { opacity: 0 } : { opacity: 0, transform: smal.matches ? `translate(${k * 110}px,60px) scale(.7) rotate(${k * 5}deg)` : `translate(${-k * 170}px,-60px) scale(.45) rotate(${-k * 6}deg)` }, { opacity: 1, transform: 'none' }, 620, veer);
}
function zeg(text, { audio, gebaar, dan = 'rust', oog, tijd = 0 } = {}) {
  clearInterval(typer); $('live').textContent = text; let teller = 2; const h = $('q'), nu = h.children[0], rest = h.children[1], samen = () => { if (!--teller && praat) setTimeout(luisterNu, 220); }, stem = spreek(audio, samen, text), duur = Math.max(2.2, tijd, stem ? stem + .3 : text.length * .036 + .5); // pas luisteren als hij uitgepraat is
  if (!stem) teller = 1;
  const spiegel = bel.classList.contains('links') ? false : true; // gebaren aan de vrije kant, wijzen naar de bubbel
  if (gebaar) buis.doe(gebaar, duur, dan, gebaar === 'wijs' ? !spiegel : spiegel); if (oog) buis.mood(oog, Math.min(duur, tijd || 1.9));
  clearTimeout(zeg.k); if (dan === 'wijs') zeg.k = setTimeout(() => buis.doe('wijs', 3, 'gewicht', !spiegel), duur * 1000);
  let i = 0; h.classList.add('typing'); nu.textContent = ''; rest.textContent = text; buis.talk(true);
  typer = setInterval(() => {
    const c = text[i++]; nu.textContent = text.slice(0, i); rest.textContent = text.slice(i);
    if (!stem && /[aeiouyé]/i.test(c)) { buis.syllable(); piep(170 + (c.charCodeAt(0) * 37 % 110)); }
    if (i >= text.length) { clearInterval(typer); h.classList.remove('typing'); if (!stem) buis.talk(false); samen(); }
  }, stem ? Math.min(60, stem * 900 / text.length) : 32);
}

// De zin die nu past, met het gebaar van deze stap.
function vraag() { if (vrij) return [zin.tekst, { audio: zin.audio, gebaar: zin.gebaar, dan: rond ? 'heupen' : 'luister', oog: zin.blik }]; const s = nu(), k = kies(s.id, a); return [ZIN[k](a), { ...s, audio: k }]; }

// ---- Praten met Buis ----
let kan = kanHoren(), praat = false, rec = null, uit_ = 0; oren.then(() => { if (!kan && kanHoren()) { kan = true; knoppen(); } });
function knoppen() {
  const s = nu(), veld = ['text', 'area', 'email'].includes(s.type), v = a[s.id], vol = Array.isArray(v) ? v.length : !!v?.trim?.(), n = $('next');
  $('mic').hidden = klaar || !kan; const lijst = s.type === 'multi' || s.type === 'one'; $('toets').hidden = klaar || !(veld ? smal.matches || html.classList.contains('gesprek') : lijst && html.classList.contains('gesprek') && !html.classList.contains('keuzes')); $('toets').setAttribute('aria-label', lijst ? 'Toon de keuzes' : 'Typ je antwoord'); $('toets').classList.toggle('groot', !kan); $('toets').dataset.tekst = 'Antwoord ' + ik.naam;
  n.hidden = !(klaar || s.type === 'check' || typt || (veld && (!smal.matches || vol || !s.need)) || (s.type === 'multi' && vol));
  const w = klaar ? 'Opnieuw' : s.type === 'check' ? 'Versturen' : ''; n.lastElementChild.textContent = w; n.classList.toggle('woord', !!w); n.setAttribute('aria-label', w || 'Verder'); $('back').hidden = klaar || (vrij ? !rond : step === 0); $('mict').textContent = rec ? 'Ik luister' : vrij && rond ? 'Praat' : praat ? 'Praat verder' : 'Praat met ' + ik.naam;
}
const klein = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[.,!?]+(\s|$)/g, '$1').trim(), groot = t => t.charAt(0).toUpperCase() + t.slice(1);
const GETAL = { een: 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10, twaalf: 12, vijftien: 15, twintig: 20, vijfentwintig: 25, dertig: 30, veertig: 40, vijftig: 50, honderd: 100 };
const KIES = {
  wat: [/web ?site|site\b|landing|pagina/, /shop|winkel/, /\ba\.?i\b|agent|chat ?bot|assistent/, /voice|stem|spraak|telefo|bel/, /automat|koppel|proces/, /portaal|planner|planning|dashboard|\bapp\b|systeem/, /iets anders|anders|overig/],
  wanneer: [/zo snel|snel|direct|meteen|gisteren|nu\b|asap|week|weken/, /drie maand|3 maand|kwartaal|twee maand|2 maand|een maand|1 maand|volgende maand/, /half jaar|zes maand|6 maand|vijf maand|vier maand|zomer/, /geen haast|maakt niet uit|rustig|ooit|jaar/]
};
// Zet gesproken tekst om naar een antwoord dat bij de vraag past. null = niet begrepen.
function begrijp(s, t) {
  const k = klein(t);
  if (s.id === 'budget') {
    if (/weet (ik )?(het )?(nog )?niet|geen idee|nog niet/.test(k)) return s.opts[4];
    let m = k.replace(/€|euro/g, ' ').replace(/(\d)[. ](\d{3})\b/g, '$1$2').match(/(\d+(?:,\d+)?)\s*(k\b|duizend|mille)?/), g = m ? parseFloat(m[1].replace(',', '.')) * (m[2] ? 1000 : 1) : 0;
    if (!g) { const w = Object.keys(GETAL).sort((x, y) => y.length - x.length).find(w => new RegExp(`\\b${w}\\s*(duizend|mille)`).test(k)); g = w ? GETAL[w] * 1000 : /duizend/.test(k) ? 1000 : /ton\b/.test(k) ? 1e5 : 0; }
    if (!g) return null; if (g < 100) g *= 1000; const meer = /meer dan|boven|minimaal|vanaf/.test(k) ? 1 : 0; return s.opts[g + meer <= 2500 ? 0 : g + meer <= 7500 ? 1 : g + meer <= 20000 ? 2 : 3];
  }
  if (s.type === 'multi') { const v = s.opts.filter((_, i) => KIES[s.id][i].test(k)); return v.length ? v : null; }
  if (s.type === 'one') { const i = KIES[s.id].findIndex(x => x.test(k)); return i < 0 ? null : s.opts[i]; }
  if (s.type === 'email') { const m = k.replace(/\s*(apenstaartje|apestaartje|at teken|\bat\b|@)\s*/g, '@').replace(/\s*\b(punt|dot)\b\s*/g, '.').replace(/\s*(streepje|koppelteken)\s*/g, '-').replace(/\s*(laag streepje|underscore)\s*/g, '_').replace(/^.*\b(is|mail|adres)\s+/, '').replace(/\s+/g, ''); return m; }
  let x = t.trim().replace(/[.!?]+$/, '');
  if (s.id === 'naam') x = x.replace(/^((hoi|hallo|hey|hi|dag)( (buis|david|marleen))?[, ]+)?((ik ben|ik heet|mijn naam is|m'n naam is|dit is|met)\s+)?(de\s+)?/i, '').split(/\s+/).map(groot).join(' ');
  if (s.id === 'bedrijf') { if (/^(geen|nee|voor mezelf|prive|niks|niet)\b/.test(k)) return ''; x = groot(x.replace(/^(ik ben hier |ik kom )?(namens|voor|van|bij)\s+/i, '').replace(/^(het |mijn )?bedrijf\s+(is |heet )?/i, '')); }
  return s.type === 'area' ? groot(x) : x;
}
let mis = 0, anders = false, terugNaar = -1, stilte = 0;
const VELD = [['naam', /naam/], ['bedrijf', /bedrijf|zaak/], ['wat', /project|website|shop|agent|bouwen|maken/], ['doel', /doel|probleem|reden/], ['budget', /budget|prijs|geld|bedrag/], ['wanneer', /planning|wanneer|datum|tijd|oplever/], ['mail', /mail|adres/]];
// Buis zegt iets tussendoor: in beeld en hardop, en daarna luistert hij weer.
function tussendoor(naam, gebaar = 'uitleg', dan = 'luister') { zeg(ZIN[naam](a), { audio: naam, gebaar, dan }); }
function verstaan(t) {
  const s = nu(), k = klein(t); if (!k || bezig) return; stilte = 0;
  if (vrij) { if (rond && /^(ja|jep|klopt|dat klopt|yes|goed|prima|akkoord|helemaal|top|zeker)\b/.test(k) && k.length < 40) { $('form').requestSubmit(); return; } rond = false; a.vrij = t; $('form').requestSubmit(); return; }
  if (/^(terug|vorige|ga terug|een terug)$/.test(k)) { $('back').click(); return; }
  const q = /^(h[eè]+|wat zeg je|sorry|pardon|herhaal|kun je dat herhalen|nog een keer)\??$/.test(k); if (q) { zeg(...vraag()); return; }
  const tv = TERUGVRAAG.find(x => x[1].test(k)); if (tv && !(s.type === 'area' && k.length > 60)) { tussendoor(tv[0], tv[0] === 'wie' ? 'hart' : 'uitleg'); return; }
  if (s.type === 'check') {
    const f = VELD.find(x => x[1].test(k)); if (f && (anders || /nee|niet|fout|ander|verander|wijzig|pas/.test(k))) { anders = false; terugNaar = step; wissel(STEPS.findIndex(x => x.id === f[0]) - step); return; }
    if (/^(ja|jep|klopt|dat klopt|yes|goed|prima|akkoord|helemaal|top|zeker)/.test(k)) $('form').requestSubmit(); else if (/nee|niet|fout|anders/.test(k)) { anders = true; tussendoor('anders', 'schouders', 'oor'); } else tussendoor('ruis', 'oor'); return;
  }
  if (s.type === 'email' && mailOk(a.mail) && /^(ja|jep|klopt|dat klopt|verder|goed|dat is)/.test(k)) { $('form').requestSubmit(); return; }
  if (s.type === 'email' && mailOk(a.mail) && /^nee/.test(k)) { a.mail = ''; tussendoor('ruis', 'oor'); return; }
  let v = begrijp(s, t);
  if (v === null) { if (++mis < 2) { html.classList.add('keuzes'); tussendoor('ruis', 'oor'); meet(); return; } v = s.id === 'wat' ? ['Iets anders: ' + t] : null; if (v === null) { tussendoor('ruis', 'oor'); return; } }
  mis = 0; a[s.id] = v; $('field').querySelectorAll('.chips button').forEach(b => b.paint()); const e = $('field').querySelector('input,textarea'); if (e) e.value = v;
  if (s.type === 'email') { if (!mailOk(v)) { a.mail = ''; tussendoor('geenmail', 'oor'); } else { knoppen(); tussendoor('dathem', 'typ'); } return; }
  $('form').requestSubmit();
}
function stopHoren() { clearTimeout(uit_); const r = rec; rec = null; html.classList.remove('hoort'); if (r) { r.onend = r.onresult = r.onerror = null; try { r.abort(); } catch {} } }
function luisterNu(tikje) {
  if (!kan || rec || bezig || klaar || typt || clip || document.hidden) return; const s = nu(), r = rec = oor(); let tekst = '', fout = '', start = Date.now(); r.lang = 'nl-NL'; r.interimResults = true; r.continuous = s.type === 'area';
  r.onresult = e => { tekst = [...e.results].map(x => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); $('hoor').textContent = tekst; $('err').textContent = ''; stil = Date.now(); buis.lookAt($('hoor'), Math.min(1, tekst.length / 34)); buis.typed(); clearTimeout(uit_); if (vrij || s.type === 'area') uit_ = setTimeout(() => { try { r.stop(); } catch {} }, vrij ? 1900 : 2400); };
  r.onerror = e => fout = e.error;
  r.onend = () => { if (rec !== r) return; stopHoren(); buis.lookAt(null);
    if (fout === 'tik' || fout === 'dismissed') { knoppen(); return; } // hier is een nieuwe tik op de knop nodig
    if (/not-allowed|service-not|audio-capture|language-not/.test(fout) || (fout === 'network' && !tekst)) { praat = false; kan = false; html.classList.remove('gesprek'); $('err').textContent = smal.matches ? 'De microfoon werkt hier niet. Tik op Antwoord en gebruik het microfoontje op je toetsenbord, of typ.' : 'De microfoon werkt hier niet. Typen kan wel.'; knoppen(); meet(); return; }
    if (tekst) verstaan(tekst); else if (Date.now() - start < 400) praat = false; else if (++stilte === 1 && !vrij) tussendoor('benjeer', 'zwaai'); else praat = false; knoppen(); };
  try { r.start(); praat = true; html.classList.add('hoort'); $('hoor').textContent = ''; buis.doe('luister', 6, 'oor'); buis.mood('groot', .5); } catch { rec = null; }
  knoppen();
}
// Eerste tik: Buis zegt de vraag hardop en luistert daarna. Tik je terwijl hij praat, dan luistert hij meteen.
let gezegd = null;
$('mic').onclick = () => {
  if (rec) { praat = false; try { rec.stop(); } catch { stopHoren(); } return; }
  const eerst = !on; geluid(); html.classList.add('gesprek'); $('err').textContent = '';
  if (eerst && ctx && gezegd !== zin) { gezegd = zin; praat = true; html.classList.add('gesprek'); meet(); zeg(...vraag()); return; }
  clearInterval(typer); stilNu(); const h = $('q'); if (h.classList.contains('typing')) { h.classList.remove('typing'); h.children[0].textContent += h.children[1].textContent; h.children[1].textContent = ''; } buis.talk(false); luisterNu(true);
};
$('toets').onclick = () => { if (!kan) geluid(); if (['multi', 'one'].includes(nu().type)) { html.classList.add('keuzes'); knoppen(); meet(); return; } if (!smal.matches) { praat = false; html.classList.remove('gesprek'); stilNu(); stopHoren(); knoppen(); meet(); $('field').querySelector('input,textarea').focus(); return; } typen(true); }; $('next').onpointerdown = e => { if (typt) e.preventDefault(); }; // het veld houdt focus tot het antwoord weg is
const mailOk = v => /^\S+@\S+\.[a-z]{2,}$/i.test(v || '');
addEventListener('pagehide', stopHoren); document.addEventListener('visibilitychange', () => { if (document.hidden) { stopHoren(); stilNu(); } knoppen(); });

$('bar').innerHTML = STEPS.map(() => '<i></i>').join('');
function show(focus) {
  const s = nu(), f = $('field'); buis.draai(0, step - vorige); vorige = step; f.textContent = ''; $('err').textContent = $('hoor').textContent = ''; $('foot').textContent = s.type === 'check' ? 'Je aanvraag gaat rechtstreeks naar info@mnrv.nl.' : ''; stil = Date.now(); pauze = 0;
  if (!praat) bel.className = step % 2 ? 'rechts' : 'links';
  [...$('bar').children].forEach((b, i) => b.classList.toggle('on', vrij ? rond || i <= Object.keys(WETEN).filter(k => a[k]).length * 7 / 13 : i <= step)); $('nr').textContent = s.type === 'check' ? 'Controle' : vrij ? 'Gesprek' : `Vraag ${step + 1} van ${STEPS.length - 1}`;
  if (s.type === 'multi' || s.type === 'one') {
    const w = document.createElement('div'); w.className = 'chips'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', s.label);
    s.opts.forEach((o, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.id = `${s.id}${i}`; b.textContent = o;
      const paint = () => b.setAttribute('aria-pressed', s.type === 'one' ? a[s.id] === o : (a[s.id] || []).includes(o));
      b.onclick = () => {
        if (s.type === 'one') a[s.id] = o; else { const v = a[s.id] || []; a[s.id] = v.includes(o) ? v.filter(x => x !== o) : [...v, o]; }
        w.childNodes.forEach(n => n.paint()); $('err').textContent = ''; stil = Date.now(); const [g, m] = REACTIE[(i + step) % 3]; buis.mood(m, .9); buis.doe(g, 1.2, 'gewicht'); piep(420); knoppen(); if (s.type === 'one') setTimeout(() => $('form').requestSubmit(), 260); // één keuze: meteen door
      };
      b.onpointerenter = () => buis.lookAt(b); b.paint = paint; paint(); w.append(b);
    });
    f.append(w);
  } else if (s.type === 'check') {
    const d = document.createElement('dl');
    (vrij ? Object.entries(WETEN).map(([id, [label]]) => ({ id, label })) : STEPS).filter(x => x.label && a[x.id]?.length).forEach(x => { const t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = x.label; v.textContent = [].concat(a[x.id]).join(', '); d.append(t, v); });
    f.append(d);
  } else {
    const e = document.createElement(s.type === 'area' ? 'textarea' : 'input'); e.className = 'invoer'; if (s.type !== 'area') e.type = s.type;
    e.id = s.id; e.placeholder = s.ph; e.setAttribute('aria-label', s.label); if (s.auto) e.autocomplete = s.auto; e.enterKeyHint = 'send'; e.maxLength = s.type === 'area' ? 1200 : 120; e.value = a[s.id] || '';
    e.oninput = () => { a[s.id] = e.value; $('err').textContent = ''; stopHoren(); stilNu(); knoppen(); stil = Date.now(); buis.lookAt(e, Math.min(1, e.value.length / 34)); buis.typed(); if (Date.now() > luisterTot) { buis.doe(s.type === 'area' ? 'denk' : s.type === 'email' ? 'typ' : 'luister', 3.5, 'gewicht'); luisterTot = Date.now() + 2500; } };
    e.onfocus = () => { stopHoren(); praat = false; buis.lookAt(e, 0); if (smal.matches && !typt) typen(true); }; e.onblur = () => { buis.lookAt(null); if (typt) setTimeout(() => { if (document.activeElement !== e && typt && !bezig) { typen(false); $('hoor').textContent = a[s.id] || ''; } }, 120); };
    if (s.type === 'area') e.onkeydown = k => { if (k.key === 'Enter' && !k.shiftKey) { k.preventDefault(); $('form').requestSubmit(); } };
    f.append(e); if (focus && !praat && !smal.matches && matchMedia('(pointer:fine)').matches) e.focus({ preventScroll: true });
  }
  knoppen(); meet(); bewaar(); html.classList.toggle('gesprek', praat); zeg(...vraag()); return bleef ? undefined : komt();
}
// Eén beurt in het vrije gesprek: het antwoord vliegt de televisie in, hij of zij denkt na en reageert erop.
async function beurt(tekst) {
  bezig = true; clearInterval(typer); stopHoren(); stilNu(); if (typt) typen(false); a.vrij = ''; const h = $('q'); h.classList.remove('typing');
  $('field').textContent = ''; $('err').textContent = ''; $('hoor').textContent = tekst; $('next').hidden = true; html.classList.add('denkt'); h.children[0].textContent = '\u2026'; h.children[1].textContent = ''; const p = praat; meet(); log.push(['jij', tekst]); buis.lookAt(null); buis.nod(); buis.doe('denk', 9, 'knop'); buis.mood('puntjes', 9);
  let j = null, fout = 0; try { [j] = await Promise.all([denk(ik.naam, log, feiten(), gezegd_), weg(tekst.length > 40 ? tekst.slice(0, 38) + '\u2026' : tekst)]); } catch { fout = 1; }
  html.classList.remove('denkt'); bezig = false; praat = p; bleef = true; buis.mood('blij', .3);
  if (fout) { log.pop(); a.vrij = tekst; zin = { ...zin, tekst: tekstVan(['storing']), gebaar: 'knop', blik: 'streep', audio: ['storing'] }; show(true); return; }
  if (!j) { reserve(tekst); return; }
  if (j.weet.mail && !mailOk(j.weet.mail)) { delete j.weet.mail; if (!a.mail && j.rond) { j.rond = false; j.audio = ['q_mail']; j.tekst = tekstVan(j.audio); } } Object.assign(a, j.weet); log.push(['ik', j.tekst]); zin = j; gezegd_.push(...j.audio); rond = j.rond; show(true);
}
const feiten = () => Object.fromEntries(Object.keys(WETEN).filter(k => a[k]).map(k => [k, a[k]]));
// Geen AI bereikbaar: verder met de vaste vragen, het eerste antwoord was de naam.
function reserve(tekst) { vrij = false; log = []; a = { naam: begrijp(STEPS[0], tekst) || tekst }; step = 1; vorige = 0; show(true); }
async function wissel(d, tekst) { if (bezig) return; bezig = true; clearInterval(typer); stopHoren(); stilNu(); if (typt) typen(false); await weg(tekst); if (terugNaar >= 0 && d === 1) { d = terugNaar - step; terugNaar = -1; } step += d; mis = 0; html.classList.remove('keuzes'); bezig = false; show(true); }
$('form').onsubmit = async e => {
  e.preventDefault(); if (bezig) return; const s = nu();
  if (klaar) { klaar = false; a = {}; if (vrij) { begroet(); show(true); } else await wissel(-step); return; }
  if (typeof a[s.id] === 'string') a[s.id] = a[s.id].trim();
  const v = a[s.id], fout = s.need && (!v?.length || (s.type === 'email' && !mailOk(v)));
  if (fout) { $('err').textContent = s.need; buis.shake(); buis.doe('nee', 1.7, 'gewicht'); piep(110, .2); if (!zacht) bel.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 320); return; }
  if (s === VRIJ) { beurt(v); return; }
  if (s.type === 'check') {
    bezig = true; stopHoren(); stilNu(); $('err').textContent = ''; $('next').disabled = true; $('next').lastElementChild.textContent = 'Versturen...';
    const res = await verstuur(vrij ? { ...feiten(), gesprek: log } : { ...a });
    $('next').disabled = false;
    if (!res.ok) {
      bezig = false; $('next').lastElementChild.textContent = 'Opnieuw proberen'; $('err').textContent = res.error; buis.shake(); buis.doe('nee', 1.5, 'gewicht'); return;
    }
    await weg('Aanvraag'); klaar = true; bezig = false; $('field').textContent = $('hoor').textContent = ''; $('foot').textContent = 'Verstuurd naar info@mnrv.nl.'; $('nr').textContent = 'Verstuurd'; praat = false; try { sessionStorage.removeItem('buis'); sessionStorage.setItem('buis-terug', 1); } catch {} bel.className = 'links'; knoppen(); meet();
    html.classList.remove('gesprek'); zeg(ZIN.binnen(a), { audio: 'binnen', gebaar: 'juich', dan: 'buig', oog: 'blij' }); komt(); setTimeout(() => klaar && (buis.mood('blij', 3), buis.doe('zwaai', 4, 'gewicht')), 6200); return;
  }
  const [g, m] = REACTIE[step % REACTIE.length]; buis.nod(); buis.mood(m, 1.1); if (!praat) buis.doe(g, 1.4, 'rust');
  wissel(1, [].concat(v || []).join(', ').slice(0, 40));
};
$('back').onclick = () => { if (vrij) { rond = false; zin = { tekst: 'Oké, wat moet er anders?', gebaar: 'oor', blik: '', audio: 'anders' }; log.push(['ik', zin.tekst]); show(true); return; } if (step) { buis.doe('gewicht', 1); wissel(-1); } };

// Bij stilte beweegt hij uit zichzelf.
setInterval(() => { if (document.hidden || bezig || Date.now() - stil < 5500 || Date.now() < pauze || $('q').classList.contains('typing')) return; const p = PAUZE[Math.random() * PAUZE.length | 0]; buis.doe(p[0], p[1], 'gewicht', Math.random() < .5); if (Math.random() < .25) buis.hop(2); else if (Math.random() < .12) buis.rondje(1); if (p[2]) buis.mood(p[2], p[1] * .8); pauze = Date.now() + p[1] * 1000 + 3500 + Math.random() * 4000; }, 700);

// Na een herlaad (bijvoorbeeld door de microfoonvraag) gaat hij verder waar je was.
function bewaar() { try { sessionStorage.setItem('buis', JSON.stringify({ step, a, vrij, rond, log, zin, gezegd_, wie: ik.naam })); } catch {} }
const begroet = () => { rond = false; gezegd_ = []; if (!vrij) return; const k = 'open' + (1 + Math.random() * 3 | 0), t = tekstVan([k]); log = [['ik', t]]; zin = { tekst: t, gebaar: 'zwaai', blik: 'blij', audio: [k] }; };
const start = d => { if (!d?.a) try { d = JSON.parse(sessionStorage.getItem('buis')); } catch {} begroet(); if (vrij && d?.a && d.zin?.audio?.length && d.wie === ik.naam) { a = d.a; ({ vrij, rond, log, zin, gezegd_ = [] } = d); step = Math.min(d.step | 0, STEPS.length - 1); vorige = step; } show(false); };
bel.style.opacity = 0;
// Voorkant: hij en zij staan samen in beeld (duo.js). Een link met ?wie=zij of ?wie=hij slaat de keuze over.
let eerder = new URLSearchParams(location.search).get('wie'), duo = null; const samen = {}, geladen = {}; if (!FIGUUR[eerder]) try { eerder = sessionStorage.getItem('buis-wie'); } catch {}
const haal = wie => geladen[wie] ||= (samen[wie] = doek(wie)).load(wie);
async function begin(wie) {
  try { sessionStorage.setItem('buis-wie', wie); } catch {}
  const stem = import(FIGUUR[wie].stem).then(m => { STEM = { ...m.STEM }; }).catch(() => {}); // zonder stem praat Buis met piepjes
  const naam = ik.naam = FIGUUR[wie].naam; $('stage').setAttribute('aria-label', `${naam}, het 3D karakter van MNRV`); $('bel').setAttribute('aria-label', `Vraag van ${naam}`); $('load').textContent = `${naam} wordt wakker`; $('load').hidden = !$('keuze').hidden; const ander = samen[wie === 'zij' ? 'hij' : 'zij'], liep = duo; duo?.stop(); duo = null;
  const kies = samen[wie]; if (toneel && kies) toneel.leider = kies;
  // de ander zwaait en loopt het beeld uit, de gekozene loopt naar het midden
  if (ander) { if (liep) { const r = wie === 'zij' ? 1 : -1; ander.vrijuit = true; ander.kijk = [r * .35, -.05]; ander.mood('sip', 1.4); ander.doe('zwaai', 1.5, 'rust', r < 0); setTimeout(() => { ander.kijk = [r * .8, 0]; ander.naar = r * 1.25; ander.loop(r * 5.2, 2.3); }, 750); setTimeout(() => ander.weg(), 3600); } else ander.weg(); }
  try { await haal(wie); $('load').hidden = true; } catch (e) { console.error(e); $('load').hidden = false; $('load').textContent = `${naam} kon niet laden. De vragen werken wel.`; }
  await stem; window.buis = buis = samen[wie]; toneel.leider = buis; toneel.elke = null; buis.glMax = smal.matches ? .22 : .5; buis.duo = null; buis.naar = buis.leun = 0; buis.loop(0, liep ? 1.7 : 99); html.classList.add('live', 'klaar'); setTimeout(() => $('keuze').hidden = true, 520); html.classList.remove('kiest'); bel.style.opacity = ''; window.done = 1;
  start();
}
if (FIGUUR[eerder]) { $('keuze').hidden = true; begin(eerder); } else {
  let gekozen = false; const knop = [...document.querySelectorAll('#twee button')];
  // binnenlopen gebeurt alleen bij de landing, niet als je via MNRV terugkomt uit een gesprek
  let binnen = !zacht; try { if (sessionStorage.getItem('buis-terug')) binnen = false; sessionStorage.removeItem('buis-terug'); } catch {} html.classList.toggle('komt', binnen);
  const foto = () => import('./portret.js').then(p => knop.forEach(b => b.firstElementChild.src = p[b.dataset.wie])).catch(() => {}); if (!binnen) foto(); // stilstaand beeld tot de scène geladen is
  const traag = setTimeout(() => { if (gekozen || duo) return; $('load').textContent = 'Ze komen eraan'; $('load').hidden = false; }, 1800), beeld = () => new Promise(r => { const k = () => innerWidth > 60 && innerHeight > 60 ? r() : setTimeout(k, 60); k(); }); // pas beginnen als er echt beeld is
  knop.forEach(b => { b.onclick = () => { if (gekozen) return; geluid(); gekozen = true; html.classList.remove('komt'); b.classList.add('ja'); html.classList.add('gekozen'); begin(b.dataset.wie); }; });
  Promise.resolve().then(() => Promise.all([haal('zij'), haal('hij')])).then(beeld).then(() => { clearTimeout(traag); if (gekozen) return; $('load').hidden = true; duo = window.duo = new Duo(samen.zij, samen.hij, zacht, binnen); toneel.elke = d => duo?.tick(d); html.classList.add('live'); }).catch(e => { console.error(e); clearTimeout(traag); if (gekozen) return; $('load').hidden = true; html.classList.remove('komt', 'live'); foto(); }); // lukt het echt niet, dan staan ze er als foto
}
$('thuis').onclick = () => { try { sessionStorage.removeItem('buis-wie'); sessionStorage.removeItem('buis'); } catch {} location.replace(location.pathname); };
