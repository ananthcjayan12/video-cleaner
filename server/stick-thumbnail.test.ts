import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  availablePoses, buildThumbReviewPrompt, buildThumbWriterPrompt, cleanHeadline, cleanHeadlineOptions, cleanThumbPlan, headlineLineHtml,
  JITHU_POSES, jithuPosePrompt, stickScriptText, thumbnailHtml, thumbScenePrompt, thumbTextFrom,
} from './stick-thumbnail.js';

test('headline: English in capitals, Malayalam kept, highlights only words in it (default: the Malayalam words)', () => {
  assert.deepEqual(cleanHeadline(['google മാത്രം മതിയോ?', ' patients  check 25 places '], ['25', 'missing']),
    { lines: ['GOOGLE മാത്രം മതിയോ?', 'PATIENTS CHECK 25 PLACES'], highlight: ['25'] });
  assert.deepEqual(cleanHeadline('google മാത്രം മതിയോ?\npatients check 25 places')!.highlight, ['മാത്രം', 'മതിയോ']);
  assert.equal(cleanHeadline([]), null);
  assert.equal(cleanHeadline(['X'.repeat(80)]), null);
});

test('options: duplicates and one-line options dropped, capped; plan keeps a known pose and valid icon places', () => {
  const options = cleanHeadlineOptions({ options: [
    { lines: ['A', 'B'], highlight: [], why: 'from line 1' }, { lines: ['a', 'b'], highlight: [] }, { lines: ['ONE LINE'] }, { lines: ['C', 'D'] }, { lines: ['E', 'F'] }, { lines: ['G', 'H'] },
  ] }, 3);
  assert.deepEqual(options.map((o) => o.lines.join('/')), ['A/B', 'C/D', 'E/F']);
  assert.equal(options[0].why, 'from line 1');
  const plan = cleanThumbPlan({ pose: 'dance', elements: [{ thing: 'a padlock', place: 'on the moon' }, { thing: ' ', place: 'left of him' }], screen: 'x', options: [{ lines: ['A', 'B'] }] }, JITHU_POSES);
  assert.equal(plan.pose, 'clasped'); assert.equal(plan.screen, undefined); // only the phone pose shows a screen
  assert.deepEqual(plan.elements, [{ thing: 'a padlock', place: 'right of him' }]);
  assert.throws(() => cleanThumbPlan({ pose: 'point', options: [] }, JITHU_POSES));
  assert.deepEqual(thumbTextFrom(plan, { lines: ['X', 'Y'], highlight: ['Y'] }), { lines: ['X', 'Y'], highlight: ['Y'], pose: 'clasped', elements: plan.elements });
});

test('the two passes carry the Manglish rules, the approved example and the bans; the reviewer sees every candidate', () => {
  const writer = buildThumbWriterPrompt('JITHU: hello', true, JITHU_POSES.slice(0, 2), 'Use the pointing pose');
  assert.match(writer, /GOOGLE മാത്രം മതിയോ\?" \/ "PATIENTS CHECK 25 PLACES"/);
  assert.match(writer, /NEVER: colon formulas/); assert.match(writer, /6 different headline options/);
  assert.match(writer, /clasped:/); assert.doesNotMatch(writer, /shocked:/); assert.match(writer, /Use the pointing pose/);
  const review = buildThumbReviewPrompt('script', false, [{ lines: ['A', 'B'], highlight: [] }, { lines: ['C', 'D'], highlight: [] }]);
  assert.match(review, /native Malayalam speaker/); assert.match(review, /1\. A \/ B/); assert.match(review, /2\. C \/ D/); assert.match(review, /best 3/);
  assert.match(jithuPosePrompt(JITHU_POSES[0]), /orange-tinted lenses/);
});

test('scene prompt has no headline; headline HTML shapes Malayalam and blue words; page layers Jithu over the text', () => {
  const scene = thumbScenePrompt({ lines: ['EMPTY CHAIRS?', 'FIX THIS FIRST'], highlight: ['FIRST'], pose: 'phone', elements: [{ thing: 'a falling red graph arrow', place: 'right of him' }], screen: 'a Google Maps card' });
  assert.match(scene, /phone's blank screen with: a Google Maps card/); assert.match(scene, /1\. a falling red graph arrow \(right of him\)/);
  assert.match(scene, /No headline/); assert.doesNotMatch(scene, /EMPTY CHAIRS/);
  assert.equal(headlineLineHtml('GOOGLE മാത്രം മതിയോ?', ['മാത്രം']), 'GOOGLE <span class="hi"><span class="ml">മാത്രം</span></span> <span class="ml">മതിയോ</span>?');
  assert.equal(headlineLineHtml('ADS-ൽ <₹50K>', []), 'ADS-<span class="ml">ൽ</span> &lt;₹50K&gt;');
  const text = { lines: ['GOOGLE മാത്രം മതിയോ?', 'PATIENTS CHECK 25 PLACES'], highlight: ['മാത്രം'], pose: 'count', elements: [] };
  const page = thumbnailHtml({ scene: '/tmp/s.jpg', person: '/tmp/p.png', headTop: 660, text, fontsDir: '/f' });
  assert.match(page, /class="l person"/); assert.match(page, /NotoSansMalayalam%5Bwdth,wght%5D\.ttf/); assert.match(page, /660 \+ last\.offsetHeight \* 0\.14/);
  assert.doesNotMatch(thumbnailHtml({ scene: '/tmp/s.jpg', headTop: 660, text, fontsDir: '/f' }), /class="l person"/);
});

test('script text: duo rows by speaker, solo plain words; poses only when their photo exists', async () => {
  const words = [{ start: 0, text: 'Doctor,' }, { start: 0.5, text: 'listen.' }, { start: 2, text: 'Enthaado!' }];
  assert.equal(stickScriptText({ style: 'vackachan-jithu', scenes: [{ at: 0, speaker: 'jithu' }, { at: 1.5, speaker: 'vackachan' }], words }), 'JITHU: Doctor, listen.\nVACKACHAN: Enthaado!');
  assert.equal(stickScriptText({ scenes: [{ at: 0 }], words }), 'Doctor, listen. Enthaado!');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'poses-'));
  await fs.writeFile(path.join(dir, 'pose-shocked.png'), 'x'); await fs.writeFile(path.join(dir, 'pose-clasped.png'), 'x');
  assert.deepEqual((await availablePoses(dir)).map((p) => p.id), ['clasped', 'shocked']);
  await fs.rm(dir, { recursive: true });
});
