// Het begin: hij en zij als komisch duo. Geen vaste film maar losse sketches in wisselende volgorde, met wisselende rollen
// en een eigen tempo per persoon. Daartussen kijkt ieder zijn eigen kant op. Zo is geen enkele ronde hetzelfde.
//
// Een sketch is een lijst van [seconde, wie, wat]. A begint, B reageert. Wie A is, wordt geloot.
//   kijk: 'ander', 'bezoek', 'weg', 'omlaag', 'omhoog' of [naar de ander toe, omhoog, scheef]
//   voel: een gevoel. Hij en zij hebben daar elk een eigen gezicht voor, zie GEZICHT.
//   doe: [gebaar, seconden, daarna, arm]. arm 'ander' = aan de kant van de ander, anders de buitenste arm.
import * as T from 'three';
import { VLOER } from './toneel.js';
import { delen, afstand, PLEK } from './voel.js';
import { DANS, Danser } from './dans.js';
const GEZICHT = {
  hij: { flirt: 'wenk', verliefd: 'hart', trots: 'bril', betrapt: 'zweet', lach: 'schater', schrik: 'groot', moe: 'slaap', duizel: 'spiraal', rol: 'rol', saai: 'pong', blij: 'blij', verward: 'vraag', denk: 'puntjes', kus: 'kus', sip: 'sip', boos: 'boos', fluit: 'streep' },
  zij: { flirt: 'lonk', verliefd: 'sterren', trots: 'bloem', betrapt: 'bloos', lach: 'traan', schrik: 'groot', moe: 'slaap', duizel: 'spiraal', rol: 'rol', saai: 'mwah', blij: 'blij', verward: 'vraag', denk: 'puntjes', kus: 'kus', sip: 'sip', boos: 'boos', fluit: 'streep' }
};
const SKETCH = {
  gluren: [[0, 'A', { kijk: 'ander' }], [1.1, 'B', { kijk: 'ander' }], [1.25, 'A', { kijk: 'weg', voel: ['fluit', 1.4], doe: ['gewicht', 3] }], [2.3, 'B', { kijk: 'bezoek', voel: ['verward', 1.3] }], [2.9, 'A', { kijk: 'ander', voel: ['', 0] }], [3.7, 'B', { kijk: 'ander', schok: .6 }], [3.85, 'A', { kijk: 'omlaag', voel: ['betrapt', 1.8] }], [4.6, 'B', { voel: ['lach', 1.3] }]],
  zoeken: [[0, 'A', { kijk: [-.9, .15], voel: ['denk', 1.4] }], [.9, 'B', { kijk: [.5, .3, .1] }], [1.6, 'A', { kijk: [-.2, -.3] }], [2.0, 'B', { kijk: 'weg' }], [2.6, 'A', { kijk: 'bezoek', voel: ['schrik', 1], schok: .5, doe: ['verbaasd', .9, 'rust'] }], [3.6, 'A', { kijk: 'ander', doe: ['tik', 1.3, 'gewicht', 'ander'] }], [4.1, 'B', { kijk: 'ander', voel: ['verward', 1] }], [4.9, 'A', { kijk: 'bezoek', doe: ['wijs', 1.8, 'rust'] }], [5.4, 'B', { kijk: [-.8, .1] }], [6.3, 'B', { kijk: 'bezoek', voel: ['schrik', .8], schok: .4 }], [7.0, 'B', { voel: ['blij', 1.4], doe: ['zwaai', 1.7, 'rust'] }], [7.1, 'A', { kijk: 'ander', voel: ['rol', 1.2] }]],
  opscheppen: [[0, 'A', { kijk: 'bezoek', voel: ['trots', 3.6], doe: ['spier', 3.2, 'heupen'] }], [.9, 'B', { kijk: 'ander' }], [1.7, 'B', { voel: ['rol', 1.3] }], [2.7, 'B', { kijk: 'bezoek', doe: ['schouders', 1.4, 'rust'] }], [3.8, 'A', { kijk: 'ander', voel: ['verward', 1.2] }], [4.4, 'B', { kijk: 'weg', voel: ['fluit', 1.2] }]],
  kiesmij: [[0, 'A', { kijk: 'bezoek', doe: ['hart', 1.8, 'rust'], voel: ['flirt', 2] }], [1.2, 'B', { kijk: 'ander', voel: ['boos', 1.4], doe: ['heupen', 1.6, 'rust'] }], [2.8, 'B', { kijk: 'bezoek', voel: ['blij', 1], doe: ['open', 1.8, 'gewicht'] }], [3.5, 'A', { kijk: 'ander', voel: ['schrik', .8] }], [4.3, 'A', { voel: ['boos', 1.3], doe: ['nee', 1.5, 'rust', 'ander'] }], [5.0, 'B', { kijk: 'ander', voel: ['lach', 1.2], doe: ['giechel', 1.4, 'rust'] }]],
  dansen: [[0, 'A', { kijk: 'bezoek', voel: ['blij', 1.4], doe: ['dans', 5.2, 'gewicht'] }], [.8, 'B', { kijk: 'ander', voel: ['saai', 1.7] }], [1.9, 'A', { kijk: [.3, -.2, .12] }], [2.6, 'B', { kijk: 'bezoek' }], [3.0, 'B', { doe: ['dans', 3.4, 'rust'], voel: ['blij', 1.6] }], [3.3, 'A', { kijk: 'ander', voel: ['lach', 1.5] }], [4.9, 'B', { kijk: [.4, .15, -.14] }], [5.5, 'B', { voel: ['trots', 1.6] }]],
  vijfmis: [[0, 'A', { kijk: 'ander', voel: ['blij', 1.2], doe: ['vijf', 3.2, 'gewicht', 'ander'] }], [.9, 'B', { kijk: [.8, -.25] }], [1.8, 'B', { kijk: 'weg', voel: ['fluit', 1.5] }], [2.6, 'A', { kijk: [.4, -.3], voel: ['sip', 1.6] }], [3.7, 'B', { kijk: 'ander', voel: ['betrapt', 1] }], [4.3, 'B', { doe: ['vijf', 1.7, 'rust', 'ander'], voel: ['blij', 1.2] }], [4.4, 'A', { kijk: 'ander', voel: ['blij', 1.2], doe: ['vijf', 1.5, 'dans', 'ander'] }]],
  inslapen: [[0, 'A', { kijk: [0, -.3, .1], voel: ['moe', 4.4], doe: ['slaap', 4.4, 'rust'] }], [1.6, 'B', { kijk: 'ander' }], [2.4, 'B', { kijk: 'bezoek', voel: ['denk', 1] }], [3.4, 'B', { kijk: 'ander', doe: ['tik', 1.2, 'rust', 'ander'] }], [4.3, 'A', { kijk: 'bezoek', voel: ['schrik', .9], schok: 1, doe: ['verbaasd', .9, 'gewicht'] }], [4.9, 'B', { voel: ['lach', 1.5], doe: ['giechel', 1.5, 'rust'] }], [5.4, 'A', { kijk: 'ander', voel: ['boos', 1.1] }]],
  storing: [[0, 'A', { kijk: [0, .1], voel: ['duizel', 3.3], schok: 1 }], [.6, 'A', { kijk: [.5, .2, .16], schok: .8 }], [.9, 'B', { kijk: 'ander', voel: ['schrik', .8] }], [1.3, 'A', { kijk: [-.5, -.1, -.16], schok: .8 }], [2.0, 'A', { kijk: [.3, .25, .1] }], [2.3, 'B', { doe: ['tik', 1.2, 'schouders', 'ander'] }], [3.1, 'A', { kijk: 'bezoek', schok: 1, voel: ['blij', 1.4], doe: ['duim', 1.6, 'rust'] }], [3.8, 'B', { kijk: 'bezoek', voel: ['trots', 1.6] }]],
  staren: [[0, 'A', { kijk: 'ander', voel: ['boos', 3.1] }], [.5, 'B', { kijk: 'ander', voel: ['boos', 3.4] }], [1.4, 'A', { kijk: [1, -.05, .1] }], [1.9, 'B', { kijk: [1, .05, -.12] }], [3.1, 'A', { voel: ['lach', 1.6], doe: ['giechel', 1.8, 'rust'] }], [3.9, 'B', { kijk: 'bezoek', voel: ['trots', 2], doe: ['juich', 1.6, 'gewicht'] }], [4.8, 'A', { kijk: 'omlaag', voel: ['sip', 1.1] }]],
  wachten: [[0, 'A', { kijk: 'bezoek', voel: ['saai', 4.6], doe: ['heupen', 4.6, 'rust'] }], [1.3, 'B', { kijk: 'omhoog', voel: ['denk', 1.4], doe: ['denk', 2.4, 'rust'] }], [2.7, 'B', { kijk: 'ander' }], [3.4, 'B', { voel: ['saai', 2.2] }], [4.5, 'A', { kijk: 'ander', doe: ['schouders', 1.2, 'rust'] }], [5.3, 'B', { kijk: 'bezoek', doe: ['wijs', 1.6, 'rust'], voel: ['blij', 1.2] }]],
  geheim: [[0, 'A', { kijk: 'ander', doe: ['fluister', 2.6, 'rust', 'ander'] }], [.5, 'B', { kijk: [.35, .05, .2], doe: ['oor', 2.4, 'rust', 'ander'] }], [2.1, 'B', { kijk: 'bezoek', voel: ['schrik', .8] }], [3.0, 'B', { kijk: 'ander', voel: ['lach', 1.9], doe: ['giechel', 1.9, 'gewicht'] }], [3.5, 'A', { kijk: 'bezoek', voel: ['lach', 1.5] }], [4.9, 'A', { kijk: 'weg', voel: ['fluit', 1.1] }]],
  zwaaien: [[0, 'A', { kijk: 'bezoek', voel: ['blij', 2], doe: ['zwaai', 2.3, 'heupen'] }], [1.0, 'B', { kijk: 'ander' }], [1.9, 'B', { kijk: 'bezoek', voel: ['blij', 1.8], doe: ['zwaai', 2.4, 'rust'] }], [2.7, 'A', { kijk: 'ander', voel: ['schrik', .7] }], [3.4, 'A', { kijk: 'bezoek', voel: ['trots', 2], doe: ['juich', 1.8, 'gewicht'] }], [4.3, 'B', { kijk: 'ander', voel: ['rol', 1.2] }]]
};
Object.assign(SKETCH, {
  battle: [[0, 'A', { kijk: 'ander', voel: ['trots', 2.4] }], [.5, 'A', { doe: ['disco', 3, 'heupen'] }], [1.0, 'B', { kijk: 'ander', voel: ['saai', 1.6] }], [2.5, 'A', {}], [3.4, 'A', {}], [3.6, 'B', { kijk: 'bezoek', voel: ['trots', 2.4], doe: ['robot', 3.4, 'heupen'] }], [4.4, 'A', { kijk: 'ander', voel: ['schrik', .9] }], [5.9, 'B', {}], [6.9, 'B', { kijk: 'ander' }], [7.1, 'A', { voel: ['lach', 1.5], doe: ['klap', 1.6, 'gewicht'] }]],
  band: [[0, 'A', { kijk: 'bezoek', voel: ['trots', 3], doe: ['gitaar', 5.4, 'buig'] }], [.9, 'B', { kijk: 'ander', voel: ['verward', .9] }], [1.7, 'B', { kijk: [.2, -.15, .1], doe: ['drum', 4, 'gewicht'], voel: ['blij', 1.8] }], [2.6, 'A', { kijk: 'ander' }], [3.4, 'A', {}], [4.2, 'B', { voel: ['lach', 1.4] }], [5.6, 'A', { kijk: 'bezoek' }], [6.2, 'B', { kijk: 'bezoek' }]],
  boksen: [[0, 'A', { kijk: 'ander', doe: ['boks', 3.4, 'heupen'], voel: ['boos', 2.2] }], [.8, 'B', { kijk: 'ander', voel: ['schrik', .9], doe: ['stop', 1.5, 'boks', 'ander'] }], [2.2, 'B', { voel: ['boos', 1.2] }], [2.9, 'A', {}], [3.7, 'A', { voel: ['lach', 1.5] }], [4.1, 'B', { doe: ['giechel', 1.4, 'rust'], voel: ['lach', 1.4] }], [4.6, 'A', { kijk: 'bezoek' }]],
  golfje: [[0, 'A', { kijk: 'ander', doe: ['golf', 2.4, 'rust', 'ander'], voel: ['blij', 1.4] }], [1.2, 'B', { kijk: 'ander' }], [1.5, 'B', { doe: ['golf', 2.6, 'gewicht'], voel: ['blij', 1.6] }], [3.2, 'B', { kijk: 'bezoek' }], [3.8, 'A', { doe: ['juich', 1.5, 'gewicht'] }], [4.2, 'B', { voel: ['duizel', 1.8] }], [5.4, 'A', { kijk: 'ander', voel: ['lach', 1.3] }]],
  heupstoot: [[0, 'A', { kijk: 'bezoek' }], [.9, 'A', { kijk: 'ander' }], [1.3, 'B', { voel: ['schrik', .9], schok: .7, doe: ['opvang', .9, 'heupen'] }], [1.6, 'A', { voel: ['fluit', 1.4], kijk: 'weg' }], [2.7, 'B', { kijk: 'ander', voel: ['boos', 1.1] }], [3.5, 'B', {}], [3.9, 'A', { voel: ['schrik', .9], schok: .7, doe: ['opvang', .9, 'gewicht'], kijk: 'ander' }], [4.6, 'B', { voel: ['trots', 1.6], kijk: 'bezoek' }], [5.4, 'A', { voel: ['lach', 1.3] }]]
});
const FLIRT = {
  wals: [[0, 'A', { kijk: 'ander', voel: ['flirt', 1.6], doe: ['buig', 1.2, 'rust'] }], [1.3, 'B', { kijk: 'ander', voel: ['betrapt', 1.4] }], [1.9, 'B', { voel: ['verliefd', 2.2] }], [2.8, 'A', { voel: ['verliefd', 2] }], [3.3, 'A', { doe: ['dans', 2.6, 'gewicht'], kijk: [.6, .05, .15] }], [3.5, 'B', { doe: ['dans', 2.7, 'giechel'], kijk: [.6, -.1, -.15] }], [6.0, 'A', { kijk: 'bezoek', voel: ['trots', 1.3] }], [6.3, 'B', {}]],
  knipoog: [[0, 'A', { kijk: 'ander', voel: ['flirt', 2.4], doe: ['heupen', 2.4, 'gewicht'] }], [1.1, 'B', { kijk: 'ander' }], [1.7, 'B', { kijk: 'omlaag', voel: ['betrapt', 2.2], doe: ['giechel', 1.8, 'rust'] }], [2.6, 'A', { kijk: 'bezoek', voel: ['trots', 1.6], doe: ['heupen', 1.6, 'rust'] }], [3.9, 'B', { kijk: 'ander', voel: ['flirt', 1.6] }], [4.8, 'A', { kijk: 'ander', voel: ['betrapt', 1.3], schok: .4 }]],
  handkus: [[0, 'A', { kijk: 'bezoek' }], [.5, 'A', { kijk: 'ander', voel: ['kus', 2], doe: ['kus', 2, 'gewicht', 'ander'] }], [1.0, 'B', { kijk: 'ander' }], [1.8, 'B', { voel: ['verliefd', 2.4], doe: ['hart', 2.2, 'rust'], schok: .3 }], [2.7, 'B', { kijk: [.5, .2, .2] }], [3.4, 'A', { kijk: 'omlaag', voel: ['betrapt', 1.4] }], [4.5, 'B', { kijk: 'bezoek', voel: ['blij', 1.2] }]],
  stiekem: [[0, 'A', { kijk: 'ander', voel: ['verliefd', 2.3] }], [1.5, 'B', { kijk: 'ander', voel: ['verward', .8] }], [1.65, 'A', { kijk: 'omhoog', voel: ['fluit', 1.4], doe: ['knop', 1.6, 'rust'] }], [2.9, 'B', { kijk: 'bezoek' }], [3.4, 'B', { kijk: [.75, 0, .14], voel: ['verliefd', 2] }], [4.6, 'A', { kijk: 'ander' }], [5.0, 'B', { kijk: 'weg', voel: ['betrapt', 1.5] }], [5.2, 'A', { voel: ['blij', 1.2] }]]
};
// Echt contact. bij: loop tot zo dichtbij (afstand tussen de lijven), samen: allebei, terug: weer naar je eigen plek,
// raak: raak de ander aan, been: beweging met een been, naar: draai naar elkaar toe. Hoe de ander reageert, staat in voelt().
Object.assign(SKETCH, {
  zoeken: [[0, 'A', { kijk: [-.9, .15], voel: ['denk', 1.4] }], [.9, 'B', { kijk: [.5, .3, .1] }], [1.6, 'A', { kijk: [-.2, -.3] }], [2.4, 'A', { kijk: 'bezoek', voel: ['schrik', 1], schok: .5, doe: ['verbaasd', .8, 'rust'] }], [2.6, 'B', { kijk: 'weg' }], [3.3, 'A', { kijk: 'ander', bij: 1.38 }], [4.2, 'A', { raak: ['tik', 1.5] }], [6.0, 'A', { kijk: 'bezoek', doe: ['wijs', 1.7, 'rust'] }], [6.4, 'B', { kijk: 'bezoek', voel: ['schrik', .8], schok: .4 }], [7.3, 'B', { voel: ['blij', 1.4], doe: ['zwaai', 1.7, 'rust'] }], [8.4, 'A', { terug: 1 }]],
  vijfmis: [[0, 'A', { kijk: 'ander', voel: ['blij', 1.4], samen: 1.56 }], [.9, 'A', { doe: ['vijf', 1.6, 'gewicht', 'ander'] }], [1.7, 'B', { kijk: 'weg', voel: ['fluit', 1.3] }], [2.7, 'A', { kijk: 'omlaag', voel: ['sip', 1.4] }], [3.5, 'B', { kijk: 'ander', voel: ['betrapt', .9] }], [4.2, 'A', { kijk: 'ander', raak: ['vijf', 1.5], voel: ['blij', 1.2] }], [4.2, 'B', { raak: ['vijf', 1.5], voel: ['blij', 1.2] }], [5.9, 'A', {}], [6.2, 'B', { terug: 1, kijk: 'bezoek' }]],
  inslapen: [[0, 'A', { kijk: [0, -.3, .1], voel: ['moe', 5.2], doe: ['slaap', 5.2, 'rust'] }], [1.4, 'B', { kijk: 'ander' }], [2.2, 'B', { kijk: 'bezoek', voel: ['denk', 1] }], [2.9, 'B', { kijk: 'ander', bij: 1.38 }], [4.0, 'B', { raak: ['tik', 1.2] }], [5.0, 'A', { kijk: 'bezoek', voel: ['schrik', .9], schok: 1, doe: ['verbaasd', .9, 'gewicht'] }], [5.7, 'B', { voel: ['lach', 1.5], doe: ['giechel', 1.5, 'rust'] }], [6.4, 'A', { kijk: 'ander', voel: ['boos', 1.1] }], [7.2, 'B', { terug: 1 }]],
  storing: [[0, 'A', { kijk: [0, .1], voel: ['duizel', 4.2], schok: 1 }], [.6, 'A', { kijk: [.5, .2, .16], schok: .8 }], [.9, 'B', { kijk: 'ander', voel: ['schrik', .8] }], [1.3, 'A', { kijk: [-.5, -.1, -.16], schok: .8 }], [1.6, 'B', { bij: 1.44 }], [2.0, 'A', { kijk: [.3, .25, .1] }], [2.6, 'B', { raak: ['klop', 1.4] }], [3.9, 'A', { kijk: 'bezoek', schok: 1, voel: ['blij', 1.4], doe: ['duim', 1.6, 'rust'] }], [4.5, 'B', { kijk: 'bezoek', voel: ['trots', 1.6] }], [5.6, 'B', { terug: 1 }]],
  boksje: [[0, 'A', { kijk: 'ander', samen: 1.52, voel: ['trots', 1.6] }], [.9, 'A', { raak: ['boks', 1.6] }], [.9, 'B', { kijk: 'ander', raak: ['boks', 1.6], voel: ['blij', 1.4] }], [2.9, 'A', { kijk: 'bezoek', doe: ['heupen', 1.6, 'rust'] }], [3.2, 'B', { kijk: 'bezoek', doe: ['gewicht', 1.6, 'heupen'] }], [4.6, 'A', { terug: 1 }]],
  elleboog: [[0, 'A', { kijk: 'bezoek', voel: ['fluit', 1.2], bij: 1.24 }], [1.4, 'A', { doe: ['elleboog', 1.5, 'rust', 'ander'], voel: ['flirt', 1.6] }], [3.1, 'B', { doe: ['elleboog', 1.3, 'rust', 'ander'], voel: ['lach', 1.4] }], [4.6, 'A', { kijk: 'bezoek', terug: 1, voel: ['lach', 1.4] }]],
  duwtje: [[0, 'A', { kijk: 'ander', bij: 1.34, voel: ['trots', 1.5] }], [1.3, 'A', { raak: ['duw', 1.2] }], [3.0, 'B', { kijk: 'ander', voel: ['boos', 1.3], bij: 1.34, doe: ['heupen', 1, 'rust'] }], [4.2, 'B', { raak: ['duw', 1.2] }], [5.8, 'A', { voel: ['lach', 1.5], doe: ['giechel', 1.5, 'gewicht'] }], [6.6, 'B', { voel: ['lach', 1.2], terug: 1 }]],
  heupstoot: [[0, 'A', { kijk: 'bezoek', bij: 1.18, voel: ['fluit', 1.4] }], [1.4, 'A', { kijk: 'ander', doe: ['heupstoot', .75, 'gewicht', 'ander'] }], [3.0, 'B', { kijk: 'ander', bij: 1.18, voel: ['flirt', 1] }], [4.0, 'B', { doe: ['heupstoot', .75, 'gewicht', 'ander'] }], [5.4, 'A', { terug: 1, voel: ['lach', 1.4] }]],
  zappen: [[0, 'A', { kijk: 'bezoek', voel: ['', 0], doe: ['knop', 6.3, 'gewicht'] }], [.8, 'B', { kijk: 'ander' }], [1.9, 'B', { voel: ['schrik', .8], schok: .3 }], [3.0, 'B', { voel: ['lach', 2.2], doe: ['giechel', 2, 'rust'] }], [5.2, 'B', { kijk: 'bezoek', voel: ['rol', 1.2] }], [6.6, 'A', { kijk: 'ander', voel: ['betrapt', 1.5] }], [7.8, 'A', { kijk: 'bezoek', voel: ['fluit', 1.1] }]],
});
Object.assign(FLIRT, {
  omarmen: [[0, 'A', { kijk: 'ander', bij: 1.04, voel: ['flirt', 1.6] }], [1.2, 'A', { kijk: 'bezoek', raak: ['omarm', 4.2] }], [3.3, 'B', { kijk: 'bezoek', voel: ['blij', 1.6], doe: ['zwaai', 1.7, 'rust'] }], [5.6, 'A', { kijk: 'ander', voel: ['blij', 1.2] }], [6.4, 'B', { terug: 1 }], [6.7, 'A', { terug: 1 }]],
  schuifelen: [[0, 'A', { kijk: 'ander', doe: ['buig', 1.1, 'rust'], voel: ['flirt', 1.4] }], [1.2, 'B', { kijk: 'ander', voel: ['betrapt', 1.2] }], [1.7, 'A', { samen: 1.04, naar: 1 }], [1.7, 'B', { naar: 1 }], [2.7, 'A', { raak: ['dans', 5.4], voel: ['verliefd', 3] }], [2.9, 'B', { raak: ['dans', 5.2], voel: ['verliefd', 3] }], [8.4, 'A', { naar: 0, terug: 1, kijk: 'bezoek' }], [8.6, 'B', { naar: 0, terug: 1, voel: ['betrapt', 1.5] }]],
  aaien: [[0, 'A', { kijk: 'ander', bij: 1.44, voel: ['flirt', 1.6] }], [1.2, 'A', { raak: ['wang', 2.2] }], [4.0, 'B', { kijk: [.6, .1, .2], voel: ['verliefd', 1.8] }], [4.6, 'A', { kijk: 'bezoek', voel: ['trots', 1.4], terug: 1 }]],
  schouder: [[0, 'A', { kijk: 'ander', bij: 1.34 }], [1.1, 'A', { raak: ['schouder', 2.8], voel: ['flirt', 1.8] }], [3.2, 'B', { kijk: 'ander', voel: ['verliefd', 1.6] }], [4.6, 'A', { terug: 1, voel: ['betrapt', 1.4], kijk: 'omlaag' }]]
});
export const SKETCHES = { ...SKETCH, ...FLIRT };
const R = (a, b) => a + Math.random() * (b - a), kies = l => l[Math.random() * l.length | 0], schud = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
// Karakter van hun hoofd. Zij is snel en springerig, hij is trager, zwaarder en schiet door.
const AARD = { zij: { veer: 95, demp: 15.5, wacht: [.45, 1.7], scheef: .2, ver: .75 }, hij: { veer: 44, demp: 8.2, wacht: [1.1, 2.9], scheef: .11, ver: .6 } };

