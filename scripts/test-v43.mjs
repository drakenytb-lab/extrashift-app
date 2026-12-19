import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

function load(relativePath) {
  const fullPath = path.join(ROOT, relativePath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    fileName: fullPath,
  });
  const moduleObj = { exports: {} };
  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      const resolved = path.join(path.dirname(relativePath), specifier);
      return load(resolved.endsWith('.ts') ? resolved : `${resolved}.ts`);
    }
    return require(specifier);
  };
  const fn = new Function('exports', 'require', 'module', transpiled.outputText);
  fn(moduleObj.exports, localRequire, moduleObj);
  return moduleObj.exports;
}

const { isValidBsn } = load('src/utils/bsn.ts');
assert.equal(isValidBsn('000000000'), false);
assert.equal(isValidBsn('123456789'), false);
assert.equal(isValidBsn('111222333'), true);

const live = load('src/components/home/livePay.ts');
const card = {
  id: 'shift-ended',
  title: 'Ended',
  company: 'PostNL',
  city: 'Tilburg',
  distanceKm: 2,
  rate: 16,
  netRatio: 0.85,
  teamStart: '08:00',
  end: '12:00',
  walkMin: 10,
  bikeMin: 5,
  carMin: 4,
  breakMin: 30,
  eor: 'PostNL',
  variant: 'postnl',
};
const ended = live.computeLivePay(card, 13 * 60);
assert.equal(ended.remainSec, 0);
assert.equal(ended.hours, 0);
assert.equal(live.isShiftLive(card, 13 * 60), false);

const gross = 100;
const net = Number((gross * 0.85).toFixed(2));
const instant = Number((net * 0.9).toFixed(2));
assert.equal(instant, 76.5);
assert.notEqual(instant, 90);

const sync = fs.readFileSync(path.join(ROOT, 'src/services/sync.ts'), 'utf8');
assert.match(sync, /\.insert\(/);
assert.match(sync, /\.update\(/);
assert.doesNotMatch(sync, /from\('applications'\)\.upsert/);

console.log('v43 unit checks passed');
