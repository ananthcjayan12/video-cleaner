import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  availablePoses, buildThumbReviewPrompt, buildThumbWriterPrompt, cleanHeadline, cleanHeadlineOptions, cleanThumbPlan, headlineLineHtml,
  JITHU_POSES, jithuPosePrompt, layoutLines, stickScriptText, thumbnailHtml,
} from './stick-thumbnail.js';

test('headline: English in capitals, Malayalam kept, highlights only words in it (default: the Malayalam words)', () => {
  assert.deepEqual(cleanHeadline(['google മാത്രം മതിയോ?', ' patients  check 25 places '], ['25', 'missing']),
    { lines: ['GOOGLE മാത്രം മതിയോ?', 'PATIENTS CHECK 25 PLACES'], highlight: ['25'] });
  assert.deepEqual(cleanHeadline('google മാത്രം മതിയോ?\npatients check 25 places')!.highlight, ['മാത്രം', 'മതിയോ']);
  assert.equal(cleanHeadline([]), null);
  assert.equal(cleanHeadline(['X'.repeat(80)]), null);
});

test('options: duplicates and one-line options dropped, capped; plan keeps a known pose', () => {
  const options = cleanHeadlineOptions({ options: [
    { lines: ['A', 'B'], highlight: [], why: 'from line 1' }, { lines: ['a', 'b'], highlight: [] }, { lines: ['ONE LINE'] }, { lines: ['C', 'D'] }, { lines: ['E', 'F'] }, { lines: ['G', 'H'] },
  ] }, 3);
  assert.deepEqual(options.map((o) => o.lines.join('/')), ['A/B', 'C/D', 'E/F']);
  assert.equal(options[0].why, 'from line 1');
  assert.equal(cleanThumbPlan({ pose: 'dance', options: [{ lines: ['A', 'B'] }] }, JITHU_POSES).pose, 'consult');
  assert.equal(cleanThumbPlan({ pose: 'waiting', options: [{ lines: ['A', 'B'] }] }, JITHU_POSES).pose, 'waiting');
  assert.throws(() => cleanThumbPlan({ pose: 'waiting', options: [] }, JITHU_POSES));
});

