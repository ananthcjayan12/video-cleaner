import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { chooseDoctor, cleanDoctors, namedDoctor, readDoctor, saveDoctor, studioAs } from './clinic-doctors.js';
import { DEFAULT_STUDIO_SETTINGS, normalizeStudioSettings } from './stick-narration.js';

const doctors = cleanDoctors([
  { id: 'bastin', name: 'Dr. Bastin Cherian', pronoun: 'he', topics: 'root canal, implants', cloneVoiceId: '41jLQrgVsvvDuSmATJvA', faceLooks: ['b1.png', 'b2.png'] },
  { id: 'alda', name: 'Dr. Alda Davis', pronoun: 'she', topics: "children's teeth", cloneVoiceId: 'Sqyhq4QvwI8EnhY3kuAR', voiceSettings: { stability: 1 }, faceLooks: ['a1.png', '../x.png'] },
  { id: 'alda', name: 'Twice' }, { id: 'Bad Id', name: 'X' },
]);
const never = async () => { throw new Error('the AI must not be asked'); };

test('the list is cleaned: one entry per id, only safe face files', () => {
  assert.deepEqual(doctors.map((d) => d.id), ['bastin', 'alda']);
  assert.deepEqual(doctors[1].faceLooks, ['a1.png']);
});
test('a doctor never keeps the other one\'s voice, faces or voice setting', () => {
  const base = normalizeStudioSettings({ ...DEFAULT_STUDIO_SETTINGS, voiceEngine: 'elevenlabs', cloneVoiceId: '41jLQrgVsvvDuSmATJvA', faceLook: 'b1.png', faceLooks: ['b2.png'], cloneStability: 0.3 });
  const alda = studioAs(base, doctors[1]);
  assert.equal(alda.cloneVoiceId, 'Sqyhq4QvwI8EnhY3kuAR'); assert.equal(alda.cloneStability, 1); assert.equal(alda.faceLook, 'a1.png'); assert.deepEqual(alda.faceLooks, []);
  assert.equal(studioAs(base, doctors[0]).cloneStability, undefined);
  assert.equal(studioAs(base), base);
  const bare = studioAs(base, { id: 'new', name: 'Dr. New' }); assert.equal(bare.cloneVoiceId, ''); assert.equal(bare.faceLook, '');
});
test('asked for, then named in the script, then by topic, then the first', async () => {
  const script = { title: 'Milk teeth', lines: ['കുട്ടികളുടെ പല്ല്'] };
  assert.equal((await chooseDoctor({ doctors, asked: 'alda', script, ask: never }))?.id, 'alda');
  assert.equal((await chooseDoctor({ doctors, script: { lines: ['ഞാൻ Dr. Alda Davis, co-founder'] }, ask: never }))?.id, 'alda');
  assert.equal(namedDoctor(doctors, { lines: ['Dr. Bastin and Dr. Alda'] }), undefined);
  assert.equal((await chooseDoctor({ doctors, script, ask: async () => ({ doctor: 'alda' }) }))?.id, 'alda');
  assert.equal((await chooseDoctor({ doctors, script, ask: async () => ({ doctor: 'someone' }) }))?.id, 'bastin');
  assert.equal(await chooseDoctor({ doctors: [], asked: 'alda', script, ask: never }), undefined);
});
test('the choice is kept in a folder', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doctor-'));
  assert.equal(await readDoctor(dir, doctors), undefined);
  await saveDoctor(dir, doctors[1]); assert.equal((await readDoctor(dir, doctors))?.id, 'alda');
  await fs.rm(dir, { recursive: true });
});