// wanneer is welke dans voor het laatst gedaan, ook na opnieuw laden
let dansTijd; const gedanst = () => { if (!dansTijd) { try { dansTijd = JSON.parse(sessionStorage.getItem('buis-dansen')); } catch {} dansTijd ||= {}; } return dansTijd; };

export class Duo {
  constructor(zij, hij, zacht, binnen) {
    Object.assign(this, { p: { zij, hij }, zacht, rij: [], pauze: .9, straks: [], zak: [], flirtZak: [], nr: 0 }); for (const n in this.p) Object.assign(this.p[n], { aard: AARD[n], warm: .2, blikT: R(.1, .9), ruisF: R(0, 9) });
    this.plaats(); if (binnen && !zacht) this.binnen(); this.opMaat = () => { const k = this.komt; if (k && innerWidth > 60 && Math.abs(innerWidth - this.w) < 20) { this.later = 1; return; } this.plaats(); if (k && innerWidth > 60) this.binnen(); }; // verandert het venster tijdens het binnenlopen, dan komen ze alsnog binnenlopen addEventListener('resize', this.opMaat);
  }
  // Eén keer, bij binnenkomst: zij loopt van links het beeld in, hij van rechts, en dan pas begint de rest.
  binnen() {
    const { zij, hij } = this.p, buiten = innerWidth / 2 / this.u + .45, snel = Math.min(3, Math.max(2.2, (buiten - this.d) / 1.7)); this.komt = {};
    for (const [n, b, r, na, v_] of [['zij', zij, 1, 0, 1], ['hij', hij, -1, .15, .97]]) { const v = snel * v_; b.plek.position.x = -r * buiten; b.naarN = r * 1.25; b.vrijuit = true; b.kijk = [r * 1.05, .02]; b.blikT = 9; this.komt[n] = { r, na, v, t: 0 }; }
    this.pauze = 9; zij.tn.breed = Math.min(6.5, buiten + .6);
  }
  loopIn(dt) {
    for (const [n, k] of Object.entries(this.komt)) {
      const b = this.p[n]; k.t += dt; b.leun = 0; if (k.t > k.na && !k.weg) { k.weg = 1; b.loop(-k.r * this.d, k.v); } if (!k.weg) continue;
      const rest = Math.abs(b.plek.position.x + k.r * this.d); if (rest < .8 && !k.kijkt) { k.kijkt = 1; b.kijk = this.hoek(n, 'bezoek'); }
      if (!b.lp) { b.vrijuit = false; b.blikT = 1; b.mood(GEZICHT[n].blij || '', 1.2); delete this.komt[n]; }
    }
    if (!Object.keys(this.komt).length) { this.komt = null; this.p.zij.tn.breed = 0; this.pauze = 1.1; if (this.later) { this.later = 0; this.plaats(); } }
  }
  // Schaal en plek van beide: van antenne tot schoenen in beeld, naast elkaar, op een telefoon dichter bij elkaar.
  plaats() {
    const w = innerWidth, h = innerHeight; if (w < 60 || h < 60) return; this.w = w; const staand = w / h < .75, laag = h < 480, kop = staand ? .15 : laag ? .13 : .155, voet = staand ? .845 : laag ? .97 : .865, HOOG = 4.42, u = Math.min(h * (voet - kop) / HOOG, w / 3.7), dx = Math.min(w * .27, u * 1.16), st = document.documentElement, onder = staand ? Math.min(h * voet, h * .5 + u * 2.5) : h * voet; this.d = dx / u; this.u = u;
    st.classList.toggle('staand', staand); st.style.setProperty('--top', onder - u * HOOG + 'px'); st.style.setProperty('--voet', onder + 'px'); st.style.setProperty('--dx', dx + 'px'); const y = VLOER + (onder / h - .5) * h / u;
    this.komt = null; this.p.zij.tn.breed = 0; this.p.zij.tn.leider = this.p.zij; for (const [n, b] of Object.entries(this.p)) { b.duo = { t: h / u, x: 0, y }; b.plek.position.x = (n === 'zij' ? -1 : 1) * this.d; b.lp = null; b.vrijuit = false; b.glMax = Math.min(.5, Math.max(.12, w / 2 / u - this.d - .52)); b.benen.klaar = false; b.camera(1); }
  }
  // Van woord naar hoek. Elke keer net iets anders, zodat niets twee keer hetzelfde is.
  hoek(n, k) {
    const r = n === 'zij' ? 1 : -1, ver = this.d < .7 ? .74 : .9, v = Array.isArray(k) ? [k[0] * (Math.abs(k[0]) > .75 ? ver : 1), k[1], k[2] || 0] : { ander: [ver, R(-.05, .06), R(-.08, .08)], bezoek: [R(-.07, .09), R(-.04, .06), R(-.09, .09)], weg: [-R(.45, .75), R(-.05, .3), R(-.12, .12)], omlaag: [-R(.1, .3), -R(.24, .34), R(.05, .18)], omhoog: [R(-.35, .3), R(.26, .36), R(-.14, .14)] }[k];
    return [v[0] * r, v[1], v[2] * r];
  }
  zet(n, a) {
    const b = this.p[n], r = n === 'zij' ? 1 : -1; if (a.kijk) { b.kijk = this.hoek(n, a.kijk); b.blikT = R(1.6, 2.6); b.laatst = a.kijk; }
    if (a.voel) b.mood(GEZICHT[n][a.voel[0]] || '', a.voel[1]); if (this.zacht) return;
    if (a.schok) { b.glitch = Math.max(b.glitch, a.schok * .7); b.tv?.prik(); b.tv?.prik(); }
    // stap: 1 = bijna tegen de ander aan, min = van de ander af. buk, hop en draai bewegen het hele lijf.
    // stap: 1 = bijna tegen de ander aan, min = van de ander af. hop en draai bewegen het hele lijf.
    const o = this.p[n === 'zij' ? 'hij' : 'zij'], X = c => c.plek.position.x + (c.stapDoel || 0);
    if ('stap' in a) b.stapDoel = r * (a.stap > 0 ? a.stap * Math.max(.05, this.d - .52) * .82 : a.stap * Math.min(.42, this.d * .38)); if (a.hop) b.hop(a.hop); if (a.draai) b.rondje(a.draai);
    if ((a.bij || a.samen) && !/omarmen|heupstoot|elleboog|voetje|schuifelen/.test(this.naam)) { b.zijV = .42; b.zijT = 1.9; o.zijV = a.samen ? .42 : .22; o.zijT = 1.9; }
    if (a.bij) { const g = Math.max(0, r * (X(o) - X(b)) - a.bij), w = g > .3 ? .32 * g : 0; o.stapDoel = (o.stapDoel || 0) - r * w; b.stapDoel = X(o) - r * a.bij - b.plek.position.x; } if (a.samen) for (const [c, k] of [[b, r], [o, -r]]) c.stapDoel = -k * a.samen / 2 - c.plek.position.x; if (a.terug) { b.stapDoel = 0; b.lijf.los(); }
    if ('naar' in a) b.toe = a.naar; if (a.been) b.been(a.been[0], a.been[1], a.been[2] === 'ander' ? (r > 0 ? 'r' : 'l') : undefined); if (a.raak) this.raak(n, ...a.raak);
    if (a.doe) { const [g, s, d = 'rust', k] = a.doe; if (g === 'vijf') b.lijf.vijf(Math.max(.5, this.d - (Math.abs(this.p.zij.stapX || 0) + Math.abs(this.p.hij.stapX || 0)) / 2)); b.doe(g, s, d, k === 'ander' ? r < 0 : r > 0); }
  }
  // Samen dansen. De passen staan per dans in de map dansen, en hoogstensElke bewaakt dat het bijzonder blijft.
  danstijd() { if (this.zacht || (this.klok || 0) < 22 || this.p.zij.mobielK) return null; const nu = Date.now() / 1000; return kies(Object.values(DANS).filter(d => nu - (gedanst()[d.naam] || 0) >= d.hoogstensElke)); }
  dans(d) {
    { const g = gedanst(); g[d.naam] = Date.now() / 1000; try { sessionStorage.setItem('buis-dansen', JSON.stringify(g)); } catch {} } this.naam = 'dans:' + d.naam; this.rij = []; this.pauze = 0; this.t = 0; this.dansers = Object.entries(this.p).map(([n, b]) => { b.toe = 0; b.zijT = 0; b.stapDoel = 0; b.lijf.los(); b.kijk = this.hoek(n, 'bezoek'); return [n, new Danser(b, n, d)]; });
  }
  danst(dt) {
    this.t += dt; let klaar = 0;
    for (const [n, x] of this.dansers) { const b = x.b, nu = x.stap(dt); b.blikT = 1; b.stapDoel = 0; if (nu === false) { klaar++; continue; } for (const q of nu) { if (q.kijk) b.kijk = this.hoek(n, q.kijk); if (q.voel) b.mood(GEZICHT[n][q.voel] || '', q.gniffel || 1.6); } }
    if (!klaar) return; const d = this.dansers[0][1].dans; this.stopDans(); this.pauze = 2.6; for (const [n, b] of Object.entries(this.p)) { const s = d.rollen?.[n]?.slot; if (!s) continue; if (s.kijk) b.kijk = this.hoek(n, s.kijk); if (s.voel) b.mood(GEZICHT[n][s.voel] || '', 2); if (s.doe) b.doe(s.doe, 1.9, 'gewicht'); b.blikT = 2.2; }
  }
  stopDans() { for (const [, x] of this.dansers || []) x.stop(); this.dansers = null; }
  speel(naam, A = kies(['zij', 'hij'])) {
    this.stopDans(); if (DANS[naam]) return this.dans(DANS[naam]);
    if (naam === 'zappen') A = 'hij'; this.wachtT = 0;
    const B = A === 'zij' ? 'hij' : 'zij', f = R(.9, 1.14); for (const b of [this.p.zij, this.p.hij]) { b.toe = 0; b.lijf.los(); } this.naam = naam; this.t = 0; this.rij = SKETCHES[naam].map(([t, w, a]) => [Math.max(0, t * f + R(-.05, .09)), w === 'A' ? A : B, a]).sort((a, b) => a[0] - b[0]); this.eind = this.rij.at(-1)[0] + R(1.3, 2);
  }
  volgende() { // om de drie of vier sketches wordt er geflirt
    const nr = this.nr++; if (!nr) return 'gluren'; const dans = this.danstijd(); if (dans) return dans.naam; if (nr === (this.flirtOp ??= 2)) { this.flirtOp = nr + kies([3, 4]); if (!this.flirtZak.length) this.flirtZak = schud(Object.keys(FLIRT)); return this.flirtZak.pop(); }
    if (!this.zak.length) this.zak = schud(Object.keys(SKETCH).filter(x => x !== this.naam)); return this.zak.pop();
  }
  // Raak de ander echt aan. De hand zoekt elke tel de plek op het lijf van de ander op, ook als die beweegt.
  raak(n, soort, sec) {
    if (this.zacht && soort === 'duw') return; const b = this.p[n], o = this.p[n === 'zij' ? 'hij' : 'zij'], r = n === 'zij' ? 1 : -1, na = r > 0 ? 'r' : 'l', L = b.lijf, v = (x, y, z) => new T.Vector3(x, y, z).normalize(), Q = new T.Vector3(), H = o.lijf.huid, bijna = r > 0 ? 'l' : 'r', maat = L.maat, midden = (y, z) => new T.Vector3((b.root.getWorldPosition(new T.Vector3()).x + o.root.getWorldPosition(Q).x) / 2, y, z), S = Math.sin; b.raakt = soort;
    const zacht = (t, a, c) => { const u = Math.min(1, Math.max(0, (t - a) / (c - a))); return u * u * (3 - 2 * u); };
    const zij_ = { boks: [.45, .45], vijf: [.40, .40], duw: [.45, .15], schouder: [.30, .10], wang: [.42, .15], tik: [.35, .05], klop: [.40, .05] }[soort]; if (zij_) { b.zijV = zij_[0]; b.zijT = sec + .35; if (!(o.zijT > sec)) { o.zijV = zij_[1]; o.zijT = sec + .35; } } if (soort === 'duw') { L.doe('duwen', sec + .4, 'rust', false); this.straks.push({ t: .42, f: () => {} }); }
    // de hand komt recht op het oppervlak af (los = afstand), ligt daar precies op, en gaat er ook weer recht vanaf
    const los = t => .20 * (1 - zacht(t, .22, .55)) + .20 * zacht(t, sec - .42, sec - .06), wang = (y, z) => { const K = o.lijf.kasten[0], q = new T.Vector3(-r * (K.h.x + K.c.x * 0 + (K.r || 0)), y, z); o.head.localToWorld(q); return [q, new T.Vector3(-r, 0, 0).transformDirection(o.head.matrixWorld)]; };
    const M = {
      tik: [t => { const [q, m] = H.plek('schouder', bijna); return { q: q.addScaledVector(m, los(t) * .6 + .09 * Math.pow(Math.abs(S(Math.max(0, t - .45) * 6.2)), .8)), h: m.clone().negate().add(v(r * .8, -.1, -.3)).normalize(), p: v(-r * .1, -.95, .25), maat: maat.wijs }; }, 'wijs', [.35, -.92, .1]],
      klop: [t => { const [q, m] = wang(-.05, .44); return { q: q.addScaledVector(m, los(t) * .6 + .13 * Math.pow(Math.abs(S(Math.max(0, t - .45) * 5.6)), .8)), h: v(r * .15, .97, .05), p: m.clone().negate(), maat: maat.vlak }; }, 'plat', [.45, -.88, .1]],
      wang: [t => { const [q, m] = wang(-.22 + S(t * 2.6) * .10, .42 + S(t * 1.3) * .06); return { q: q.addScaledVector(m, los(t)), h: v(r * .15, .95, -.10), p: m.clone().negate(), maat: maat.palm }; }, 'dicht', [.40, -.90, .1]],
      schouder: [t => { const [q, m] = H.plek('schouder', bijna); return { q: q.addScaledVector(m, los(t)), h: ((x) => x.addScaledVector(m, -x.dot(m)).normalize())(v(r * .62, 0, -.74)), p: m.clone().negate(), maat: maat.palm }; }, 'leg', [.35, -.92, .05]],
      omarm: [t => { const [q, m] = H.plek('rug', bijna), g = 1 - zacht(t, .25, .85) * (1 - zacht(t, sec - .75, sec - .15)); q.addScaledVector(m, .22 * g); q.x -= r * .42 * g; return { q, h: v(r * .95, .12, .10), p: m.clone().negate(), maat: maat.palm }; }, 'dicht', [.35, -.70, -.60]],
      duw: [t => { const [q, m] = H.plek('arm', bijna), ver = .26 * (1 - zacht(t, .40, .56)) + .24 * zacht(t, .82, 1.10); return { q: q.addScaledVector(m, ver), h: v(r * .25, .95, .10), p: m.clone().negate(), maat: maat.vlak }; }, 'plat', [.30, -.92, -.25]],
      vijf: [t => { const g = t < .62 ? .05 + .22 * zacht(t, .05, .40) * (1 - zacht(t, .44, .62)) - .05 * zacht(t, .5, .62) : .20 * zacht(t, .80, 1.2), q = midden(.80, .30); q.x -= r * g; return { q, h: v(r * (.10 - g * .6), 1, 0), p: v(r, .02, 0), maat: maat.vlak }; }, 'plat', [.45, -.88, .15]],
      boks: [t => { const g = t < .8 ? .24 * (1 - zacht(t, .45, .8)) : .20 * zacht(t, .98, 1.4), q = midden(.36 - g * .3, .30); q.x -= r * g; return { q, h: v(r, .04, 0), p: v(0, -1, 0), maat: maat.vuist }; }, 'vuist', [.30, -.95, -.10]]
    };
    if (soort === 'dans') { for (const k of 'rl') { const kk = k === 'r' ? 'l' : 'r', z = (k === 'r') === (r > 0) ? -1 : 1; L.reik(k, t => { const [q, m] = H.plek(n === 'zij' ? 'schouder' : 'taille', kk); return { q: q.addScaledVector(m, los(t) * .8), h: n === 'zij' ? v(r * .80, .10, -z * .35) : v(r * .86, .10, -z * .30), p: m.clone().negate(), maat: maat.palm }; }, sec, n === 'zij' ? 'leg' : 'dicht', [.75, -.65, 0]); } b.dansT = sec; return; }
    const [doel, vorm, e] = M[soort]; const re = L.reik(na, doel, sec, vorm, e); re.in = .42;
  }
  // Iemand voelt iets. Eerst reageert het lijf, een tel later pas het hoofd en het gezicht, zoals bij mensen.
  voelt(n, soort, deel, hard) {
    const b = this.p[n], o = this.p[n === 'zij' ? 'hij' : 'zij'], r = b.root.position.x + b.plek.position.x >= o.root.position.x + o.plek.position.x ? 1 : -1; if (b.voelT > 0) return; b.voelT = soort === 'tik' || soort === 'klop' ? .32 : .9; this.gevoeld = [n, soort, deel];
    const K = { tik: .42, klop: .7, duw: 1.5, vijf: .5, boks: .4, schouder: .28, omarm: .22, wang: .16, dans: .05, voetje: .12, bots: Math.min(2, .5 + hard * 1.1) }[soort] ?? .3; b.zetje(r, K, /heup|dij|scheen|voet/.test(deel)); if (soort === 'klop' || /^tv/.test(deel)) { b.tv?.prik(); b.tv?.prik(); if (soort !== 'wang') b.glitch = Math.max(b.glitch, .5); }
    const lief = /schouder|omarm|wang|dans|voetje/.test(soort), warm = b.warm = Math.max(-1, Math.min(1, b.warm + (lief ? .3 : soort === 'duw' ? -.5 : soort === 'bots' ? -.12 : .1)));
    if (soort === 'duw' || (soort === 'bots' && hard > .5)) { b.stapDoel = (b.stapDoel || 0) + r * (soort === 'duw' ? .30 : 0); b.doe('opvang', soort === 'duw' ? 1.1 : .6, 'gewicht'); }
    const omlaag = /voet|scheen/.test(deel) ? -.34 : /heup|dij|hand/.test(deel) ? -.22 : /tv/.test(deel) ? .02 : -.10, G = soort === 'duw' ? 'schrik' : soort === 'bots' ? (hard > .8 ? 'schrik' : n === 'zij' ? 'rol' : 'betrapt') : soort === 'tik' ? 'verward' : soort === 'klop' ? 'boos' : lief ? (warm > .55 ? 'verliefd' : 'betrapt') : 'blij', ver = (n === 'zij' ? 1 : -1) * (this.d < .7 ? .74 : .9);
    this.straks.push({ t: n === 'zij' ? .13 : .21, f: () => { if (soort === 'dans') return; b.kijk = [ver * (/voet|heup|hand/.test(deel) ? .7 : 1), omlaag, R(-.08, .08)]; b.blikT = R(.7, 1.1); b.mood(GEZICHT[n][G], R(1, 1.6)); if (lief) b.lijf.R.op += .05;  } });
    if (soort === 'duw') this.straks.push({ t: .75, f: () => { b.mood(GEZICHT[n].boos, 1.1); b.kijk = [ver, .03, 0]; } });
  }
  // Te dicht op elkaar? Dan doet degene die het verst van zijn plek staat één rustige stap terug, in plaats van te schuifelen.
  ruimte(te) {
    if ((this.ruimteT || 0) > this.klok || this.komt) return; this.ruimteT = this.klok + 1.4; const { zij, hij } = this.p; if (zij.wandel || hij.wandel) return; const a = Math.abs(zij.stapX || 0) >= Math.abs(hij.stapX || 0) ? zij : hij; a.stapDoel = (a.stapDoel || 0) + (a === zij ? -1 : 1) * Math.min(.24, te + .05);
  }
  // Meet elke tel waar hun lijven elkaar raken.
  contact(dt) {
    const { zij, hij } = this.p; zij.lijf.huid2 = hij.lijf.huid; hij.lijf.huid2 = zij.lijf.huid; const Z = delen(zij, 'zij'), H = delen(hij, 'hij'), u = this._u ||= new T.Vector3(), nabij = Math.abs(zij.root.position.x + zij.plek.position.x - hij.root.position.x - hij.plek.position.x) < 2.4; zij.lijf.lijven = nabij ? Object.values(H) : null; hij.lijf.lijven = nabij ? Object.values(Z) : null; zij.lijf.kast2 = nabij ? hij : null; hij.lijf.kast2 = nabij ? zij : null; for (const b of [zij, hij]) b.voelT = (b.voelT || 0) - dt; if (!nabij) return;
    // lijven duwen elkaar opzij in plaats van door elkaar te gaan
    let diep = 0, deel = ''; const V_ = (zij.stapV + (zij.glV || 0)) - (hij.stapV + (hij.glV || 0)); for (const a in Z) if (/romp|heup|arm|dij/.test(a)) for (const c in H) if (/romp|heup|arm|dij/.test(c)) { const d = afstand(Z[a], H[c], u); if (d < diep) { diep = d; deel = a; } }
    const armen = (zij.lijf.reikt || hij.lijf.reikt) && /arm/.test(deel); if (diep < -.02 && !armen) { this.ruimte(-diep); const stoot = [zij, hij].map(b => /heupstoot|elleboog/.test(b.lijf.pose)), h = stoot[0] || stoot[1] ? .75 : Math.max(0, V_); if (!this.tegen && h > .28) { if (!stoot[0]) this.voelt('zij', 'bots', deel, h); if (!stoot[1]) this.voelt('hij', 'bots', deel, h); } this.tegen = true; } else if (diep >= 0) this.tegen = false;
    // handen en voeten op de ander
    for (const [n, b, M, o, O, on] of [['zij', zij, Z, hij, H, 'hij'], ['hij', hij, H, zij, Z, 'zij']]) {
      let raak = '', reik = null; for (const k of 'rl') { const re = b.lijf.reiken?.[k]; if (!re || re.T < .32) continue; reik = re; const h = M['hand' + k]; for (const c in O) if (afstand(h, O[c], u) < (b.raakt === 'duw' ? .07 : .035)) { raak = c; break; } if (!raak) { const q = u.copy(h.b), E = o.head.worldToLocal(q); for (const K of o.lijf.kasten) if (Math.hypot(...['x', 'y', 'z'].map(i => Math.max(0, Math.abs(E[i] - K.c[i]) - K.h[i] - K.r))) * .505 < h.r + .06) raak = 'tv'; } }
      if (!raak && b.benen.naam === 'voetje' && b.benen.T < b.benen.sec && afstand(M['voet' + (n === 'zij' ? 'r' : 'l')], O['voet' + (n === 'zij' ? 'l' : 'r')], u) < .06) raak = 'voet';
      const vaker = b.raakt === 'tik' || b.raakt === 'klop'; if (raak && (reik ? vaker ? !b.vast : !reik.gemeld : !b.vast)) this.voelt(on, raak === 'voet' ? 'voetje' : b.raakt, raak, 0); if (raak && reik) reik.gemeld = 1; b.vast = raak;
    }
  }
  // Ze weten hoe dichtbij de ander is: dichtbij draaien ze naar elkaar toe, leunen ze ernaartoe of juist weg, en kijken ze vaker.
  besef(dt) {
    const { zij, hij } = this.p, s = Math.abs(zij.head.matrixWorld.elements[12] - hij.head.matrixWorld.elements[12]), w = Math.min(1, Math.max(0, (1.75 - s) / .8)); this.nabij = w;
    for (const [n, b, r] of [['zij', zij, 1], ['hij', hij, -1]]) { b.warm += (.2 - b.warm) * dt * .06; const k = b.warm > 0 ? .02 + b.warm * .03 : b.warm * .04; b.leun = b.toe ? 0 : -r * k * w; b.zijT = (b.zijT || 0) - dt; b.naar = r * (b.toe ? 1.18 : b.zijT > 0 ? b.zijV : .12); if (b.zijT > 0) b.leun = 0; if (b.dansT > 0) { b.dansT -= dt; const q = Math.sin(this.klok * 2.1); b.leun = q * .07; b.kijk = [r * .12, .02, q * .06]; b.blikT = .3; } }
  }
  // Eigen hoofd, eigen gedachten: rondkijken, dubbele blik, scheef hoofd.
  blik(n, dt, los) {
    const b = this.p[n], k = b.aard; if ((b.blikT -= dt) > 0) return; b.blikT = R(...k.wacht) * (los ? 1 : 1.5); const nu = b.kijk || [0, 0, 0];
    if (!los) { b.kijk = [nu[0] + R(-.1, .1), nu[1] + R(-.07, .07), R(-k.scheef, k.scheef)]; return; } // tijdens een sketch alleen kleine tikjes
    if (b.dubbel) { b.kijk = b.dubbel; b.dubbel = null; return; }
    const x = Math.random(); if (x < .3 - (this.nabij || 0) * .15) b.kijk = this.hoek(n, 'bezoek'); else if (x < .5 + (this.nabij || 0) * .1) b.kijk = this.hoek(n, 'ander'); else if (x < .62) { b.dubbel = this.hoek(n, kies(['ander', 'bezoek'])); b.kijk = [-nu[0] * .5 + R(-.2, .2), R(-.1, .15), 0]; b.blikT = R(.22, .4); } else b.kijk = [R(-k.ver, k.ver), R(-.28, .3), R(-k.scheef, k.scheef)];
    if (b.lijf.reikt) return; if (Math.random() < .22) b.mood(GEZICHT[n][kies(n === 'zij' ? ['saai', 'fluit', 'flirt', 'trots', 'denk'] : ['saai', 'denk', 'fluit', 'verward', 'flirt'])], R(.9, 1.8)); if (this.zacht) return; const m = Math.random(); if (m < .5) b.doe(kies(['gewicht', 'heupen', 'uitleg', 'denk', 'strek', 'open', 'schouders']), R(1.2, 2.4), kies(['rust', 'gewicht']), Math.random() < .5); else if (m < .58 && n === 'hij') b.doe('knop', 3.4, 'rust');
  }
  tick(dt) {
    this.klok = (this.klok || 0) + dt; for (const q of this.straks) q.t -= dt; const nu = this.straks.filter(q => q.t <= 0); this.straks = this.straks.filter(q => q.t > 0); nu.forEach(q => q.f());
    const los = !this.rij.length && this.pauze > 0; if (this.pauze > 0) { this.pauze -= dt; if (this.pauze <= 0) this.speel(this.volgende()); } else if (this.dansers) this.danst(dt); else { const e = this.rij[0], ver = b => Math.abs((b.stapDoel || 0) - (b.stapX || 0)) > .14, x = e?.[2]; if (!(x && e[0] <= this.t + dt && (x.raak || /elleboog|heupstoot|vijf/.test(x.doe?.[0]) || x.been?.[0] === 'voetje') && (ver(this.p.zij) || ver(this.p.hij)) && (this.wachtT += dt) < 3)) this.t += dt; while (this.rij.length && this.rij[0][0] <= this.t) this.zet(...this.rij.shift().slice(1)); if (!this.rij.length && this.t >= this.eind) { this.pauze = R(.5, 1.7); for (const b of Object.values(this.p)) { b.stapDoel = 0; b.toe = 0; b.lijf.los(); } } }
    // elkaars televisie is ook hard: plek en breedte draaien en leunen mee
    const { zij, hij } = this.p, naast = (b, a, r) => { const N = b.lijf.naast ||= {}, e = a.head.matrixWorld.elements, br = Math.abs(e[0]) * .82 + Math.abs(e[4]) * .66 + Math.abs(e[8]) * .86, ho = Math.abs(e[1]) * .82 + Math.abs(e[5]) * .69 + Math.abs(e[9]) * .86; N.x = e[12]; N.hw = br + .01; N.o = e[13] - ho; N.b = e[13] + ho; b.lijf.smal = Math.abs(zij.root.position.x + zij.plek.position.x - hij.root.position.x - hij.plek.position.x) < 1.6 ? r : 0; }; naast(zij, hij, 1); naast(hij, zij, -1); // elkaars televisie is ook hard
    // de twee televisies botsen ook niet door elkaar: te dichtbij, dan schuiven ze zelf een stukje opzij
    const te = zij.lijf.naast.hw + hij.lijf.naast.hw + .015 - Math.abs(zij.lijf.naast.x - zij.head.matrixWorld.elements[12]); if (te > .02) this.ruimte(te);
    // en hun hoofd blijft binnen het scherm
    for (const [b, r] of [[zij, 1], [hij, -1]]) { const R_ = b.lijf.rand; if (!R_ || this.komt || b.lp) continue; const m = Math.max(0, R_.hw - .56), x = b.plek.position.x + (b.stapDoel || 0) - R_.cx; if (Math.abs(x) > m && Math.sign(x) === -r) b.stapDoel = -r * m + R_.cx - b.plek.position.x; }
    { const m = (zij.head.matrixWorld.elements[12] + hij.head.matrixWorld.elements[12]) / 2; zij.duo.x = m * .7; } // de camera loopt een stukje met ze mee
    this.contact(dt); this.besef(dt); if (this.komt) { this.loopIn(dt); zij.duo.x = 0; return; } this.blik('zij', dt, los); this.blik('hij', dt, los);
  }
  stop() { this.stopDans(); this.p.zij.tn.breed = 0; removeEventListener('resize', this.opMaat); for (const b of Object.values(this.p)) { b.kijk = b.aard = null; b.vrijuit = false; b.stapDoel = 0; b.toe = b.leun = b.naar = 0; b.delen = null; if (b.lijf) { b.lijf.los(); b.lijf.naast = b.lijf.lijven = b.lijf.kast2 = b.lijf.huid2 = null; b.lijf.smal = 0; } } }
}
