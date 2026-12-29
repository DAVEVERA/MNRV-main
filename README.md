# MNRV

**MNRV Development by Dave Vera**
*Less to worry about. More to celebrate.*

Website, dienstenarchitectuur en interactieve retro-omgeving van [mnrv.nl](https://mnrv.nl).

## Scripts

- `npm run build` — genereert alle dienstenpagina's, tekstversies en de AI-demonstratie
- `npm run build:services` — genereert dienstenpagina's, Markdown-versies en beide llms-bestanden
- `npm test` — draait de geautomatiseerde test- en securitysuite
- `npm run test:retro-browser` — draait de Playwright-browserchecks voor de retro-omgeving
- `npm run test:ai-browser` — controleert de demonstratie, rapportdownload, foutstatussen en responsive weergave
- `npm run check:ai -- --base-url https://mnrv.nl --output output/ai-report.json` — controleert de genoemde publicatie en schrijft een technische momentopname

De build schrijft de statische bestanden rechtstreeks naar hun publicatiepaden.
Vercel publiceert deze opgeslagen bestanden met een lege `buildCommand`;
de generatoren onder `scripts/` blijven uitgesloten via `.vercelignore`.
Voer daarom lokaal `npm run build` en de controles uit vóór een commit of release.

## Informatie voor AI-assistenten

`llms.txt` is de compacte inhoudsindex. `llms-full.txt` bundelt het bedrijfsprofiel,
het dienstenoverzicht en alle acht diensten. De Markdown-versies staan in
`assets/mnrv.md`, `diensten/index.md` en `diensten/<dienst>/index.md`.
Ze bevatten gewone UTF-8-tekst en werken zonder JavaScript, cookies of login.

De diensteninhoud komt voor HTML en Markdown uit dezelfde gegevens in
`scripts/generate-service-pages.mjs`. Het bedrijfsprofiel en de index staan ook
in die generator. Werk bij wijzigingen die bron bij, draai `npm run build:services`
en `npm test`, en neem de gegenereerde bestanden mee in de release. De tests
controleren of de opgeslagen bestanden overeenkomen met de generator.
Contactgegevens in het bedrijfsprofiel moeten overeenkomen met `assets/mnrv.html`.

De HTML-heads verwijzen naar de AI-index en, waar beschikbaar, de Markdown-versie.
Vercel-headers leveren het juiste teksttype, laten gewijzigde teksten opnieuw
valideren en verwijzen Markdown-versies naar hun canonieke HTML-pagina.
De sitemap blijft een overzicht van canonieke webpagina's; de tekstvarianten
worden via de AI-index en alternate-links ontdekt.

`robots.txt` laat openbare pagina's al toe voor onder meer `OAI-SearchBot`.
Er is geen aparte botgroep toegevoegd die de bestaande uitsluitingen zou
kunnen overschrijven. Zoektoegang en training zijn verschillende instellingen;
de bestaande crawlerpolicy is behouden. Robotsregels zijn geen toegangsbeveiliging.

`llms.txt` is een [open voorstel](https://llmstxt.org/), geen rankinggarantie.
[OpenAI beschrijft](https://developers.openai.com/api/docs/bots) hoe zoekcrawlers
worden toegelaten. [Google benadrukt](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
de bestaande SEO-basis en bruikbare, originele inhoud voor generatieve zoekfuncties.
De tekstbestanden geven geen certificeringen, klantresultaten of prijzen die
niet door de bestaande bronnen worden onderbouwd.

Na publicatie: controleer status 200, Content-Type, Link-headers en alle gelinkte
bestanden op het live domein. Controleer daarnaast crawlerverkeer en verwijzingen
in de beschikbare analytics en Search Console. Lokale tests bevestigen geen
indexering of vermelding in AI-antwoorden.

## Demonstratie voor klanten

`/ai/` laat zien hoe webpagina’s, Markdown en bronverwijzingen samenhangen.
Bezoekers kunnen de technische controle zelf uitvoeren en een JSON-rapport
downloaden. De controle gebruikt uitsluitend de huidige origin; er is geen
externe scandienst, formulier of opslag van bezoekersgegevens toegevoegd.
`ai/site.json` is een eigen inventaris voor deze controle, geen externe standaard.

`scripts/ai-showcase.mjs` genereert de pagina, uitleg als Markdown en inventaris
tijdens `build:services`. De browser en de commandline gebruiken dezelfde
controlelogica in `js/ai-discovery-checks.mjs`. De controles meten statuscodes,
teksttypen, bronverwijzingen, HTML-links, parseerbare JSON-LD, canonical-headers,
sitemapvermeldingen en de beschikbaarheid van robots.txt. Ze bewijzen geen
AI-vermeldingen, indexering, rankings of volledige SEO- of WCAG-conformiteit.

Voor een lokale demonstratie: `node scripts/serve-static.mjs` en open
`http://127.0.0.1:4173/ai/`. De lokale server levert directory-indexen en de exacte
of benoemde bestandsheaders uit `vercel.json`; globale productiebeveiligingsheaders
worden lokaal niet nagebootst. Controleer die op de werkelijke Vercel-publicatie.
Rapporten onder `output/` blijven uitgesloten van de publicatie.

Het volgende bewijs na publicatie is daadwerkelijk gebruik: crawlerverzoeken,
Search Console-indexering, relevante verwijzingen en herhaalde observaties van
AI-antwoorden met datum, vraag en gebruikte bron. Daarvoor zijn echte productie-
en meetgegevens nodig. Publiceer zulke resultaten alleen met die onderbouwing.
