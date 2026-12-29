/* MNRV Development by Dave Vera — "Less to worry about. More to celebrate." */
export const API = '';
export const WETEN = {
  naam: ['Naam', 'voornaam van de bezoeker'], bedrijf: ['Bedrijf', 'bedrijfsnaam en wat ze doen'],
  wens: ['Project', 'wat er gemaakt moet worden'], situatie: ['Nu', 'hoe het nu gaat, stap voor stap, met een concreet voorbeeld'],
  pijn: ['Knelpunt', 'het echte probleem achter de vraag'], gevolg: ['Kost nu', 'wat het kost: tijd, geld, klanten of energie, liefst een getal'],
  gebruikers: ['Voor wie', 'wie ermee gaat werken of wie het gaat zien'], geprobeerd: ['Al geprobeerd', 'wat ze al probeerden en waarom dat niet werkte'],
  succes: ['Geslaagd als', 'wanneer het geslaagd is, hoe een goede dag er dan uitziet'], systemen: ['Systemen', 'waar het op moet aansluiten'],
  budget: ['Budget', 'budget of bandbreedte, onbekend mag'], wanneer: ['Planning', 'wanneer het af moet zijn en waarom dan'], mail: ['Mailadres', 'mailadres voor het vervolg']
};
let BANK = {};
export const zetBank = b => { BANK = b || {}; };
export const tekstVan = ids => ids.map(k => BANK[k]?.[2] || '').filter(Boolean).join(' ');
export async function denk() { return null; }

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const oren = Promise.resolve(null);
export const kanHoren = () => !!SR;
export const oor = () => new SR();
