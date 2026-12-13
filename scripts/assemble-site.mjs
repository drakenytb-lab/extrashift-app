import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const site = path.join(root, 'site');
const dist = path.join(root, 'dist');

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('Missing dist/index.html. Run `npx expo export --platform web` first.');
  process.exit(1);
}

fs.rmSync(site, { recursive: true, force: true });
fs.mkdirSync(path.join(site, 'app'), { recursive: true });

for (const file of ['index.html', 'privacy.html', 'site.css', 'logo.png', 'favicon.png', 'apple-touch-icon.png', 'CNAME']) {
  fs.copyFileSync(path.join(root, 'landing', file), path.join(site, file));
}

fs.cpSync(dist, path.join(site, 'app'), { recursive: true });

if (fs.readFileSync(path.join(site, 'CNAME'), 'utf8').trim() !== 'extrashifts.nl') {
  console.error('CNAME must stay extrashifts.nl');
  process.exit(1);
}

console.log('Assembled site/ with landing at / and the Expo web build at /app');
