import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

function transpileAndLoadTS(relativePath, mockModules = {}) {
  const fullPath = path.join(ROOT, relativePath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });

  const moduleObj = { exports: {} };
  const localRequire = (specifier) => {
    if (specifier in mockModules) return mockModules[specifier];
    if (specifier.startsWith('.')) {
      const baseDir = path.dirname(relativePath);
      const resolvedRel = path.join(baseDir, specifier);
      if (resolvedRel.endsWith('.jpg') || resolvedRel.endsWith('.png')) {
        return path.join(ROOT, resolvedRel);
      }
      const tsCandidate = resolvedRel.endsWith('.ts')
        ? resolvedRel
        : `${resolvedRel}.ts`;
      if (fs.existsSync(path.join(ROOT, tsCandidate))) {
        return transpileAndLoadTS(tsCandidate, mockModules);
      }
      const indexCandidate = path.join(resolvedRel, 'index.ts');
      if (fs.existsSync(path.join(ROOT, indexCandidate))) {
        return transpileAndLoadTS(indexCandidate, mockModules);
      }
    }
    return require(specifier);
  };

  const fn = new vm.Script(
    `(function(exports, require, module, __filename, __dirname) {\n${transpiled.outputText}\n})`,
    { filename: fullPath }
  ).runInThisContext();

  fn(moduleObj.exports, localRequire, moduleObj, fullPath, path.dirname(fullPath));
  return moduleObj.exports;
}

function collectLeafPaths(obj, prefix = '') {
  const paths = [];
  for (const [key, value] of Object.entries(obj)) {
    const nextPath = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(value)) {
      paths.push({ path: nextPath, type: 'array', length: value.length });
      value.forEach((item, idx) => {
        if (item && typeof item === 'object') {
          paths.push(...collectLeafPaths(item, `${nextPath}[${idx}]`));
        } else {
          paths.push({ path: `${nextPath}[${idx}]`, type: typeof item, value: item });
        }
      });
    } else if (value && typeof value === 'object') {
      paths.push(...collectLeafPaths(value, nextPath));
    } else {
      paths.push({ path: nextPath, type: typeof value, value });
    }
  }
  return paths;
}

console.log('1. Verifying app.json...');
const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
assert.equal(appJson.expo.name, 'ExtraShift', 'expo.name must be Xcode-safe ExtraShift');
assert.equal(appJson.expo.splash.backgroundColor, '#ffffff', 'splash background must be pure white');
assert.equal(
  appJson.expo.android.adaptiveIcon.backgroundColor,
  '#ffffff',
  'adaptive icon background must be pure white'
);
assert.equal(appJson.expo.ios.bundleIdentifier, 'nl.extrashift.app');
assert.equal(appJson.expo.ios.infoPlist.CFBundleDisplayName, 'ExtraShift');
assert.ok(
  typeof appJson.expo.ios.infoPlist.NSPhotoLibraryUsageDescription === 'string' &&
    appJson.expo.ios.infoPlist.NSPhotoLibraryUsageDescription.length > 0,
  'app.json must set NSPhotoLibraryUsageDescription for worker & company photo uploads'
);
const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
assert.ok(
  Boolean(pkgJson.dependencies['expo-image-picker']),
  'expo-image-picker must be listed in package.json dependencies'
);
assert.equal(appJson.expo.android.package, 'nl.extrashift.app');
assert.equal(
  appJson.expo.ios.entitlements,
  undefined,
  'Must not include restricted iOS entitlements for Sideloadly free Apple ID'
);
assert.ok(
  Array.isArray(appJson.expo.plugins) &&
    appJson.expo.plugins.includes('./plugins/withUnsignedIosBuild'),
  'app.json must register ./plugins/withUnsignedIosBuild'
);

