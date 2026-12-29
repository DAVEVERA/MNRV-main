/* MNRV Development by Dave Vera — "Less to worry about. More to celebrate." */
// Vragen, bubbels, ElevenLabs-stem, e-mailintake en kantelen. Het 3D deel staat in buis.js, de lichaamstaal in gebaren.js.
import { Buis } from './buis.js';

const STEPS = [
  { id: 'naam', label: 'Naam', say: () => 'Hoi, ik ben Buis. Ik doe de intake bij MNRV. Hoe heet jij?', gebaar: 'zwaai', tijd: 4.6, dan: 'luister', oog: 'blij', type: 'text', ph: 'Je naam', auto: 'name', need: 'Ik heb nog geen naam.' },
  { id: 'bedrijf', label: 'Bedrijf', say: a => `Leuk je te zien, ${a.naam}! Voor welk bedrijf ben je hier?`, gebaar: 'hart', dan: 'oor', oog: 'hart', type: 'text', ph: 'Bedrijfsnaam, of laat leeg', auto: 'organization' },
  { id: 'wat', label: 'Project', say: () => 'Wat wil je laten bouwen? Je mag er meer kiezen.', gebaar: 'uitleg', dan: 'wijs', type: 'multi', opts: ['Website', 'Webshop', 'AI agent', 'Voice agent', 'Automatisering', 'Portaal of planner', 'Iets anders'], need: 'Kies er minstens één.' },
  { id: 'doel', label: 'Doel', say: () => 'Wat gaat er nu mis, en wat moet er straks beter?', gebaar: 'open', dan: 'denk', type: 'area', ph: 'Een paar zinnen is genoeg', need: 'Eén zin is al genoeg.' },
  { id: 'budget', label: 'Budget', say: () => 'Welk budget heb je in gedachten?', gebaar: 'geld', dan: 'schouders', oog: 'euro', type: 'one', opts: ['Tot € 2.500', '€ 2.500 tot € 7.500', '€ 7.500 tot € 20.000', 'Meer dan € 20.000', 'Weet ik nog niet'], need: 'Kies wat het dichtst in de buurt komt.' },
  { id: 'wanneer', label: 'Planning', say: () => 'Wanneer moet het af zijn?', gebaar: 'horloge', dan: 'heupen', type: 'one', opts: ['Zo snel mogelijk', 'Binnen drie maanden', 'Binnen een half jaar', 'Geen haast'], need: 'Kies een moment.' },
  { id: 'mail', label: 'Mailadres', say: a => `Bijna klaar, ${a.naam}. Op welk mailadres kan MNRV reageren?`, gebaar: 'typ', dan: 'luister', type: 'email', ph: 'jij@bedrijf.nl', auto: 'email', need: 'Dit mailadres klopt niet helemaal.' },
  { id: 'check', say: () => 'Dit heb ik genoteerd. Klopt het?', gebaar: 'denk', dan: 'heupen', type: 'check' }
];
const REACTIE = [['duim', 'blij'], ['klap', 'blij'], ['duimen', 'knipoog'], ['dans', 'blij'], ['juich', 'blij']];
const PAUZE = [['gewicht', 3.5], ['heupen', 4], ['antenne', 3.2, 'streep'], ['denk', 3.5], ['strek', 2.6, 'streep'], ['oor', 2.6], ['horloge', 2.2], ['dans', 2.4, 'blij'], ['zwaai', 2.2, 'blij']];

async function verstuur(antwoorden) {
  const hp = document.getElementById('hp-website');
  const res = await fetch('/api/buis-intake', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...antwoorden,
      website: hp ? hp.value : ''
    })
  });
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok || !data?.ok) {
    return { ok: false, error: data?.error || 'Versturen lukt nu niet. Mail gerust direct naar info@mnrv.nl.' };
  }
  return { ok: true };
}

