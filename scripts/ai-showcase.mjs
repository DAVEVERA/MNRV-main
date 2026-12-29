import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const escape = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export async function generateAiShowcase({ rootDir, siteUrl, services }) {
  const documents = [
    { title: 'Bedrijfsprofiel', html: '/assets/mnrv.html', markdown: '/assets/mnrv.md' },
    { title: 'Dienstenoverzicht', html: '/diensten/', markdown: '/diensten/index.md' },
    ...services.map((service) => ({ title: service.navTitle, html: `/diensten/${service.slug}/`, markdown: `/diensten/${service.slug}/index.md` })),
    { title: 'De MNRV-aanpak voor mens en AI', html: '/ai/', markdown: '/ai/index.md' }
  ];
  const manifest = {
    version: 1,
    name: 'MNRV',
    siteUrl,
    description: 'Eigen MNRV-inventaris voor het controleren van publieke webpagina’s en tekstversies; geen externe standaard of keurmerk.',
    documents,
    indexes: [
      { title: 'Compacte AI-index', path: '/llms.txt' },
      { title: 'Uitgebreide tekstbundel', path: '/llms-full.txt' }
    ]
  };
  const markdown = `# MNRV voor mens en AI

> Onze eigen website als praktijkvoorbeeld: dezelfde diensteninhoud voor bezoekers en AI-assistenten, met bronverwijzingen en controleerbare publicatie.

Bron: ${siteUrl}/ai/

## Eén inhoud, twee leesvormen

De dienstenpagina’s en hun Markdown-versies komen uit dezelfde gegevens. Een wijziging in een dienst wordt verwerkt in de webpagina, de tekstversie en de uitgebreide tekstbundel. Geautomatiseerde tests controleren of deze bestanden bij de generator passen.

## Van vraag naar bron

1. De compacte [AI-index](${siteUrl}/llms.txt) beschrijft MNRV en verwijst gericht naar de diensten.
2. Elke dienst heeft een [webpagina](${siteUrl}/diensten/agentic-ai/) en een [Markdown-versie](${siteUrl}/diensten/agentic-ai/index.md).
3. De tekstversie noemt de oorspronkelijke pagina. HTML-links maken de index en tekstversie vindbaar; HTTP-headers verwijzen tekstversies naar de canonieke HTML-pagina.
4. De [uitgebreide bundel](${siteUrl}/llms-full.txt) brengt het bedrijfsprofiel en de diensten samen.

## Zelf controleren

De [demonstratiepagina](${siteUrl}/ai/#controle) voert op verzoek controles uit tegen het domein waarop die pagina is geopend. De controles bekijken bereikbaarheid, teksttypen, documenttitels, bronverwijzingen, alternate-links, geldige JSON-LD, sitemapvermeldingen en de beschikbaarheid van robots.txt. Canonical-headers van Markdown worden afzonderlijk gecontroleerd.

Een rapport bevat het gecontroleerde domein, tijdstip en resultaat per controle. Het rapport bevat geen gegevens van bezoekers of klanten. Het is een technische momentopname van deze controles, geen volledige SEO- of WCAG-audit en geen meting van indexering, rankings of AI-vermeldingen.

## Publieke inventaris

De [JSON-inventaris](${siteUrl}/ai/site.json) beschrijft welke webpagina en tekstversie bij elkaar horen. Dit is een eigen MNRV-formaat voor de demonstratie en de controletool.

## Toegankelijkheid

Deze uitleg werkt zonder JavaScript. De interactieve controle gebruikt een gewone knop, zichtbare focus, tekstuele statusmeldingen en links met beschrijvende namen. Tekst selecteren, kopiëren en browserfuncties blijven beschikbaar. Dit beschrijft de gemaakte keuzes en is geen toegankelijkheidscertificering.

## Wat bepaalt zichtbaarheid?

Google benadrukt bruikbare, originele inhoud en de bestaande technische SEO-basis. llms.txt is een open voorstel voor systemen die dit ondersteunen. OpenAI maakt onderscheid tussen de zoekcrawler OAI-SearchBot en de trainingscrawler GPTBot. Technische beschikbaarheid alleen bewijst geen opname in zoekresultaten of AI-antwoorden.

- [Google: generatieve zoekfuncties](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).
- [OpenAI: crawlerdocumentatie](https://developers.openai.com/api/docs/bots).
- [Het llms.txt-voorstel](https://llmstxt.org/).

## Voor jouw organisatie

Een vergelijkbaar traject begint bij de inhoud, de bestaande systemen en het gewenste resultaat. Daarna volgen implementatie, controle en monitoring van werkelijk gebruik. Bekijk [SEO en AI-vindbaarheid](${siteUrl}/diensten/seo-ai-vindbaarheid/) of bespreek je vraag via [info@mnrv.nl](mailto:info@mnrv.nl).
`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${siteUrl}/ai/#webpage`,
    name: 'MNRV voor mens en AI',
    url: `${siteUrl}/ai/`,
    inLanguage: 'nl-NL',
    description: 'Een controleerbaar praktijkvoorbeeld van webpagina’s, AI-tekstversies en bronverwijzingen.',
    isPartOf: { '@type': 'WebSite', '@id': `${siteUrl}/#website`, url: `${siteUrl}/`, name: 'MNRV' },
    publisher: { '@type': 'Organization', '@id': `${siteUrl}/#organization`, name: 'MNRV', url: `${siteUrl}/` }
  };
  const html = `<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="author" content="MNRV Development by Dave Vera">
  <title>MNRV voor mens en AI | Bekijk en controleer onze aanpak</title>
  <meta name="description" content="Bekijk hoe MNRV webpagina’s en AI-tekstversies uit één bron publiceert. Controleer zelf bereikbaarheid, bronverwijzingen en technische consistentie.">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${siteUrl}/ai/">
  <link rel="describedby" href="/llms.txt" type="text/plain">
  <link rel="alternate" type="text/markdown" href="${siteUrl}/ai/index.md" title="Leesbare tekstversie">
  <meta property="og:type" content="website">
  <meta property="og:title" content="MNRV voor mens en AI">
  <meta property="og:description" content="Eén inhoud, twee leesvormen. Bekijk de bronnen en voer de controles zelf uit.">
  <meta property="og:url" content="${siteUrl}/ai/">
  <meta property="og:image" content="${siteUrl}/assets/img/MNRV_LOGO.png">
  <meta property="og:locale" content="nl_NL">
  <link rel="icon" href="/favicon.ico">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&amp;family=Roboto:wght@400;500;700&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/ai-showcase.css">
  <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>
  <script type="module" src="/js/ai-showcase.mjs"></script>
</head>
<body>
  <a class="skip-link" href="#inhoud">Ga naar de inhoud</a>
  <header class="masthead wrap">
    <a class="brand" href="/assets/mnrv.html" aria-label="MNRV, naar de website">MNRV<span>Development by Dave Vera</span></a>
    <nav aria-label="Hoofdnavigatie"><a href="/diensten/">Diensten</a><a href="/assets/mnrv.html#contact">Contact</a></nav>
  </header>
  <main id="inhoud">
    <section class="hero wrap" aria-labelledby="page-title">
      <div class="hero-copy">
        <p class="intro">De MNRV-aanpak in de praktijk</p>
        <h1 id="page-title">Goed voor mensen.<br>Helder voor AI.</h1>
        <p class="lead">Een website moet overtuigen én te begrijpen zijn. Hier zie je hoe we onze eigen diensten leesbaar maken, de bronnen verbinden en de uitvoering controleren.</p>
        <div class="actions"><a class="button primary" href="#controle">Controleer deze website</a><a class="text-link" href="#aanpak">Bekijk hoe het werkt</a></div>
      </div>
      <figure class="source-preview">
        <figcaption>Dezelfde dienst, direct leesbaar</figcaption>
        <p class="source-path">/diensten/agentic-ai/index.md</p>
        <pre><code># Agentic AI &amp; autonome assistenten

&gt; Van chatbot naar handelende assistent.

## Voor wie
Teams met repeterende kennis-
of processtappen.

## Aanpak
Taakselectie, evaluatie, integratie,
productie en monitoring.</code></pre>
        <a href="/diensten/agentic-ai/index.md">Lees de volledige tekstversie</a>
        <p class="caption">Verkorte weergave van de dienst. De volledige tekst bevat ook de oorspronkelijke bron en FAQ-antwoorden.</p>
      </figure>
    </section>
    <div class="paper">
      <section id="aanpak" class="section wrap" aria-labelledby="approach-title">
        <div class="section-heading"><h2 id="approach-title">Eén inhoud.<br>Twee leesvormen.</h2><p>Bezoekers krijgen een duidelijke webpagina. Assistenten kunnen de bijbehorende tekst ophalen. Beide dienstenversies komen uit dezelfde brongegevens.</p></div>
        <ol class="source-route">
          <li><span>De ingang</span><h3>Een compacte index</h3><p>Wat MNRV doet, welke diensten er zijn en waar de informatie staat.</p><a href="/llms.txt">Open llms.txt</a></li>
          <li><span>De inhoud</span><h3>Gericht naar de dienst</h3><p>Doelgroep, aanpak, bouwstenen en antwoorden zonder scripts of navigatie.</p><a href="/diensten/agentic-ai/index.md">Open een tekstversie</a></li>
          <li><span>De herkomst</span><h3>Terug naar de bron</h3><p>Een verwijzing naar de oorspronkelijke pagina houdt informatie herleidbaar.</p><a href="/diensten/agentic-ai/">Open de webpagina</a></li>
        </ol>
        <p class="method-note">Bij wijzigingen genereert dezelfde stap de dienstenpagina’s, de tekstversies en de uitgebreide bundel. Tests bewaken of de opgeslagen bestanden daarbij passen.</p>
      </section>
      <section id="controle" class="section control-section wrap" aria-labelledby="check-title">
        <div class="section-heading"><h2 id="check-title">Bekijk de uitvoering.<br>Test het zelf.</h2><p>Deze controle haalt op jouw verzoek publieke bestanden op van het domein waarop je deze pagina bekijkt. Je ziet per controle wat er is gevonden en kunt het rapport downloaden.</p></div>
        <div class="check-toolbar"><button id="run-checks" class="button primary" type="button" hidden>Start technische controle</button><button id="download-report" class="button secondary" type="button" hidden>Download JSON-rapport</button></div>
        <p id="check-fallback">Met JavaScript kun je de technische controle starten. De uitleg en bronbestanden zijn altijd beschikbaar.</p>
        <p id="check-status" role="status">Nog niet uitgevoerd. De controle start pas wanneer je op de knop drukt.</p>
        <progress id="check-progress" aria-label="Technische controle bezig" hidden></progress>
        <details id="check-detail" hidden><summary id="check-detail-label">Bekijk de controlebevindingen</summary><ol id="check-results" class="check-results" aria-label="Resultaten van de technische controle"></ol></details>
        <details class="scope"><summary>Wat toont deze controle precies?</summary><p>HTTP-status, teksttypen, titels, bronverwijzingen, HTML-links naar de AI-index en Markdown, geldige JSON-LD, canonical-headers van Markdown en sitemapvermeldingen. robots.txt wordt op beschikbaarheid gecontroleerd; de toegangsregels worden hier niet volledig geïnterpreteerd.</p><p>Dit is een technische momentopname van deze controles. Het rapport bewijst geen indexering, ranking, AI-vermelding of volledige SEO- of WCAG-conformiteit. De controle verstuurt geen formulier en slaat geen bezoekersgegevens op.</p></details>
      </section>
      <section class="section wrap" aria-labelledby="library-title">
        <div class="section-heading"><h2 id="library-title">Alles is terug te lezen.</h2><p>Van de compacte ingang tot de volledige inhoud. De JSON-inventaris koppelt iedere webpagina aan haar tekstversie en wordt ook door de controle gebruikt.</p></div>
        <div class="document-list">
          <a href="/llms.txt"><strong>De AI-index</strong><span>Compact overzicht van MNRV en de diensten</span><span class="file-type">TXT</span></a>
          <a href="/llms-full.txt"><strong>De volledige bundel</strong><span>Bedrijfsprofiel en alle acht diensten</span><span class="file-type">TXT</span></a>
          <a href="/ai/site.json"><strong>De publieke inventaris</strong><span>Eigen MNRV-formaat, geen extern keurmerk</span><span class="file-type">JSON</span></a>
          <a href="/ai/index.md"><strong>Deze uitleg als tekst</strong><span>De aanpak, controles en bronnen</span><span class="file-type">MD</span></a>
        </div>
        <details class="inventory"><summary>Bekijk alle webpagina’s en tekstversies</summary><ul>${documents.map((doc) => `<li><strong>${escape(doc.title)}</strong><a href="${doc.html}">Webpagina<span class="sr-only"> ${escape(doc.title)}</span></a><a href="${doc.markdown}">Tekstversie<span class="sr-only"> ${escape(doc.title)}</span></a></li>`).join('')}</ul></details>
      </section>
      <section class="section sources wrap" aria-labelledby="sources-title"><div class="section-heading"><h2 id="sources-title">Een fundament<br>dat je kunt uitleggen.</h2><p>De aanpak volgt openbare documentatie. Nuttige inhoud en een technisch begrijpelijke site zijn de basis. Vermeldingen in zoek- en AI-antwoorden blijven afhankelijk van het betreffende systeem.</p></div><ul><li><a href="https://developers.google.com/search/docs/fundamentals/ai-optimization-guide">Google: inhoud en techniek voor generatieve zoekfuncties</a></li><li><a href="https://developers.openai.com/api/docs/bots">OpenAI: zoekcrawlers en trainingscrawlers</a></li><li><a href="https://llmstxt.org/">llms.txt: het open voorstel voor een gerichte inhoudsindex</a></li></ul></section>
    </div>
    <section class="closing wrap" aria-labelledby="closing-title"><h2 id="closing-title">Zo helder kan jouw<br>digitale fundament ook zijn.</h2><p>We beginnen bij je inhoud, systemen en doelen. Daarna maken we de uitvoering controleerbaar en meten we wat er in de praktijk gebeurt.</p><div class="actions"><a class="button light" href="mailto:info@mnrv.nl">Bespreek je website</a><a class="text-link" href="/diensten/seo-ai-vindbaarheid/">Bekijk SEO en AI-vindbaarheid</a></div></section>
  </main>
  <footer class="wrap"><p>MNRV Development by Dave Vera</p><p>Less to worry about. More to celebrate.</p><a href="/assets/mnrv.html">Terug naar MNRV</a></footer>
</body>
</html>
`;
  const directory = path.join(rootDir, 'ai');
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, 'index.html'), html, 'utf8');
  await writeFile(path.join(directory, 'index.md'), markdown, 'utf8');
  await writeFile(path.join(directory, 'site.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}
