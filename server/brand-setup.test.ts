import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { brandFile, brandStatus, caricatureKeyframePrompt, CARICATURE_CLIPS, flowPrompt, plateAccent, removeFile, saveDetails, saveUpload, themeFromColour } from './brand-setup.js';
import { coverRequest } from './reel-cover.js';
import { loadBrandTheme, loadFreebies, loadMascots } from './brand-theme.js';

const withBrands = async (work: (dir: string) => Promise<void>) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'brand-setup-'));
  const before = process.env.VIDEO_CLEANER_BRANDS_DIR; process.env.VIDEO_CLEANER_BRANDS_DIR = dir;
  try { await work(dir); } finally { process.env.VIDEO_CLEANER_BRANDS_DIR = before; await fs.rm(dir, { recursive: true, force: true }); }
};
const luminance = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);

test('a theme from one brand colour runs from a near-black dark to a pale soft tint, like SmileCraft\'s teal', () => {
  const theme = themeFromColour('#2A8C8A');
  assert.ok(luminance(theme.dark) < luminance(theme.deep) && luminance(theme.deep) < luminance(theme.ribbon) && luminance(theme.ribbon) < luminance(theme.glow) && luminance(theme.glow) < luminance(theme.soft));
  for (const value of Object.values(theme)) assert.match(value, /^#[0-9A-F]{6}$/);
  assert.match(plateAccent('#2A8C8A'), /^#[0-9A-F]{6}$/);
});

test('details, PDFs and clips land where the reel reads them; removing a PDF updates freebies.json', async () => withBrands(async (dir) => {
  await saveDetails('clinic', { clinicName: 'Spine Care', pronoun: 'he', about: 'a physiotherapy clinic in Kochi', logo: { above: "Dr. Arun's", name: 'Spine Care', below: 'PHYSIOTHERAPY' }, colours: themeFromColour('#3F5BD8'), coverStyle: 'side' });
  const theme = await loadBrandTheme('clinic', { accent: '#000000', highlight: '#000000', onAccent: '#FFFFFF' } as never);
  assert.equal(theme.logo?.name, 'Spine Care'); assert.equal(theme.ribbon, themeFromColour('#3F5BD8').ribbon);
  await saveUpload('clinic', 'freebie', 'guide.pdf', Buffer.from('%PDF-1.4 test'), { keyword: 'posture!', title: 'Posture Guide', about: 'desk posture' });
  assert.deepEqual((await loadFreebies('clinic')).map((f) => f.keyword), ['POSTURE']);
  await assert.rejects(saveUpload('clinic', 'freebie', 'x.pdf', Buffer.from('not a pdf'), { keyword: 'X' }), /PDF/);
  await saveUpload('clinic', 'clip', 'nod.mp4', Buffer.from('video'), { clip: 'simple_nod' });
  const mascots = await loadMascots('clinic');
  assert.equal(mascots?.fallback, 'simple_nod'); assert.equal(mascots?.clips[0].loop, true);
  await removeFile('clinic', 'freebies/POSTURE.pdf');
  assert.deepEqual(await loadFreebies('clinic'), []);
  await assert.rejects(removeFile('clinic', 'theme.json'), /cannot be removed/);
  assert.throws(() => brandFile('clinic', '../other/avatar.png'), /Not found/);
  assert.throws(() => brandFile('clinic', 'clinic.json'), /Not found/);
  const status = await brandStatus('clinic');
  assert.equal(status.clinic.pronoun, 'he'); assert.equal(status.caricature.clips.length, 1);
  assert.ok(await fs.stat(path.join(dir, 'clinic', 'mascots', 'library.json')));
}));

test('a logo upload is also the cover logo; a clinic set up here gets covers in its own words and colours', async () => withBrands(async (dir) => {
  await saveDetails('clinic', { pronoun: 'he', about: 'a physiotherapy clinic in Kochi', colours: { deep: '#102A6B', glow: '#A9B8FF' } });
  await saveUpload('clinic', 'logo', 'Logo.PNG', Buffer.from('png'));
  assert.ok(await fs.stat(path.join(dir, 'clinic', 'cover-refs', 'logo.png')));
  const face = path.join(dir, 'face.png'); await fs.writeFile(face, 'x');
  const request = (await coverRequest({ workDir: path.join(dir, 'reel'), workspaceId: 'clinic', text: { lines: ['a', 'b'], picture: 'p' }, style: 'side', face }))!;
  assert.match(request.prompt, /physiotherapy clinic in Kochi/); assert.match(request.prompt, /#A9B8FF/); assert.match(request.prompt, /Use HIM/);
  assert.doesNotMatch(request.prompt, /bindi|dentist/);
}));

test('the end-screen and Flow prompts keep the bottom free for the plate and the same picture at both ends', () => {
  const prompt = caricatureKeyframePrompt(CARICATURE_CLIPS[0], {}, { dark: '#000000', deep: '#111111', glow: '#FFFFFF' }, false);
  assert.match(prompt, /BOTTOM 28%/);
  const flow = flowPrompt({ clips: [{ id: 'simple_nod', upload: 'a.jpg', output: 'b.mp4', motion: 'nods' }], account: 'me@example.com', downloads: '/home/x/Downloads' });
  assert.match(flow, /SAME picture as the Start frame AND the End frame/); assert.match(flow, /Use ONLY me@example.com/); assert.match(flow, /simple_nod: picture a\.jpg -> save as b\.mp4/);
});