console.log('2. Verifying PNG icon & splash assets...');
const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
for (const [assetName, expectedSize] of [
  ['icon.png', 1024],
  ['adaptive-icon.png', 1024],
  ['splash-icon.png', 1024],
  ['brand-logo-plus.png', 512],
  ['favicon.png', 192],
]) {
  const filePath = path.join(ROOT, 'assets', assetName);
  assert.ok(fs.existsSync(filePath), `Missing asset: ${assetName}`);
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.subarray(0, 8).equals(pngHeader), `Invalid PNG signature: ${assetName}`);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  assert.equal(width, expectedSize, `${assetName} width must be ${expectedSize}`);
  assert.equal(height, expectedSize, `${assetName} height must be ${expectedSize}`);
}

console.log('3. Verifying 5-language i18n order (EN first) & 100% key parity...');
const i18n = transpileAndLoadTS('src/i18n/index.ts');
const expectedOrder = ['en', 'nl', 'ro', 'hu', 'pl'];
assert.deepEqual(
  i18n.LANGUAGES.map((l) => l.code),
  expectedOrder,
  'Languages must be in exact order: EN, NL, RO, HU, PL'
);

const nlLeaves = collectLeafPaths(i18n.translations.nl);
for (const code of expectedOrder) {
  const langLeaves = collectLeafPaths(i18n.translations[code]);
  assert.deepEqual(
    langLeaves.map((x) => `${x.path}:${x.type}:${x.length ?? ''}`),
    nlLeaves.map((x) => `${x.path}:${x.type}:${x.length ?? ''}`),
    `Key/structure mismatch in language "${code}"`
  );
  for (const leaf of langLeaves) {
    if (leaf.type === 'string') {
      assert.ok(
        String(leaf.value).trim().length > 0,
        `Empty translation string at ${code}.${leaf.path}`
      );
    }
  }
}

console.log('4. Verifying seed data across Worker (all 7 sectors) & Company perspectives...');
const seedModule = transpileAndLoadTS('src/data/seedShifts.ts');
const shiftPhotosModule = transpileAndLoadTS('src/data/shiftPhotos.ts');
const seed = seedModule.createSeedData();
const appContextSource = fs.readFileSync(path.join(ROOT, 'src/state/AppContext.tsx'), 'utf8');
assert.ok(
  /language:\s*'en'/.test(appContextSource),
  'Default initial language must be preselected to English (en)'
);
assert.ok(
  /languageSelected:\s*true/.test(appContextSource),
  'App must open directly in English without a blocking language screen'
);
assert.ok(
  fs.existsSync(path.join(ROOT, 'src/screens/WelcomeAuthScreen.tsx')),
  'Missing WelcomeAuthScreen.tsx'
);
const rootNavSource = fs.readFileSync(path.join(ROOT, 'src/navigation/RootNavigator.tsx'), 'utf8');
assert.ok(
  rootNavSource.includes('<WelcomeAuthScreen />'),
  'RootNavigator must render <WelcomeAuthScreen /> when onboardingComplete is false'
);
const welcomeSource = fs.readFileSync(path.join(ROOT, 'src/screens/WelcomeAuthScreen.tsx'), 'utf8');
assert.ok(
  welcomeSource.includes('<LanguageButton'),
  'WelcomeAuthScreen must include top-right LanguageButton on the landing page'
);
assert.ok(
  welcomeSource.includes("openAuth('company', 'login')") &&
    !welcomeSource.includes('companySignup'),
  'WelcomeAuthScreen must route Are you a client directly to company login without companySignup'
);
const shiftsScreenSource = fs.readFileSync(path.join(ROOT, 'src/screens/ShiftsScreen.tsx'), 'utf8');
assert.ok(
  !shiftsScreenSource.includes('RoleSwitcherPill'),
  'ShiftsScreen must not render RoleSwitcherPill after enforcing worker/company separation'
);
const testAccountsModule = transpileAndLoadTS('src/data/testAccounts.ts');
assert.ok(
  testAccountsModule.TEST_WORKER_ACCOUNTS.length >= 2,
  'Must define at least 2 test worker accounts'
);
assert.ok(
  testAccountsModule.TEST_COMPANY_ACCOUNTS.length >= 5,
  'Must define at least 5 test company accounts'
);