const $ = i => document.getElementById(i), wacht = ms => new Promise(r => setTimeout(r, ms));
let step = 0, a = {}, klaar = false, typer = 0, luisterTot = 0, vorige = 0, bezig = false, stil = Date.now(), pauze = 0;
let zacht = matchMedia('(prefers-reduced-motion:reduce)').matches;
try { const k = localStorage.getItem('buis-effecten'); if (k) zacht = k === 'uit'; } catch {}
const buis = new Buis($('stage'), zacht), fxLabel = () => $('fx').setAttribute('aria-pressed', !zacht);
fxLabel();
$('fx').onclick = () => {
  zacht = buis.zacht = !zacht;
  fxLabel();
  try { localStorage.setItem('buis-effecten', zacht ? 'uit' : 'aan'); } catch {}
  if (!zacht && buis.st8) Object.assign(buis.st8, { veeg: 1.2, balk: .3, tekst: .2 });
};
window.buis = buis;

// ---- Stem via ElevenLabs (/api/buis-tts) met piepjes als fallback ----
let ctx = null, on = true, clip = null, ttsAbort = null, ttsPulse = 0, pendingSpeech = '', lastSpokenText = '', unlocked = false;
const ttsCache = new Map();

function stopVoice() {
  clearInterval(ttsPulse);
  ttsPulse = 0;
  if (ttsAbort) { ttsAbort.abort(); ttsAbort = null; }
  if (clip) {
    try { clip.pause(); clip.currentTime = 0; } catch {}
    clip = null;
  }
}

function piep(f, d = .055) {
  if (!on || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter();
  o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .82, t + d);
  l.type = 'lowpass'; l.frequency.value = 1500; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(l).connect(g).connect(ctx.destination); o.start(t); o.stop(t + d);
}

async function fetchTtsUrl(text, signal) {
  if (ttsCache.has(text)) return ttsCache.get(text);
  const res = await fetch('/api/buis-tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal
  });
  if (!res.ok) throw new Error('tts_' + res.status);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  if (ttsCache.size > 24) {
    const firstKey = ttsCache.keys().next().value;
    URL.revokeObjectURL(ttsCache.get(firstKey));
    ttsCache.delete(firstKey);
  }
  ttsCache.set(text, url);
  return url;
}

async function speakText(text) {
  lastSpokenText = text;
  if (!on || !text) return;
  stopVoice();
  const controller = new AbortController();
  ttsAbort = controller;
  try {
    const url = await fetchTtsUrl(text, controller.signal);
    if (controller.signal.aborted || !on) return;
    const audio = new Audio(url);
    audio.volume = 0.95;
    clip = audio;
    audio.onplay = () => {
      pendingSpeech = '';
      unlocked = true;
      buis.talk(true);
      clearInterval(ttsPulse);
      ttsPulse = setInterval(() => {
        if (!audio.paused && !audio.ended) buis.syllable();
      }, 150);
    };
    const finish = () => {
      clearInterval(ttsPulse);
      ttsPulse = 0;
      if (!$('q').classList.contains('typing')) buis.talk(false);
    };
    audio.onended = finish;
    audio.onerror = finish;
    await audio.play();
  } catch (err) {
    if (controller.signal.aborted) return;
    if (err && err.name === 'NotAllowedError') {
      pendingSpeech = text;
      return;
    }
    // Fallback to gentle retro beeps when offline / static preview
    if (unlocked) piep(260, .07);
  }
}

function unlockAudioOnGesture() {
  if (!on) return;
  if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (!unlocked) {
    unlocked = true;
    if (pendingSpeech) {
      const next = pendingSpeech;
      pendingSpeech = '';
      speakText(next);
    }
  }
}

document.addEventListener('pointerdown', unlockAudioOnGesture, { passive: true });
document.addEventListener('keydown', unlockAudioOnGesture, { passive: true });

$('snd').setAttribute('aria-pressed', String(on));
$('snd').onclick = () => {
  on = !on;
  $('snd').setAttribute('aria-pressed', String(on));
  buis.draai(1, on ? 3 : -3);
  if (on) {
    unlocked = true;
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (lastSpokenText) speakText(lastSpokenText);
  } else {
    pendingSpeech = '';
    stopVoice();
    buis.talk(false);
  }
};

