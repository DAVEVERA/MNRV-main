# MNRV voor mens en AI

> Onze eigen website als praktijkvoorbeeld: dezelfde diensteninhoud voor bezoekers en AI-assistenten, met bronverwijzingen en controleerbare publicatie.

Bron: https://mnrv.nl/ai/

## Eén inhoud, twee leesvormen

De dienstenpagina’s en hun Markdown-versies komen uit dezelfde gegevens. Een wijziging in een dienst wordt verwerkt in de webpagina, de tekstversie en de uitgebreide tekstbundel. Geautomatiseerde tests controleren of deze bestanden bij de generator passen.

## Van vraag naar bron

1. De compacte [AI-index](https://mnrv.nl/llms.txt) beschrijft MNRV en verwijst gericht naar de diensten.
2. Elke dienst heeft een [webpagina](https://mnrv.nl/diensten/agentic-ai/) en een [Markdown-versie](https://mnrv.nl/diensten/agentic-ai/index.md).
3. De tekstversie noemt de oorspronkelijke pagina. HTML-links maken de index en tekstversie vindbaar; HTTP-headers verwijzen tekstversies naar de canonieke HTML-pagina.
4. De [uitgebreide bundel](https://mnrv.nl/llms-full.txt) brengt het bedrijfsprofiel en de diensten samen.

## Zelf controleren

De [demonstratiepagina](https://mnrv.nl/ai/#controle) voert op verzoek controles uit tegen het domein waarop die pagina is geopend. De controles bekijken bereikbaarheid, teksttypen, documenttitels, bronverwijzingen, alternate-links, geldige JSON-LD, sitemapvermeldingen en de beschikbaarheid van robots.txt. Canonical-headers van Markdown worden afzonderlijk gecontroleerd.

Een rapport bevat het gecontroleerde domein, tijdstip en resultaat per controle. Het rapport bevat geen gegevens van bezoekers of klanten. Het is een technische momentopname van deze controles, geen volledige SEO- of WCAG-audit en geen meting van indexering, rankings of AI-vermeldingen.

## Publieke inventaris

De [JSON-inventaris](https://mnrv.nl/ai/site.json) beschrijft welke webpagina en tekstversie bij elkaar horen. Dit is een eigen MNRV-formaat voor de demonstratie en de controletool.

## Toegankelijkheid

Deze uitleg werkt zonder JavaScript. De interactieve controle gebruikt een gewone knop, zichtbare focus, tekstuele statusmeldingen en links met beschrijvende namen. Tekst selecteren, kopiëren en browserfuncties blijven beschikbaar. Dit beschrijft de gemaakte keuzes en is geen toegankelijkheidscertificering.

## Wat bepaalt zichtbaarheid?

Google benadrukt bruikbare, originele inhoud en de bestaande technische SEO-basis. llms.txt is een open voorstel voor systemen die dit ondersteunen. OpenAI maakt onderscheid tussen de zoekcrawler OAI-SearchBot en de trainingscrawler GPTBot. Technische beschikbaarheid alleen bewijst geen opname in zoekresultaten of AI-antwoorden.

- [Google: generatieve zoekfuncties](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- [OpenAI: crawlerdocumentatie](https://developers.openai.com/api/docs/bots).
- [Het llms.txt-voorstel](https://llmstxt.org/).

## Voor jouw organisatie

Een vergelijkbaar traject begint bij de inhoud, de bestaande systemen en het gewenste resultaat. Daarna volgen implementatie, controle en monitoring van werkelijk gebruik. Bekijk [SEO en AI-vindbaarheid](https://mnrv.nl/diensten/seo-ai-vindbaarheid/) of bespreek je vraag via [info@mnrv.nl](mailto:info@mnrv.nl).
