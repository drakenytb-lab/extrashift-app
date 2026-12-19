import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2];
if (!out) {
  console.error('usage: node e2e/write-report.mjs <artifact-dir>');
  process.exit(1);
}

const screensDir = path.join(out, 'screens');
const shots = fs.existsSync(screensDir)
  ? fs.readdirSync(screensDir).filter((name) => name.endsWith('.png')).sort()
  : [];

const flows = fs.existsSync(path.join(out, 'flows.tsv'))
  ? fs.readFileSync(path.join(out, 'flows.tsv'), 'utf8').trim().split('\n').filter(Boolean).map((line) => {
      const [name, code] = line.split('\t');
      return { name, exitCode: Number(code), status: Number(code) === 0 ? 'pass' : 'fail' };
    })
  : [];

const logs = [];
const logDir = path.join(out, 'logs');
if (fs.existsSync(logDir)) {
  for (const name of fs.readdirSync(logDir)) {
    const text = fs.readFileSync(path.join(logDir, name), 'utf8');
    const hits = text.split('\n').filter((line) => /error|fail|exception|crash/i.test(line)).slice(0, 12);
    if (hits.length) logs.push({ file: name, lines: hits });
  }
}

const mismatches = [];
const haystack = shots.join('\n') + '\n' + flows.map((flow) => `${flow.name}:${flow.status}`).join('\n');
if (flows.some((flow) => flow.name === '11-known-bugs' && flow.status === 'fail')) {
  mismatches.push('Known visual/data assertions failed. Inspect 83-85 screenshots for spots grammar, Tomorrow tab, and Alerts toast layout.');
}
if (flows.some((flow) => flow.name === '01-auth' && flow.status === 'fail')) {
  mismatches.push('Auth/welcome flow failed. Check language switch, OTP screen, and employer entry.');
}
if (flows.some((flow) => flow.name === '10-employer' && flow.status === 'fail')) {
  mismatches.push('Employer flow failed. Native welcome may not expose company login.');
}

const report = {
  generatedAt: new Date().toISOString(),
  device: fs.existsSync(path.join(out, 'device.txt')) ? fs.readFileSync(path.join(out, 'device.txt'), 'utf8').trim().split('\n') : [],
  screenshotCount: shots.length,
  screenshots: shots,
  flows,
  passed: flows.filter((flow) => flow.status === 'pass').length,
  failed: flows.filter((flow) => flow.status === 'fail').length,
  mismatches,
  runtimeLogHits: logs,
  notes: [
    'Screenshots are full-resolution simulator PNGs captured by Maestro takeScreenshot.',
    'worker-live seeds a logged-in worker so the LIVE board uses real remote shifts and can show the empty state.',
    'worker seeds a local verified worker so demo live cards can drive booking, detail, and EPT cover checks.',
    'employer seeds the company tabs because the native welcome screen currently has no employer entry.',
  ],
};

fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));

const md = [
  '# Extra Shift iPhone Simulator E2E report',
  '',
  `- Generated: ${report.generatedAt}`,
  `- Device: ${report.device.join(' / ') || 'unknown'}`,
  `- Screenshots: ${report.screenshotCount}`,
  `- Flows passed: ${report.passed}`,
  `- Flows failed: ${report.failed}`,
  '',
  '## Flows',
  '',
  ...flows.map((flow) => `- ${flow.status.toUpperCase()} ${flow.name} (exit ${flow.exitCode})`),
  '',
  '## Detected mismatches',
  '',
  ...(mismatches.length ? mismatches.map((item) => `- ${item}`) : ['- None recorded by the reporter. Review screenshots for visual issues.']),
  '',
  '## Screenshots',
  '',
  ...shots.map((name) => `- ${name}`),
  '',
  '## Runtime log hits',
  '',
  ...(logs.length ? logs.flatMap((item) => [`### ${item.file}`, ...item.lines.map((line) => `- ${line}`), '']) : ['- No error-like log lines collected.']),
  '',
].join('\n');

fs.writeFileSync(path.join(out, 'report.md'), md);
console.log(md);
void haystack;