// ---- Kantelen en schudden van de telefoon ----
(() => {
  const M = window.DeviceOrientationEvent, telefoon = matchMedia('(pointer:coarse)').matches, knop = $('tilt');
  if (!M || !telefoon) return;
  let nul = null, aan = false, gezien = false, vorigeA = null;
  const hoek = e => {
    if (e.gamma == null) return; gezien = true; knop.hidden = true;
    let x = e.gamma, z = e.beta; const d = screen.orientation?.angle ?? window.orientation ?? 0;
    if (d === 90) [x, z] = [e.beta, -e.gamma]; else if (d === 270 || d === -90) [x, z] = [-e.beta, e.gamma];
    if (!nul) nul = [x, z]; nul[0] += (x - nul[0]) * .004; nul[1] += (z - nul[1]) * .01;
    buis.kantel((x - nul[0]) / 32, (z - nul[1]) / 34);
  };
  const schud = e => {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x == null) return;
    const n = [g.x, g.y, g.z];
    if (vorigeA && Math.hypot(...n.map((v, i) => v - vorigeA[i])) > 17) buis.schrik();
    vorigeA = n;
  };
  const luister = () => { if (aan) return; aan = true; addEventListener('deviceorientation', hoek); addEventListener('devicemotion', schud); };
  const start = async () => {
    try {
      for (const E of [window.DeviceMotionEvent, M]) if (E?.requestPermission && await E.requestPermission() !== 'granted') throw 0;
      aan = false; removeEventListener('deviceorientation', hoek); removeEventListener('devicemotion', schud); luister();
      knop.setAttribute('aria-pressed', 'true');
      setTimeout(() => { if (!gezien) knop.hidden = true; }, 1600);
    } catch { knop.hidden = true; }
  };
  knop.onclick = start;
  luister();
  setTimeout(() => { if (!gezien && M.requestPermission) knop.hidden = false; }, 900);
})();

// ---- Bubbel ----
const smal = matchMedia('(max-width:940px),(max-aspect-ratio:11/10)'), bel = $('bel');
const meet = () => {
  const w = bel.offsetWidth, h = bel.offsetHeight, l = bel.offsetLeft;
  const t = smal.matches ? innerHeight - h - 12 - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kb')) || 0) : (innerHeight - h) / 2;
  document.documentElement.style.setProperty('--bh', h + 'px');
  buis.vrij({ left: l, right: l + w, top: t, width: w, height: h }, smal.matches);
};
new ResizeObserver(meet).observe(bel); addEventListener('resize', meet); smal.onchange = meet;
window.visualViewport?.addEventListener('resize', () => {
  const k = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop);
  document.documentElement.style.setProperty('--kb', k + 'px');
  meet();
});
const veer = 'cubic-bezier(.2,1.5,.4,1)';
function speel(el, van, naar, ms, e) { return el.animate([van, naar], { duration: zacht ? 260 : ms, easing: zacht ? 'ease-out' : e, fill: 'both' }).finished.catch(() => {}); }
async function weg(tekst) {
  const r = bel.getBoundingClientRect(), k = bel.classList.contains('links') ? 1 : -1;
  piep(520, .05);
  speel(bel, { opacity: 1, transform: 'none' }, zacht ? { opacity: 0 } : { opacity: 0, transform: `translate(${smal.matches ? -k * 60 : k * 40}px,${smal.matches ? 40 : -70}px) scale(.72) rotate(${k * 4}deg)` }, 380, 'cubic-bezier(.5,0,.8,.4)');
  if (tekst) {
    const p = document.createElement('div'); p.className = 'antwoord'; p.textContent = tekst; document.body.append(p);
    const [x, y] = buis.schermPlek(), w = p.offsetWidth, x0 = r.left + r.width / 2 - w / 2, y0 = r.top + r.height / 2;
    buis.lookAt(p, .5);
    const m = [{ transform: `translate(${x0}px,${y0}px) scale(.8)`, opacity: 0 }, { transform: `translate(${x0}px,${y0 - 30}px) scale(1.06)`, opacity: 1, offset: .25 }, { transform: `translate(${(x0 + x - w / 2) / 2}px,${Math.min(y0, y) - 60}px) scale(.9)`, opacity: 1, offset: .62 }, { transform: `translate(${x - w / 2}px,${y - 20}px) scale(.12)`, opacity: .4 }];
    await p.animate(zacht ? [m[1], { ...m[1], opacity: 0 }] : m, { duration: zacht ? 420 : 760, easing: 'ease-in-out', fill: 'both' }).finished.catch(() => {});
    p.remove(); buis.ontvang(tekst); piep(700, .08);
  } else await wacht(200);
}
function komt() {
  const k = bel.classList.contains('links') ? -1 : 1;
  return speel(bel, zacht ? { opacity: 0 } : { opacity: 0, transform: smal.matches ? `translate(${k * 110}px,60px) scale(.7) rotate(${k * 5}deg)` : `translate(${-k * 170}px,-60px) scale(.45) rotate(${-k * 6}deg)` }, { opacity: 1, transform: 'none' }, 620, veer);
}
function zeg(text, { gebaar, dan = 'rust', oog, tijd = 0 } = {}) {
  clearInterval(typer); stopVoice(); $('live').textContent = text;
  const h = $('q'), nu = h.children[0], rest = h.children[1], duur = Math.max(2.2, tijd, text.length * .036 + .5);
  const spiegel = !bel.classList.contains('links');
  if (gebaar) buis.doe(gebaar, duur, dan, gebaar === 'wijs' ? !spiegel : spiegel);
  if (oog) buis.mood(oog, Math.min(duur, tijd || 1.9));
  clearTimeout(zeg.k);
  if (dan === 'wijs') zeg.k = setTimeout(() => buis.doe('wijs', 3, 'gewicht', !spiegel), duur * 1000);
  if (on) speakText(text);
  let i = 0; h.classList.add('typing'); nu.textContent = ''; rest.textContent = text; buis.talk(true);
  typer = setInterval(() => {
    const c = text[i++]; nu.textContent = text.slice(0, i); rest.textContent = text.slice(i);
    if (/[aeiouyé]/i.test(c)) { buis.syllable(); }
    if (i >= text.length) {
      clearInterval(typer);
      h.classList.remove('typing');
      if (!clip || clip.paused) buis.talk(false);
    }
  }, 32);
}

