// Wat David en Marleen zeggen. Elke zin reageert op het vorige antwoord en trekt het gesprek verder.
// De namen horen bij de opnames in stem_m.js en stem_v.js. Pas je hier een zin aan, neem hem dan ook opnieuw op.
// De opnames noemen geen naam van de bezoeker, want die is vooraf niet bekend.
export const ik = { naam: 'David' }; // wordt de naam van wie de bezoeker kiest
export const ZIN = {
  start: () => `Hé, hallo! Ik ben ${ik.naam}. Met wie heb ik het genoegen?`,
  bedrijf: a => `Aangenaam, ${a.naam}! En voor welk bedrijf ben je hier?`,
  wat: a => `${a.bedrijf || 'Leuk'}, die onthoud ik. Vertel, wat mogen we voor je maken?`,
  wat_zelf: () => 'Voor jezelf dus, nog leuker. Wat mogen we voor je maken?',
  doel_site: () => 'Een website, goed plan. Wat stoort je nu het meest?',
  doel_shop: () => 'Een webshop, leuk! Waar loop je nu op vast?',
  doel_agent: () => 'Een AI agent? Dat is familie van mij! Wat moet hij straks van je overnemen?',
  doel_voice: () => 'Een voice agent? Dan krijg ik concurrentie! Wat moet hij straks voor je doen?',
  doel_auto: () => 'Automatiseren, daar word ik warm van. Welk klusje wil je het liefst kwijt?',
  doel_systeem: () => 'Een eigen systeem, slim. Wat gaat er nu te omslachtig?',
  doel_lijst: () => 'Zo, dat is een mooi lijstje! Waar loop je nu het meest op vast?',
  doel_anders: () => 'Kijk, iets bijzonders. Vertel, wat moet het voor je oplossen?',
  budget_tijd: () => 'Zonde van je tijd, dat snap ik. Heb je al een budget in je hoofd?',
  budget_klant: () => 'Au, klanten mislopen doet pijn. Heb je al een budget in je hoofd?',
  budget: () => 'Helder, dat kan beter. Heb je al een budget in je hoofd?',
  wanneer: () => 'Prima, daar kunnen we iets mee. En wanneer wil je dat het af is?',
  wanneer_ruim: () => 'Kijk, dan kunnen we uitpakken! En wanneer wil je dat het af is?',
  wanneer_open: () => 'Geeft niks, daar komen we samen wel uit. Wanneer wil je dat het af is?',
  mail_haast: () => 'Haast dus, begrepen! Op welk mailadres kunnen we je bereiken?',
  mail: () => 'Genoteerd. Op welk mailadres kunnen we je bereiken?',
  mail_rust: () => 'Fijn, dan hoeven we niet te rennen. Op welk mailadres kunnen we je bereiken?',
  check: a => `Dan heb ik alles, ${a.naam}! Kijk even mee, klopt dit zo?`,
  proef: a => `Leuk je gesproken te hebben, ${a.naam}! Dit was de proef, dus er is nog niets verstuurd.`,
  binnen: a => `Top, het is verstuurd! Leuk je gesproken te hebben, ${a.naam}.`,
  ruis: () => 'Sorry, ruis op de lijn. Zeg je het nog een keer?',
  geenmail: () => 'Hmm, dat klinkt nog niet als een mailadres. Zeg je het nog een keer?',
  dathem: a => `${a.mail}. Is dat hem? Zeg maar ja.`,
  anders: () => 'Oké, wat moet er anders?',
  benjeer: () => 'Ben je er nog?',
  wie: () => `Ik ben ${ik.naam}. Half televisie, half collega. Maar nu jij weer!`,
  kosten: () => 'Dat hangt helemaal af van wat je wilt. Daarom vraag ik je zo uit!',
  mens: () => 'Zeker! Laat straks je mailadres achter, dan reageert er een mens.',
  mnrv: () => 'MNRV bouwt websites, webshops en slimme AI. Maar nu jij weer!',
  hoegaat: () => 'Met mij? Prima, alle buizen zijn warm! Maar nu jij weer.'
};
const DOEL = { 'Website': 'site', 'Webshop': 'shop', 'AI agent': 'agent', 'Voice agent': 'voice', 'Automatisering': 'auto', 'Portaal of planner': 'systeem' };
// Welke zin past bij deze stap, gezien wat er al gezegd is?
export function kies(id, a) {
  if (id === 'naam') return 'start';
  if (id === 'wat') return a.bedrijf ? 'wat' : 'wat_zelf';
  if (id === 'doel') return (a.wat || []).length > 1 ? 'doel_lijst' : 'doel_' + (DOEL[a.wat?.[0]] || 'anders');
  if (id === 'budget') { const d = (a.doel || '').toLowerCase(); return /tijd|uren|uur|handmatig|overtyp|omslachtig|druk|dubbel/.test(d) ? 'budget_tijd' : /klant|lead|omzet|verko|bezoeker|aanvra|bestel/.test(d) ? 'budget_klant' : 'budget'; }
  if (id === 'wanneer') return /^Weet/.test(a.budget || '') ? 'wanneer_open' : /^Meer|20\.000/.test(a.budget || '') ? 'wanneer_ruim' : 'wanneer';
  if (id === 'mail') return /snel/.test(a.wanneer || '') ? 'mail_haast' : /haast/.test(a.wanneer || '') ? 'mail_rust' : 'mail';
  return id;
}
// Vragen die de bezoeker kan stellen. Er komt antwoord en daarna luistert David of Marleen weer verder.
export const TERUGVRAAG = [
  ['hoegaat', /hoe (gaat het|is het)|alles goed/], ['wie', /wie (ben|is)|wat ben jij|ben jij? (een )?(robot|echt|ai|mens)|ben je (een )?(robot|echt|ai|mens)/],
  ['mens', /(echt )?mens (spreken|bellen|praten)|iemand (spreken|bellen)|met een mens|echt persoon|medewerker/], ['kosten', /wat kost|hoe duur|wat zijn de kosten|welke prijs|wat is de prijs/],
  ['mnrv', /wat (doe|doen|maken|bouwen) (jullie|mnrv)|wat is mnrv|wie zijn jullie|wat kunnen jullie/]
];