test('the two passes carry the Manglish rules, the approved example and the bans; the reviewer sees every candidate', () => {
  const writer = buildThumbWriterPrompt('JITHU: hello', true, JITHU_POSES.slice(0, 2), 'Use the pointing pose');
  assert.match(writer, /GOOGLE \/ മാത്രം മതിയോ\?/); assert.match(writer, /3 to 6 words/);
  assert.match(writer, /NEVER: colon formulas/); assert.match(writer, /6 different headline options/);
  assert.match(writer, /consult-point:/); assert.doesNotMatch(writer, /waiting:/); assert.match(writer, /Use the pointing pose/);
  // The request comes before the script and wins over the rules; the problem must be clear without the reel.
  assert.ok(writer.indexOf("THE OWNER'S REQUEST") < writer.indexOf('The reel script:')); assert.match(writer, /the request wins/);
  assert.match(writer, /MEANING FIRST/); assert.match(writer, /every option follows the owner's request/);
  assert.doesNotMatch(buildThumbWriterPrompt('JITHU: hello', true, JITHU_POSES.slice(0, 2)), /OWNER'S REQUEST|\n\n\n/);
  const review = buildThumbReviewPrompt('script', false, [{ lines: ['A', 'B'], highlight: [] }, { lines: ['C', 'D'], highlight: [] }]);
  const asked = buildThumbReviewPrompt('script', false, [{ lines: ['A', 'B'], highlight: [] }], 'show the problem');
  assert.match(asked, /Throw out every option that does not follow the owner's request/); assert.match(asked, /MEANING FIRST/);
  assert.match(review, /native Malayalam speaker/); assert.match(review, /1\. A \/ B/); assert.match(review, /2\. C \/ D/); assert.match(review, /best 3/);
  assert.match(jithuPosePrompt(JITHU_POSES[0]), /orange-tinted lenses/);
});

test('headline HTML shapes Malayalam and blue words; page layers Jithu over the text', () => {
  assert.equal(headlineLineHtml('GOOGLE മാത്രം മതിയോ?', ['മാത്രം']), 'GOOGLE <span class="hi"><span class="ml">മാത്രം</span></span> <span class="ml">മതിയോ</span>?');
  assert.equal(headlineLineHtml('ADS-ൽ <₹50K>', []), 'ADS-<span class="ml">ൽ</span> &lt;₹50K&gt;');
  assert.deepEqual(layoutLines(['GOOGLE', 'PATIENTS CHECK ALL 25 PLACES TODAY']), ['GOOGLE', 'PATIENTS CHECK ALL', '25 PLACES TODAY']);
  const text = { lines: ['GOOGLE', 'മാത്രം മതിയോ?'], highlight: ['മാത്രം'], pose: 'consult' };
  const page = thumbnailHtml({ scene: '/tmp/s.jpg', person: '/tmp/p.png', headTop: 660, text, fontsDir: '/f' });
  assert.match(page, /class="l person"/); assert.match(page, /NotoSansMalayalam%5Bwdth,wght%5D\.ttf/); assert.match(page, /660 \+ last\.offsetHeight \* 0\.14/);
  assert.match(thumbnailHtml({ scene: '/tmp/s.jpg', person: '/tmp/p.png', headTop: 660, text: { ...text, lines: ['മാത്രം മതിയോ?', 'GOOGLE'] }, fontsDir: '/f' }), /offsetHeight \* 0\.3/);
  assert.doesNotMatch(thumbnailHtml({ scene: '/tmp/s.jpg', headTop: 660, text, fontsDir: '/f' }), /class="l person"/);
});

test('a photo with the head high in the frame slides down so the headline keeps its room', () => {
  const text = { lines: ['ഏത് CROWN', 'വേണം?'], highlight: ['ഏത്'], pose: 'count', badge: 'TIER LIST' };
  const high = thumbnailHtml({ scene: '/tmp/s.jpg', person: '/tmp/p.png', headTop: 456, text, fontsDir: '/f' });
  assert.match(high, /class="l bg fill"/); assert.match(high, /class="l bg down" style="top:184px"/); assert.match(high, /class="l person" style="top:184px"/);
  assert.match(high, /640 \+ last\.offsetHeight/);
  assert.match(thumbnailHtml({ scene: '/tmp/s.jpg', person: '/tmp/p.png', headTop: 320, text, fontsDir: '/f' }), /style="top:200px"/); // at most 200 px
  const low = thumbnailHtml({ scene: '/tmp/s.jpg', person: '/tmp/p.png', headTop: 700, text, fontsDir: '/f' });
  assert.doesNotMatch(low, /class="l bg fill"|style="top:/);
});

test('script text: duo rows by speaker, solo plain words; poses only when their photo exists', async () => {
  const words = [{ start: 0, text: 'Doctor,' }, { start: 0.5, text: 'listen.' }, { start: 2, text: 'Enthaado!' }];
  assert.equal(stickScriptText({ style: 'vackachan-jithu', scenes: [{ at: 0, speaker: 'jithu' }, { at: 1.5, speaker: 'vackachan' }], words }), 'JITHU: Doctor, listen.\nVACKACHAN: Enthaado!');
  assert.equal(stickScriptText({ scenes: [{ at: 0 }], words }), 'Doctor, listen. Enthaado!');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'poses-'));
  await fs.writeFile(path.join(dir, 'pose-waiting.png'), 'x'); await fs.writeFile(path.join(dir, 'pose-consult.png'), 'x');
  assert.deepEqual((await availablePoses(dir)).map((p) => p.id), ['consult', 'waiting']);
  await fs.rm(dir, { recursive: true });
});

test('Ananthu thumbnails: own poses, business-owner Manglish rules, key word as a white block', async () => {
  const { ANANTHU, buildThumbWriterPrompt: write, buildThumbReviewPrompt: review, jithuPosePrompt: posePrompt, thumbnailHtml: html } = await import('./stick-thumbnail.js');
  const writer = write('AI-യോട് ചുമ്മാ ചോദിച്ചാൽ', false, ANANTHU.poses.slice(0, 2), undefined, ANANTHU);
  assert.match(writer, /Ananthu at his desk/); assert.match(writer, /desk-explain/); assert.doesNotMatch(writer, /clinic owner/i);
  assert.match(review('s', false, [{ lines: ['A', 'B'], highlight: [] }], undefined, ANANTHU), /business owner would stop/);
  assert.match(posePrompt(ANANTHU.poses[0], ANANTHU), /black rectangular glasses with clear lenses/);
  const page = html({ scene: '/s.jpg', headTop: 660, text: { pose: 'point', lines: ['AI-യോട്', 'ചോദിക്കല്ലേ'], highlight: ['ചോദിക്കല്ലേ'] }, fontsDir: '/f', hi: 'block' });
  assert.match(page, /\.hi\{color:#0B0B0C;background:#fff/); assert.doesNotMatch(page, /#3B7BFF/);
});

test('series label: Ananthu and Jithu writers are told to label parts; a persona without a rule gets none; the page draws it above the headline', async () => {
  const { ANANTHU, JITHU_POSES: poses, buildThumbWriterPrompt: write, cleanHeadline: clean, thumbnailHtml: html } = await import('./stick-thumbnail.js');
  const writer = write('Last part-ൽ പറഞ്ഞ ERPNext', false, ANANTHU.poses.slice(0, 1), undefined, ANANTHU, 'ERPNext Part 2 · install');
  assert.match(writer, /ERPNEXT · PART 2/); assert.match(writer, /reel's title: "ERPNext Part 2/); assert.match(writer, /3 to 6 words/);
  assert.match(write('s', false, poses.slice(0, 1)), /badge: the small label/);
  assert.match(write('s', false, poses.slice(0, 1), undefined, { ...ANANTHU, badgeRule: undefined }), /badge: always an empty string/);
  assert.equal(clean(['erpnext', '30 min-ൽ install?'], [], ' erpnext · part 2 ')!.badge, 'ERPNEXT · PART 2');
  assert.equal(clean(['a', 'b'])!.badge, undefined);
  const text = { pose: 'point', lines: ['ERPNEXT', 'FREE ആണോ?'], highlight: ['ആണോ?'], badge: 'ERPNEXT · PART 1' };
  assert.match(html({ scene: '/s.jpg', headTop: 660, text, fontsDir: '/f', hi: 'block' }), /<div class="badge">ERPNEXT · PART 1<\/div><div class="line">/);
});

test('thumbnail variety: recent photos are skipped, the look rotates, photos carry their own place and clothes', async () => {
  const { ANANTHU, ANANTHU_POSES, freshPoses, jithuPosePrompt: posePrompt, nextThumbLook, thumbnailHtml: html } = await import('./stick-thumbnail.js');
  const poses = ANANTHU_POSES.slice(0, 6);
  // The last thumbnails used phone and shocked: neither is offered.
  assert.deepEqual(freshPoses(poses, ['phone', 'shocked']).map((p) => p.id), ['desk-explain', 'point', 'thinking', 'count']);
  // Too few left: the oldest recent photo comes back first, never fewer than 4 to choose from.
  assert.equal(freshPoses(poses, ['phone', 'shocked', 'count', 'thinking', 'point']).length, 4);
  assert.ok(!freshPoses(poses, ['phone', 'shocked', 'count', 'thinking', 'point']).some((p) => p.id === 'phone'));
  assert.equal(freshPoses(poses, []).length, 6);
  // A set of 3 photos: the latest one is never offered again right away. A single photo always stays.
  assert.deepEqual(freshPoses(poses.slice(0, 3), [poses[1].id, poses[0].id]).map((p) => p.id), [poses[0].id, poses[2].id]);
  assert.equal(freshPoses(poses.slice(0, 1), [poses[0].id]).length, 1);
  // Looks: never the same as the latest two.
  assert.equal(nextThumbLook([]), 'block');
  assert.equal(nextThumbLook([undefined]), 'tilt'); // older thumbnails (no look saved) were block
  assert.equal(nextThumbLook(['tilt', undefined]), 'yellow');
  assert.equal(nextThumbLook(['yellow', 'tilt']), 'block');
  // A photo with its own place and clothes; the old ones keep the studio and the black t-shirt.
  const cafe = posePrompt(ANANTHU_POSES.find((p) => p.id === 'cafe')!, ANANTHU);
  assert.match(cafe, /He wears a light grey hoodie\./); assert.doesNotMatch(cafe, /black crew-neck/);
  assert.match(cafe, /Kochi cafe/); assert.match(cafe, /top 38%/); assert.doesNotMatch(cafe, /home tech studio/);
  assert.match(posePrompt(ANANTHU_POSES[0], ANANTHU), /black crew-neck t-shirt[\s\S]*home tech studio/);
  assert.equal(new Set(ANANTHU_POSES.map((p) => p.id)).size, ANANTHU_POSES.length);
  const text = { pose: 'point', lines: ['FB LEAD', 'ആരും വിളിച്ചില്ല'], highlight: ['ആരും'] };
  assert.match(html({ scene: '/s.jpg', headTop: 700, text: { ...text, look: 'tilt' }, fontsDir: '/f', hi: 'block' }), /rotate\(-3deg\)[\s\S]*\.hi\{color:#E11D2E\}/);
  assert.match(html({ scene: '/s.jpg', headTop: 700, text: { ...text, look: 'yellow' }, fontsDir: '/f', hi: 'block' }), /\.hi\{color:#FFD60A/);
  assert.match(html({ scene: '/s.jpg', headTop: 700, text, fontsDir: '/f', hi: 'block' }), /\.hi\{color:#0B0B0C;background:#fff/);
  // An older thumbnail saved with Jithu's blue look still sets it in blue.
  assert.match(html({ scene: '/s.jpg', headTop: 700, text: { ...text, look: 'blue' }, fontsDir: '/f', hi: 'block' }), /\.hi\{color:#3B7BFF/);
  const { JITHU, JITHU_POSES, personaLooks, buildThumbWriterPrompt: writeFor } = await import('./stick-thumbnail.js');
  // Jithu follows Ananthu's style (owner, 2026-12-09): white block, tilt and yellow, a small label, 3 to 6 words.
  assert.deepEqual(personaLooks(JITHU), ['block', 'tilt', 'yellow']);
  assert.equal(nextThumbLook(['blue', 'blue'], personaLooks(JITHU)), 'block');
  const jithuPrompt = writeFor('JITHU: hello', false, JITHU_POSES.slice(0, 2), undefined, JITHU);
  assert.match(jithuPrompt, /small label above it/); assert.match(jithuPrompt, /CLINIC GROWTH · PART 2/); assert.match(jithuPrompt, /3 to 6 words/);
  const call = posePrompt(JITHU_POSES.find((p) => p.id === 'phone-call')!, JITHU);
  assert.match(call, /orange-tinted lenses/); assert.match(call, /navy blue t-shirt/); assert.match(call, /reception of a bright/); assert.doesNotMatch(call, /operatory lamp/);
  assert.match(posePrompt(JITHU_POSES[0], JITHU), /after hours/); // the clinic set keeps its own light
  assert.equal(new Set(JITHU_POSES.map((p) => p.id)).size, JITHU_POSES.length);
});

test('Pooja persona: her own clothes per pose, dental poses, health rules for the headline', async () => {
  const { POOJA, POOJA_POSES, jithuPosePrompt, buildThumbReviewPrompt } = await import('./stick-thumbnail.js');
  const brush = POOJA_POSES.find((pose) => pose.id === 'brush')!;
  const prompt = jithuPosePrompt(brush, POOJA);
  assert.match(prompt, /She wears teal blue V-neck dental scrubs/);
  assert.doesNotMatch(prompt, /navy blue V-neck dental scrubs/);
  assert.match(jithuPosePrompt(POOJA_POSES[0], POOJA), /She wears navy blue V-neck dental scrubs/);
  assert.ok(new Set(POOJA_POSES.map((pose) => pose.id)).size === POOJA_POSES.length);
  assert.match(POOJA.rules, /no promises/);
  assert.match(buildThumbReviewPrompt('script', false, [{ lines: ['a', 'b'], highlight: [] }], undefined, POOJA), /a Malayali patient or parent/);
});

test('story icons (Jithu, Ananthu): planned with the headline, drawn as one Codex sheet, cut in two, placed clear of him', async () => {
  const { ANANTHU, JITHU, POOJA, cleanThumbIcons, iconSpots, makeThumbIcons, thumbWriterSchema, thumbReviewSchema, thumbIconSheetPrompt } = await import('./stick-thumbnail.js');
  assert.ok(ANANTHU.icons && JITHU.icons && !POOJA.icons);
  assert.ok((thumbWriterSchema(ANANTHU).required as readonly string[]).includes('icons')); assert.ok(!(thumbReviewSchema(POOJA).required as readonly string[]).includes('icons'));
  const writer = buildThumbWriterPrompt('s', false, JITHU_POSES.slice(0, 1), undefined, ANANTHU);
  assert.match(writer, /icons: exactly 2 small pictures/); assert.match(writer, /12K FOLLOWERS/);
  assert.doesNotMatch(buildThumbWriterPrompt('s', false, JITHU_POSES.slice(0, 1), undefined, POOJA), /icons: exactly 2/);
  const review = buildThumbReviewPrompt('s', false, [{ lines: ['A', 'B'], highlight: [] }], undefined, ANANTHU, undefined, [{ picture: 'a key', label: 'PASSWORD?' }, { picture: 'x', label: 'Y' }]);
  assert.match(review, /"a key" \/ "PASSWORD\?"/);
  assert.deepEqual(cleanThumbIcons({ icons: [{ picture: ' a  key ', label: 'password?' }, { picture: 'lock', label: 'staff' }] }), [{ picture: 'a key', label: 'PASSWORD?' }, { picture: 'lock', label: 'STAFF' }]);
  assert.equal(cleanThumbIcons({ icons: [{ picture: 'a key', label: 'X' }] }), undefined);
  assert.match(thumbIconSheetPrompt([{ picture: 'IG icon', label: 'A' }, { picture: 'gold key', label: 'B' }]), /LEFT icon[^\n]*IG icon[\s\S]*RIGHT icon[^\n]*gold key[\s\S]*No text/);

  // A person filling the middle and the right side low down: the right tile goes higher, the left one stays near his face.
  const alpha = new Uint8Array(108 * 192);
  for (let y = 60; y < 192; y++) for (let x = 30; x < 78; x++) alpha[y * 108 + x] = 255;
  for (let y = 120; y < 192; y++) for (let x = 78; x < 108; x++) alpha[y * 108 + x] = 255;
  const [left, right] = iconSpots(alpha, 650);
  assert.equal(left, 930); assert.ok(right + 270 <= 1200, `right ${right}`); assert.ok(right >= 730);

  // One sheet (two coloured squares on white) → two square icon files with the labels.
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'icons-'));
  const { execFileSync } = await import('node:child_process');
  const files = await makeThumbIcons({ icons: [{ picture: 'a', label: '12K FOLLOWERS' }, { picture: 'b', label: 'PASSWORD?' }], ffmpegBin: 'ffmpeg', outDir: dir,
    draw: async (_prompt, out) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=white:s=1536x1024', '-vf', 'drawbox=x=200:y=300:w=380:h=420:color=red:t=fill,drawbox=x=1000:y=280:w=300:h=300:color=blue:t=fill', '-frames:v', '1', out]) });
  assert.deepEqual(files.map((f) => f.label), ['12K FOLLOWERS', 'PASSWORD?']);
  for (const f of files) assert.match(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f.file]).toString().trim(), /^400,400$/);
  const page = thumbnailHtml({ scene: '/s.jpg', person: '/p.png', headTop: 700, text: { pose: 'point', lines: ['A', 'B'], highlight: [], icons: files }, fontsDir: '/f', iconTops: [900, 1000] });
  assert.match(page, /class="ic" style="left:46px;top:900px[\s\S]*12K FOLLOWERS[\s\S]*right:46px;top:1000px[\s\S]*class="l person"/);
  assert.doesNotMatch(thumbnailHtml({ scene: '/s.jpg', headTop: 700, text: { pose: 'point', lines: ['A', 'B'], highlight: [] }, fontsDir: '/f' }), /class="ic"/);
  // The cut-out's alpha (a transparent PNG with an opaque block in the middle) reads as 108x192.
  const { personAlpha } = await import('./stick-thumbnail.js');
  const cut = path.join(dir, 'cut.png');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=white:s=1080x1920', '-vf', "format=rgba,geq=r=255:g=255:b=255:a='if(between(X,300,780)*gte(Y,600),255,0)'", '-frames:v', '1', cut]);
  const read = await personAlpha('ffmpeg', cut);
  assert.equal(read.length, 108 * 192); assert.ok(read[100 * 108 + 54] > 200); assert.ok(read[100 * 108 + 5] < 50);
  await fs.rm(dir, { recursive: true, force: true });
});