$('bar').innerHTML = STEPS.map(() => '<i></i>').join('');
function show(focus) {
  const s = STEPS[step], f = $('field'); buis.draai(0, step - vorige); vorige = step; f.textContent = ''; $('err').textContent = ''; stil = Date.now(); pauze = 0;
  bel.className = step % 2 ? 'rechts' : 'links';
  [...$('bar').children].forEach((b, i) => b.classList.toggle('on', i <= step));
  $('nr').textContent = s.type === 'check' ? 'Controle' : `${step + 1} van ${STEPS.length - 1}`;
  $('back').hidden = step === 0;
  $('next').disabled = false;
  $('back').disabled = false;
  $('next').textContent = s.type === 'check' ? 'Versturen' : 'Verder';
  if (s.type === 'multi' || s.type === 'one') {
    const w = document.createElement('div'); w.className = 'chips'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', s.label);
    s.opts.forEach((o, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.id = `${s.id}${i}`; b.textContent = o;
      const paint = () => b.setAttribute('aria-pressed', s.type === 'one' ? a[s.id] === o : (a[s.id] || []).includes(o));
      b.onclick = () => {
        if (s.type === 'one') a[s.id] = o; else { const v = a[s.id] || []; a[s.id] = v.includes(o) ? v.filter(x => x !== o) : [...v, o]; }
        w.childNodes.forEach(n => n.paint()); $('err').textContent = ''; stil = Date.now();
        const [g, m] = REACTIE[(i + step) % 3]; buis.mood(m, .9); buis.doe(g, 1.2, 'gewicht'); piep(420);
      };
      b.onpointerenter = () => buis.lookAt(b); b.paint = paint; paint(); w.append(b);
    });
    f.append(w);
  } else if (s.type === 'check') {
    const d = document.createElement('dl');
    STEPS.filter(x => x.label && a[x.id]?.length).forEach(x => {
      const t = document.createElement('dt'), v = document.createElement('dd');
      t.textContent = x.label; v.textContent = [].concat(a[x.id]).join(', ');
      d.append(t, v);
    });
    f.append(d);
  } else {
    const e = document.createElement(s.type === 'area' ? 'textarea' : 'input');
    if (s.type !== 'area') e.type = s.type;
    e.id = s.id; e.placeholder = s.ph; e.setAttribute('aria-label', s.label);
    if (s.auto) e.autocomplete = s.auto;
    e.maxLength = s.type === 'area' ? 1200 : 120;
    e.value = a[s.id] || '';
    e.oninput = () => {
      a[s.id] = e.value; $('err').textContent = ''; stil = Date.now();
      buis.lookAt(e, Math.min(1, e.value.length / 34)); buis.typed();
      if (Date.now() > luisterTot) { buis.doe(s.type === 'area' ? 'denk' : s.type === 'email' ? 'typ' : 'luister', 3.5, 'gewicht'); luisterTot = Date.now() + 2500; }
    };
    e.onfocus = () => buis.lookAt(e, 0); e.onblur = () => buis.lookAt(null);
    if (s.type === 'area') e.onkeydown = k => { if (k.key === 'Enter' && (k.ctrlKey || k.metaKey)) $('form').requestSubmit(); };
    f.append(e);
    if (focus && matchMedia('(pointer:fine)').matches) e.focus({ preventScroll: true });
  }
  meet(); zeg(s.say(a), s); return komt();
}