const todayISO = seedModule.toLocalISODate(new Date());
const upcomingShifts = seed.shifts.filter((s) => s.dateISO >= todayISO);
assert.ok(upcomingShifts.length >= 16, 'Should have at least 16 upcoming dynamic shifts');

const expectedCompanies = ['Thuisbezorgd.nl', 'PostNL', 'ID Logistics', 'DP World', "McDonald's"];
for (const brand of expectedCompanies) {
  assert.ok(
    upcomingShifts.some((s) => s.companyName.includes(brand)),
    `Missing featured Dutch brand shift: ${brand}`
  );
}
assert.ok(upcomingShifts.some((s) => s.dutchRequired === true), 'Must include dutchRequired shift');
assert.ok(upcomingShifts.some((s) => s.dutchRequired === false), 'Must include no-Dutch shift');

const jpegFiles = [
  'delivery-bike.jpg',
  'parcel-warehouse.jpg',
  'ept-forklift.jpg',
  'warehouse-labeling.jpg',
  'fast-food.jpg',
  'barista.jpg',
  'hospitality-kitchen.jpg',
  'bakery-food.jpg',
  'delivery-van.jpg',
  'grocery-picking.jpg',
  'cleaning.jpg',
  'engineering.jpg',
];
for (const jpg of jpegFiles) {
  const jpgPath = path.join(ROOT, 'assets', 'shifts', jpg);
  assert.ok(fs.existsSync(jpgPath), `Missing shift photo: ${jpg}`);
  const head = fs.readFileSync(jpgPath).subarray(0, 2);
  assert.ok(head[0] === 0xff && head[1] === 0xd8, `Invalid JPEG header on ${jpg}`);
}
for (const shift of seed.shifts) {
  assert.ok(shift.photoKey in shiftPhotosModule.SHIFT_PHOTOS, `Unknown photoKey on ${shift.id}`);
}

console.log('4b. Verifying 16 company logos (256x256 PNG) & ShiftCard 16:9 edge-to-edge photo framing...');
const companyLogosModule = transpileAndLoadTS('src/data/companyLogos.ts');
for (const logoFile of companyLogosModule.COMPANY_LOGO_FILES) {
  const logoPath = path.join(ROOT, 'assets', 'logos', logoFile);
  assert.ok(fs.existsSync(logoPath), `Missing company logo: ${logoFile}`);
  const buf = fs.readFileSync(logoPath);
  assert.ok(buf.subarray(0, 8).equals(pngHeader), `Invalid PNG signature on logo: ${logoFile}`);
  assert.equal(buf.readUInt32BE(16), 256, `Logo ${logoFile} width must be 256`);
  assert.equal(buf.readUInt32BE(20), 256, `Logo ${logoFile} height must be 256`);
}
for (const shift of seed.shifts) {
  assert.ok(
    companyLogosModule.getCompanyLogo(shift.companyName) !== null,
    `Missing real company logo mapping for "${shift.companyName}"`
  );
}
for (const clientAcc of testAccountsModule.TEST_COMPANY_ACCOUNTS) {
  assert.ok(
    companyLogosModule.getCompanyLogo(clientAcc.companyName) !== null,
    `Missing real company logo mapping for test client "${clientAcc.companyName}"`
  );
}
const shiftCardSource = fs.readFileSync(path.join(ROOT, 'src/components/ShiftCard.tsx'), 'utf8');
assert.ok(shiftCardSource.includes('aspectRatio: 16 / 9'), 'ShiftCard photoBox must use 16:9 aspectRatio');
assert.ok(
  shiftCardSource.includes('style={StyleSheet.absoluteFill}'),
  'ShiftCard photo must use StyleSheet.absoluteFill with zero parent padding'
);

