import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanClinic, cleanFrames, cleanSetupDoctors, cleanTopics, emptySteps, firstDayOf, headroom, kitDoctor, kitProblems, missingDetails, samplePiece, setupKey, speechPieces, type ClinicSetup } from './clinic-setup.js';

const now = new Date('2026-12-22T19:00:00Z'); // 23 Dec in India (Wednesday)
test('the first day is the one asked for, else the next Monday in India', () => {
  assert.equal(firstDayOf('2026-12-30', now), '2026-12-30'); assert.equal(firstDayOf('2026-12-22', now), '2026-12-28'); assert.equal(firstDayOf('soon', now), '2026-12-28');
});
test('a clinic key can never leave the setups folder', () => { assert.throws(() => setupKey('../x')); assert.throws(() => setupKey('')); assert.equal(setupKey('c_12'), 'c_12'); });
test('details: one id per doctor, kept when edited; what is missing is named', () => {
  const doctors = cleanSetupDoctors([{ name: 'Dr. Asha Nair', videos: [{ uploadId: 'abcdef123', name: 'a.mp4' }, { uploadId: '../../x' }] }, { name: 'Dr Asha Menon' }, { name: ' ' }]);
  assert.deepEqual(doctors.map((d) => d.id), ['asha', 'asha-2']); assert.equal(doctors[0].videos.length, 1);
  assert.equal(cleanSetupDoctors([{ id: 'asha', name: 'Dr. Asha N' }], doctors)[0].videos.length, 1);
  const clinic = cleanClinic({ clinicName: 'X', phone: '1', place: 'Kochi' });
  assert.deepEqual(missingDetails({ clinic, doctors }), ['what Dr. Asha Nair talks about', 'a video of Dr Asha Menon', 'what Dr Asha Menon talks about']);
});
test('only frames that exist are used, once each', () => {
  const got = cleanFrames({ wearing: 'a white coat', faces: [2, 2, 99, 0, 5], poses: [{ frame: 3, label: 'pointing' }, { frame: 3, label: 'again' }, { frame: 40, label: 'gone' }, { frame: 4, label: '' }] }, 10);
  assert.deepEqual(got.faces, [2, 5]); assert.deepEqual(got.poses, [{ frame: 3, label: 'pointing' }]);
  assert.equal(headroom(200), 240); assert.equal(headroom(700), 0);
});
test('voice: only the main speaker, in long pieces', () => {
  const say = (from: number, n: number, speaker: string) => Array.from({ length: n }, (_, i) => ({ text: i === n - 1 ? `w${i}.` : `w${i}`, start: from + i * 0.5, end: from + i * 0.5 + 0.4, speaker }));
  const spoken = [...say(0, 20, 'a'), ...say(10.2, 4, 'b'), ...say(13, 24, 'a')];
  const pieces = speechPieces(spoken); assert.equal(pieces.length, 2); assert.ok(pieces.every((p) => !(p.start < 11 && p.end > 11)));
  const sample = samplePiece(spoken, pieces[1])!; assert.ok(sample.end - sample.start >= 7 && sample.end - sample.start <= 14); assert.ok(sample.text.endsWith('.'));
});
test('the sample is not the greeting when there is more speech', () => {
  const spoken = Array.from({ length: 80 }, (_, i) => ({ text: i % 10 === 9 ? 'end.' : 'w', start: i * 0.5, end: i * 0.5 + 0.4 })); const sample = samplePiece(spoken, { start: 0, end: 40 })!;
  assert.equal(sample.start, 20); assert.ok(sample.end - sample.start >= 7);
});
test('the kit needs a face, a picture and a picked voice for every doctor; the pick becomes the setting', () => {
  const [doctor] = cleanSetupDoctors([{ name: 'Dr. Asha Nair', degrees: 'BDS', role: 'Dentist', pronoun: 'she' }]); const clinic = cleanClinic({ clinicName: 'X Dental', place: 'Edappally, Kochi' });
  const setup: ClinicSetup = { key: 'c', stage: 'kit', clinic, doctors: [doctor], steps: emptySteps(), topics: [], createdAt: '', updatedAt: '' };
  assert.equal(kitProblems(setup).length, 3);
  Object.assign(doctor, { faces: [{ id: '1', file: 'a.png', keep: true }, { id: '2', file: 'b.png', keep: false }], poses: [{ id: 'p', file: 'p.png', label: 'x', keep: true }], voiceId: 'V'.repeat(20), voicePick: 'steady' });
  assert.deepEqual(kitProblems(setup), []); const made = kitDoctor(doctor, clinic);
  assert.deepEqual(made.faceLooks, ['a.png']); assert.equal(made.voiceSettings?.stability, 1); assert.deepEqual(made.nameStrip, { name: 'Dr. Asha Nair, BDS', role: 'Dentist', clinic: 'X Dental, Kochi', icon: 'tooth' });
  assert.equal(kitDoctor({ ...doctor, voicePick: 'natural' }, clinic).voiceSettings, undefined);
  assert.deepEqual(cleanTopics({ topics: [{ title: 'A', idea: 'b', doctor: 'nobody' }, { title: '' }] }, setup, 7), [{ title: 'A', idea: 'b', doctor: 'asha' }]);
});