async function wissel(d, tekst) { if (bezig) return; bezig = true; clearInterval(typer); await weg(tekst); step += d; bezig = false; show(true); }

$('form').onsubmit = async e => {
  e.preventDefault(); if (bezig) return; const s = STEPS[step];
  if (klaar) { klaar = false; a = {}; await wissel(-step); return; }
  if (typeof a[s.id] === 'string') a[s.id] = a[s.id].trim();
  const v = a[s.id], fout = s.need && (!v?.length || (s.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(v)));
  if (fout) {
    $('err').textContent = s.need; buis.shake(); buis.doe('nee', 1.7, 'gewicht'); piep(110, .2);
    if (!zacht) bel.animate([{ transform: 'none' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 320);
    return;
  }
  if (s.type === 'check') {
    bezig = true;
    $('err').textContent = '';
    $('next').disabled = true;
    $('back').disabled = true;
    $('next').textContent = 'Versturen...';
    const result = await verstuur({ ...a });
    if (!result.ok) {
      bezig = false;
      $('next').disabled = false;
      $('back').disabled = false;
      $('next').textContent = 'Opnieuw proberen';
      $('err').textContent = result.error;
      buis.shake();
      buis.doe('nee', 1.5, 'gewicht');
      return;
    }
    await weg('Aanvraag');
    klaar = true;
    bezig = false;
    $('field').textContent = '';
    $('back').hidden = true;
    $('next').disabled = false;
    $('next').textContent = 'Opnieuw';
    $('nr').textContent = 'Verstuurd';
    bel.className = 'links';
    meet();
    zeg(`Top, ${a.naam}. Je aanvraag is onderweg naar info@mnrv.nl.`, { gebaar: 'juich', dan: 'buig', oog: 'blij' });
    komt();
    setTimeout(() => klaar && (buis.mood('blij', 3), buis.doe('zwaai', 4, 'gewicht')), 6200);
    return;
  }
  const [g, m] = REACTIE[step % REACTIE.length]; buis.nod(); buis.mood(m, 1.1); buis.doe(g, 1.4, 'rust');
  wissel(1, [].concat(v || []).join(', ').slice(0, 40));
};
$('back').onclick = () => { if (step && !bezig) { buis.doe('gewicht', 1); wissel(-1); } };

setInterval(() => {
  if (document.hidden || bezig || Date.now() - stil < 9000 || Date.now() < pauze || $('q').classList.contains('typing')) return;
  const p = PAUZE[Math.random() * PAUZE.length | 0];
  buis.doe(p[0], p[1], 'gewicht', Math.random() < .5);
  if (p[2]) buis.mood(p[2], p[1] * .8);
  pauze = Date.now() + p[1] * 1000 + 3500 + Math.random() * 4000;
}, 700);

bel.style.opacity = 0;
buis.load()
  .then(() => { $('load').hidden = true; window.done = 1; })
  .catch(e => { console.error(e); $('load').textContent = 'Buis kon niet laden. De vragen werken wel.'; })
  .finally(() => { bel.style.opacity = ''; show(false); });