const companyUpcoming = upcomingShifts.filter((s) => s.isCompanyOwned === true);
assert.ok(companyUpcoming.length >= 3, 'Should have at least 3 upcoming company-owned shifts');
assert.ok(seed.companyProfile.companyName.trim().length > 0, 'Company profile must exist');
assert.ok(seed.companyApplicants.some((a) => a.status === 'pending'));
assert.ok(seed.companyApplicants.some((a) => a.status === 'checked_in'));
assert.ok(seed.companyApplicants.some((a) => a.status === 'accepted'));
assert.ok(seed.companyApplicants.some((a) => a.status === 'hours_submitted'));

for (const applicant of seed.companyApplicants) {
  assert.ok(applicant.localizedNote, `Missing localizedNote on ${applicant.id}`);
  for (const lang of expectedOrder) {
    assert.ok(
      applicant.localizedNote[lang]?.trim().length > 0,
      `Missing localizedNote[${lang}] on ${applicant.id}`
    );
  }
}

assert.ok(seed.threads.length >= 3, 'Should have seeded chat threads');
for (const thread of seed.threads) {
  for (const msg of thread.messages) {
    assert.ok(msg.localizedText, `Missing localizedText on message ${msg.id}`);
    for (const lang of expectedOrder) {
      assert.ok(
        msg.localizedText[lang]?.trim().length > 0,
        `Missing localizedText[${lang}] on message ${msg.id}`
      );
    }
  }
}

const expectedSectors = [
  'logistics',
  'production',
  'food',
  'cleaning',
  'hospitality',
  'engineering',
  'transport',
];
const seenSectors = new Set(upcomingShifts.map((s) => s.sector));
for (const sector of expectedSectors) {
  assert.ok(seenSectors.has(sector), `Missing upcoming shift for sector: ${sector}`);
}
for (const shift of seed.shifts) {
  assert.ok(shift.hourlyRate > 0, `Invalid rate on ${shift.id}`);
  assert.equal(typeof shift.dutchRequired, 'boolean', `Missing boolean dutchRequired on ${shift.id}`);
  for (const lang of expectedOrder) {
    assert.ok(shift.title[lang]?.trim().length > 0, `Missing title[${lang}] on ${shift.id}`);
    assert.ok(shift.summary[lang]?.trim().length > 0, `Missing summary[${lang}] on ${shift.id}`);
    assert.ok(
      Array.isArray(shift.requirements[lang]) && shift.requirements[lang].length > 0,
      `Missing requirements[${lang}] on ${shift.id}`
    );
  }
}
assert.ok(seed.applications.some((a) => a.status === 'selected'), 'Missing selected shift state');
assert.ok(seed.applications.some((a) => a.status === 'confirmed'));
assert.ok(seed.applications.some((a) => a.status === 'pending'));
assert.ok(seed.applications.some((a) => a.status === 'approved'));
assert.ok(seed.applications.some((a) => a.status === 'paid'));

console.log('4c. Verifying Dutch cities distance calculation, LocationRadiusModal & 2-sided confirmation...');
const citiesModule = transpileAndLoadTS('src/data/dutchCities.ts');
const amsRotKm = citiesModule.calculateDistanceKm('Amsterdam', 'Rotterdam');
assert.ok(
  amsRotKm >= 50 && amsRotKm <= 70,
  `Amsterdam-Rotterdam distance must be 50-70 km (got ${amsRotKm})`
);
assert.ok(citiesModule.calculateDistanceKm('Tilburg', 'Tilburg') < 10);
assert.ok(fs.existsSync(path.join(ROOT, 'src/components/LocationRadiusModal.tsx')));
assert.ok(fs.existsSync(path.join(ROOT, 'src/utils/pickImage.ts')));
const shiftDetailSource = fs.readFileSync(
  path.join(ROOT, 'src/screens/ShiftDetailScreen.tsx'),
  'utf8'
);
assert.ok(shiftDetailSource.includes('confirmShiftAgreement'));
assert.ok(shiftDetailSource.includes('crewSelectedFull'));

