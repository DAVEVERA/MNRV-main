import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { checkAiDiscovery } from '../js/ai-discovery-checks.mjs';

const { values } = parseArgs({ options: { 'base-url': { type: 'string' }, output: { type: 'string' } } });
if (!values['base-url']) {
  process.stderr.write('Gebruik: npm run check:ai -- --base-url https://mnrv.nl [--output output/ai-report.json]\n');
  process.exitCode = 1;
} else {
  try {
    const report = await checkAiDiscovery({ baseUrl: values['base-url'] });
    if (values.output) {
      const target = resolve(values.output);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    }
    process.stdout.write(`${report.summary.passed}/${report.summary.total} in orde op ${report.target}\n`);
    for (const check of report.checks.filter((check) => !check.passed)) process.stdout.write(`Aandachtspunt: ${check.title} (${check.path}): ${check.detail}\n`);
    process.exitCode = report.summary.failed ? 1 : 0;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
