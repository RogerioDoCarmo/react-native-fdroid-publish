import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OTHER_STORES, templateGaps, titleProblem, updateBodyProblems } from '../plugin/skills/react-native-fdroid-publish/scripts/text-guards.mjs';

test('names of other stores and platforms are caught', () => {
  for (const text of [
    'Also on the App Store',
    'Built for iOS and Android',
    'works on iPhone',
    'on my iPad',
    'beta via TestFlight',
    'listed on Google Play',
    'the Play Store build',
    'see Play Console',
    'https://apps.apple.com/app/id1',
    'https://play.google.com/store/apps/details?id=x',
    'APPLE',
    'app store',
  ]) {
    assert.ok(OTHER_STORES.test(text), text);
  }
});

test('library names used to explain a removal pass', () => {
  for (const text of [
    'I removed Google Play Services from this version.',
    'Play Install Referrer is gone too.',
    'No proprietary dependencies; plays Morse code.',
    'The pineapple and the radiosity.',
  ]) {
    assert.equal(OTHER_STORES.test(text), false, text);
  }
});

const template = [
  '## Abstract',
  'Fields:',
  '- [ ] The app complies with the inclusion policy',
  '* [x] I read the docs',
  'Closes rfp#',
  '/label ~"New App"',
].join('\n');

const filled = [
  '## Abstract',
  'Fields:',
  '- [x] The app complies with the inclusion policy',
  '- [x] I read the docs',
  'Closes rfp#4676',
  '/label ~"New App"',
].join('\n');

test('a fully filled body has no gaps', () => {
  assert.deepEqual(templateGaps(template, filled), []);
});

test('each kind of missing line is reported', () => {
  assert.deepEqual(templateGaps(template, filled.replace('## Abstract', '')), ['## Abstract']);
  assert.deepEqual(templateGaps(template, filled.replace('Fields:', '')), ['Fields:']);
  assert.deepEqual(templateGaps(template, filled.replace('I read the docs', 'x')), ['* [x] I read the docs']);
  assert.deepEqual(templateGaps(template, filled.replace('/label ~"New App"', '')), ['/label ~"New App"']);
});

test('an existing MR body may lack the quick action GitLab already ran', () => {
  const stored = filled.replace('/label ~"New App"', '');
  assert.deepEqual(templateGaps(template, stored, { quickActions: false }), []);
  assert.deepEqual(templateGaps(template, stored.replace('## Abstract', ''), { quickActions: false }), [
    '## Abstract',
  ]);
});

test('Closes rfp# needs a number', () => {
  assert.deepEqual(templateGaps(template, filled.replace('rfp#4676', 'rfp#')), ['Closes rfp#']);
  assert.deepEqual(templateGaps(template, filled.replace('Closes rfp#4676', 'Closes rfp#4676 and more')), ['Closes rfp#']);
});

test('an update body is free text, without the new-app template', () => {
  assert.deepEqual(updateBodyProblems('Updates Miroji to 1.8.0 (versionCode 10800).\n'), []);
  assert.deepEqual(updateBodyProblems('  \n'), ['is empty']);
  assert.deepEqual(updateBodyProblems('<!--TEMPLATE FOR NEW APP INCLUSION! For updates replace the text below-->\nx'), [
    'still holds the new-app template; for an update, F-Droid says to replace it',
  ]);
  assert.deepEqual(updateBodyProblems('## Abstract for new app inclusion\nx'), [
    'still holds the new-app template; for an update, F-Droid says to replace it',
  ]);
  assert.deepEqual(updateBodyProblems('x\n/label ~"New App"'), ['carries the /label ~"New App" line']);
  assert.deepEqual(updateBodyProblems('x\nCloses rfp#4676'), ['closes an RFP; an update has none']);
  assert.deepEqual(updateBodyProblems('Mentions /label ~"New App" and Closes rfp#1 mid-line.'), []);
});

test('merge request titles follow fdroiddata', () => {
  assert.equal(titleProblem('mr', 'New app: OmniMorse'), null);
  assert.equal(titleProblem('mr', 'Add OmniMorse'), '"Add OmniMorse" should read "New app: <App>"');
  assert.equal(titleProblem('mr', 'New app: '), '"New app: " should read "New app: <App>"');
  assert.equal(titleProblem('update', 'Update Miroji to 1.8.0'), null);
  assert.equal(titleProblem('update', 'Update Miroji'), '"Update Miroji" should read "Update <App> to <version>"');
  assert.equal(titleProblem('update', 'Miroji 1.8.0'), '"Miroji 1.8.0" should read "Update <App> to <version>"');
  assert.equal(titleProblem('text', 'anything'), null);
});