console.log('4d. Verifying v7 updates (0-100km slider, today calendar preselect, borderless ExtraShiftLogo & star-only feedback)...');
assert.equal(
  seed.filters.selectedDate,
  todayISO,
  'DEFAULT_FILTERS.selectedDate must default to today'
);
assert.ok(
  upcomingShifts.filter((s) => s.dateISO === todayISO).length >= 5,
  'Must include at least 5 featured shifts scheduled for today'
);
for (const compPath of [
  'src/components/DistanceSlider.tsx',
  'src/components/StarRatingPicker.tsx',
  'src/components/WorkerAvatar.tsx',
]) {
  assert.ok(fs.existsSync(path.join(ROOT, compPath)), `Missing v7 component: ${compPath}`);
}
const brandLogoSource = fs.readFileSync(path.join(ROOT, 'src/components/ExtraShiftLogo.tsx'), 'utf8');
assert.ok(brandLogoSource.includes('onPress'), 'ExtraShiftLogo must support onPress');
assert.ok(!brandLogoSource.includes('borderWidth'), 'ExtraShiftLogo must be borderless');
const scheduleSource = fs.readFileSync(path.join(ROOT, 'src/screens/ScheduleScreen.tsx'), 'utf8');
assert.ok(
  scheduleSource.includes('StarRatingPicker'),
  'ScheduleScreen checkout must enforce StarRatingPicker'
);
const applicantsSource = fs.readFileSync(
  path.join(ROOT, 'src/screens/company/CompanyApplicantsScreen.tsx'),
  'utf8'
);
assert.ok(
  applicantsSource.includes('StarRatingPicker'),
  'CompanyApplicantsScreen approval must enforce StarRatingPicker'
);

console.log('4e. Verifying v8 updates (pageX distance slider, transparent brand logo render & HD 1280x720 covers)...');
const distanceSliderSource = fs.readFileSync(
  path.join(ROOT, 'src/components/DistanceSlider.tsx'),
  'utf8'
);
assert.ok(distanceSliderSource.includes('pageX'), 'DistanceSlider must compute position from pageX');
assert.ok(
  distanceSliderSource.includes('measureInWindow'),
  'DistanceSlider must measure track bounds with measureInWindow'
);
assert.ok(
  distanceSliderSource.includes('pointerEvents="none"'),
  'DistanceSlider child views must set pointerEvents="none"'
);
assert.ok(
  !distanceSliderSource.includes('locationX'),
  'DistanceSlider must not read glitchy locationX'
);

for (const modalRel of [
  'src/components/LocationRadiusModal.tsx',
  'src/components/FilterModal.tsx',
]) {
  const modalSrc = fs.readFileSync(path.join(ROOT, modalRel), 'utf8');
  assert.ok(modalSrc.includes('scrollEnabled'), `${modalRel} must pass scrollEnabled to ScrollView`);
  assert.ok(
    modalSrc.includes('onSlidingStart') && modalSrc.includes('onSlidingEnd'),
    `${modalRel} must wire onSlidingStart and onSlidingEnd to lock scroll during drag`
  );
}

