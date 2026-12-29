import { checkAiDiscovery } from './ai-discovery-checks.mjs';

const runButton = document.querySelector('#run-checks');
const downloadButton = document.querySelector('#download-report');
const status = document.querySelector('#check-status');
const results = document.querySelector('#check-results');
const progress = document.querySelector('#check-progress');
const resultDetail = document.querySelector('#check-detail');
const resultLabel = document.querySelector('#check-detail-label');
let report;

function showResult(result) {
  const row = document.createElement('li');
  const info = document.createElement('div');
  const title = document.createElement('strong');
  const link = document.createElement('a');
  const state = document.createElement('span');
  title.textContent = result.title;
  link.textContent = result.path;
  link.href = result.path;
  info.append(title, document.createElement('br'), link);
  state.className = `result-state${result.passed ? '' : ' fail'}`;
  state.textContent = result.passed ? 'In orde' : 'Aandachtspunt';
  row.append(info, state);
  if (!result.passed) {
    const detail = document.createElement('p');
    detail.textContent = result.detail;
    row.append(detail);
  }
  if (result.passed) results.append(row);
  else results.prepend(row);
}

runButton.disabled = false;
runButton.hidden = false;
document.querySelector('#check-fallback').hidden = true;
runButton.textContent = 'Start technische controle';
runButton.addEventListener('click', async () => {
  report = undefined;
  results.replaceChildren();
  resultDetail.hidden = false;
  resultDetail.open = false;
  resultLabel.textContent = 'Bekijk de controlebevindingen';
  downloadButton.hidden = true;
  progress.hidden = false;
  runButton.disabled = true;
  runButton.textContent = 'Controle bezig…';
  status.textContent = `De controle haalt nu bestanden op van ${location.origin}.`;
  try {
    report = await checkAiDiscovery({ baseUrl: location.origin, onResult: showResult });
    const { passed, failed, total } = report.summary;
    resultLabel.textContent = `Bekijk alle ${total} controlebevindingen`;
    resultDetail.open = failed > 0;
    status.textContent = `${passed} van ${total} controles in orde. ${failed ? `${failed} aandachtspunt${failed === 1 ? '' : 'en'}.` : 'Geen aandachtspunten binnen deze controles.'} Gecontroleerd op ${new Date(report.checkedAt).toLocaleString('nl-NL')}, op ${report.target}.`;
    downloadButton.hidden = false;
  } catch (error) {
    status.textContent = `De controle is niet afgerond. ${error instanceof Error ? error.message : 'Probeer het opnieuw.'}`;
  } finally {
    progress.hidden = true;
    runButton.disabled = false;
    runButton.textContent = 'Voer de controle opnieuw uit';
  }
});

downloadButton.addEventListener('click', () => {
  if (!report) return;
  const url = URL.createObjectURL(new Blob([`${JSON.stringify(report, null, 2)}\n`], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `mnrv-technische-controle-${report.checkedAt.slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
