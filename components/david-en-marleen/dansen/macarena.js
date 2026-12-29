// DANS: Macarena
// Alleen gegevens, geen techniek. De speler staat in ../dans.js, de uitleg in LEESMIJ.md.
// Links en rechts zijn altijd die van de danser zelf, niet van de kijker.
export default {
  naam: 'macarena',
  titel: 'Macarena',
  bpm: 103,             // één tel is 60 / 103 = 0,583 seconde
  tellen: 16,           // één ronde duurt 9,32 seconden: 15 passen en tel 16 als rust
  rondes: 2,            // ronde 1 en daarna nog een keer
  aftellen: 2,          // tellen in de beginhouding, licht meebewegend
  hoogstensElke: 155,   // seconden: niet vaker dan één keer per 2 minuten en 35 seconden

  begin: { rechts: 'hangend', links: 'hangend', voeten: 'schouderbreed', knieen: 'licht gebogen' },

  // Per tel alleen wat er verandert. Wat niet genoemd wordt, blijft zoals het was.
  passen: [
    { tel: 1,  rechts: 'vooruit, palm omlaag' },
    { tel: 2,  links:  'vooruit, palm omlaag' },
    { tel: 3,  rechts: 'vooruit, palm omhoog' },
    { tel: 4,  links:  'vooruit, palm omhoog' },
    { tel: 5,  rechts: 'andere schouder' },
    { tel: 6,  links:  'andere schouder' },
    { tel: 7,  rechts: 'achterhoofd' },
    { tel: 8,  links:  'achterhoofd' },
    { tel: 9,  rechts: 'andere heup' },
    { tel: 10, links:  'andere heup' },
    { tel: 11, rechts: 'eigen heup' },
    { tel: 12, links:  'eigen heup' },
    { tel: 13, heupen: 'van rechts naar links' },
    { tel: 14, heupen: 'van links naar rechts' },
    { tel: 15, heupen: 'van rechts naar links' },
    { tel: 16, heupen: 'midden' }
  ],

  // Wie danst hoe. Zonder rol danst iemand de passen gewoon goed.
  rollen: {
    // Zij kent hem uit haar hoofd en danst door tot het einde.
    zij: {
      telaat: 0, slordig: 0, zwier: 1,
      blikken: [
        { ronde: 1, tel: 1, kijk: 'bezoek', voel: 'blij' },
        { ronde: 1, tel: 4, kijk: 'ander' },
        { ronde: 1, tel: 5.5, kijk: 'bezoek', voel: 'flirt' },
        { ronde: 1, tel: 8, kijk: 'ander', voel: 'lach', gniffel: 2.2 },
        { ronde: 1, tel: 11, kijk: 'bezoek', voel: 'blij' },
        { ronde: 1, tel: 14, kijk: 'ander', voel: 'lach', gniffel: 1.8 },
        { ronde: 2, tel: 1.5, kijk: 'bezoek', voel: 'trots' },
        { ronde: 2, tel: 6, kijk: 'ander', voel: 'lach', gniffel: 2 },
        { ronde: 2, tel: 9, kijk: 'bezoek', voel: 'blij' },
        { ronde: 2, tel: 13, kijk: 'ander', voel: 'flirt' },
        { ronde: 2, tel: 15, kijk: 'bezoek' }
      ],
      slot: { kijk: 'ander', voel: 'lach', doe: 'giechel' }
    },
    // Hij kent hem nog niet: loopt achter, kijkt af en verwart links en rechts. In ronde 2 gaat het al iets beter.
    hij: {
      telaat: [.50, .32], slordig: [.6, .3], zwier: 1.2,
      fouten: [
        { ronde: 1, tel: 1,  links: 'vooruit, palm omlaag' },
        { ronde: 1, tel: 2,  rechts: 'vooruit, palm omlaag' },
        { ronde: 1, tel: 3 },
        { ronde: 1, tel: 4,  rechts: 'vooruit, palm omhoog', links: 'vooruit, palm omhoog' },
        { ronde: 1, tel: 5,  links: 'andere schouder' },
        { ronde: 1, tel: 6 },
        { ronde: 1, tel: 7,  rechts: 'andere schouder' },
        { ronde: 1, tel: 8,  links: 'achterhoofd' },
        { ronde: 1, tel: 9,  links: 'andere heup' },
        { ronde: 1, tel: 10, rechts: 'andere heup' },
        { ronde: 1, tel: 11 },
        { ronde: 1, tel: 12, rechts: 'eigen heup', links: 'eigen heup' },
        { ronde: 1, tel: 13, heupen: 'van links naar rechts' },
        { ronde: 1, tel: 14, heupen: 'van rechts naar links' },
        { ronde: 1, tel: 15, heupen: 'van links naar rechts' },
        { ronde: 2, tel: 7 },
        { ronde: 2, tel: 8,  rechts: 'achterhoofd', links: 'achterhoofd' },
        { ronde: 2, tel: 14, heupen: 'van rechts naar links' }
      ],
      blikken: [
        { ronde: 1, tel: 1, kijk: 'ander', voel: 'verward' },
        { ronde: 1, tel: 3, kijk: 'omlaag', voel: 'denk' },
        { ronde: 1, tel: 5, kijk: 'ander', voel: 'schrik' },
        { ronde: 1, tel: 7.5, kijk: 'bezoek', voel: 'betrapt' },
        { ronde: 1, tel: 9, kijk: 'ander', voel: 'denk' },
        { ronde: 1, tel: 12, kijk: 'omlaag', voel: 'verward' },
        { ronde: 1, tel: 14, kijk: 'ander', voel: 'betrapt' },
        { ronde: 2, tel: 2, kijk: 'bezoek', voel: 'blij' },
        { ronde: 2, tel: 5, kijk: 'ander', voel: 'denk' },
        { ronde: 2, tel: 8, kijk: 'bezoek', voel: 'betrapt' },
        { ronde: 2, tel: 11, kijk: 'ander' },
        { ronde: 2, tel: 14, kijk: 'bezoek', voel: 'blij' }
      ],
      slot: { kijk: 'bezoek', voel: 'trots', doe: 'juich' }
    }
  }
};