const brandLogoBuf = fs.readFileSync(path.join(ROOT, 'assets', 'brand-logo-plus.png'));
assert.equal(
  brandLogoBuf[25],
  6,
  'assets/brand-logo-plus.png must use PNG color type 6 (RGBA with alpha channel)'
);
const idatChunks = [];
let pngPos = 8;
while (pngPos + 12 <= brandLogoBuf.length) {
  const chunkLen = brandLogoBuf.readUInt32BE(pngPos);
  const chunkType = brandLogoBuf.toString('ascii', pngPos + 4, pngPos + 8);
  if (chunkType === 'IDAT') {
    idatChunks.push(brandLogoBuf.subarray(pngPos + 8, pngPos + 8 + chunkLen));
  }
  pngPos += 12 + chunkLen;
}
assert.ok(idatChunks.length > 0, 'assets/brand-logo-plus.png must contain IDAT chunks');
const rawPng = zlib.inflateSync(Buffer.concat(idatChunks));
assert.equal(
  rawPng[4],
  0,
  `assets/brand-logo-plus.png top-left pixel (0,0) alpha must be 0 (got ${rawPng[4]})`
);

function readJpegDimensions(buf) {
  let i = 2;
  while (i + 4 < buf.length) {
    if (buf[i] !== 0xff) {
      i += 1;
      continue;
    }
    while (i < buf.length && buf[i] === 0xff) i += 1;
    if (i >= buf.length) break;
    const marker = buf[i];
    i += 1;
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      if (marker === 0xd9) break;
      continue;
    }
    if (marker === 0xda || i + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(i);
    if ((marker === 0xc0 || marker === 0xc2) && i + 7 <= buf.length) {
      return {
        height: buf.readUInt16BE(i + 3),
        width: buf.readUInt16BE(i + 5),
      };
    }
    i += segLen;
  }
  return null;
}

for (const jpg of jpegFiles) {
  const jpgBuf = fs.readFileSync(path.join(ROOT, 'assets', 'shifts', jpg));
  const dims = readJpegDimensions(jpgBuf);
  assert.ok(dims, `Could not parse SOF0/SOF2 dimensions for ${jpg}`);
  assert.ok(
    dims.width >= 1200 && dims.height >= 675,
    `Cover ${jpg} must be HD 16:9 (>=1200x675), got ${dims.width}x${dims.height}`
  );
}

console.log('5. Verifying plugins/withUnsignedIosBuild.js Podfile injection...');
const { injectUnsignedPodSigning } = require(path.join(
  ROOT,
  'plugins',
  'withUnsignedIosBuild.js'
));
const samplePodfile = `
platform :ios, '15.1'

target 'ExtraShift' do
  use_react_native!()

  post_install do |installer|
    react_native_post_install(
      installer,
      config[:reactNativePath],
      :mac_catalyst_enabled => false
    )
  end
end
`;
const injectedOnce = injectUnsignedPodSigning(samplePodfile);
assert.ok(injectedOnce.includes("CODE_SIGNING_ALLOWED'] = 'NO'"));
assert.ok(injectedOnce.includes("CODE_SIGNING_REQUIRED'] = 'NO'"));
assert.ok(injectedOnce.includes("EXPANDED_CODE_SIGN_IDENTITY'] = ''"));
assert.ok(injectedOnce.includes('resource_bundle_targets'));
const injectedTwice = injectUnsignedPodSigning(injectedOnce);
assert.equal(injectedTwice, injectedOnce, 'Podfile injection must be idempotent');

console.log('6. Verifying GitHub Actions workflow (.github/workflows/build-ios-ipa.yml)...');
const workflowPath = path.join(ROOT, '.github', 'workflows', 'build-ios-ipa.yml');
assert.ok(fs.existsSync(workflowPath), 'Missing .github/workflows/build-ios-ipa.yml');
const workflowYml = fs.readFileSync(workflowPath, 'utf8');
for (const requiredToken of [
  'macos-latest',
  'UNSIGNED_IOS_BUILD',
  'CODE_SIGNING_ALLOWED=NO',
  'main.jsbundle',
  'zip -ry ExtraShift-unsigned.ipa',
  'actions/upload-artifact@v4',
]) {
  assert.ok(
    workflowYml.includes(requiredToken),
    `Workflow missing required token: ${requiredToken}`
  );
}

console.log('ALL VERIFICATION CHECKS PASSED!');
