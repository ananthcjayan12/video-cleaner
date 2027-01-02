import assert from 'node:assert/strict';
import test from 'node:test';
import { applyEdits, changePrompt, repickPoses, sampleTopics } from './clinic-onboard.js';
import { cleanClinic, cleanSetupDoctors, emptySteps, type ClinicSetup } from './clinic-setup.js';

function sample(): ClinicSetup {
  const [doctor] = cleanSetupDoctors([{ name: 'Dr. Asha Nair', degrees: 'BDS', pronoun: 'she' }]);
  Object.assign(doctor, { voiceId: 'v', voicePick: 'natural', faces: [{ id: 'f1', file: 'f1.png', keep: true }], poses: [{ id: 'p1', file: 'a.png', label: 'pointing', keep: true }, { id: 'p2', file: 'b.png', label: 'smile', keep: true }] });
  return { key: 'c1', stage: 'kit', clinic: cleanClinic({ clinicName: 'X Dental', phone: '9847000000', place: 'Kochi' }), doctors: [doctor], steps: emptySteps(), topics: [], createdAt: '', updatedAt: '',
    samples: [{ id: 't1', doctor: 'asha', title: 'Brushing', idea: '', file: 's.jpg', text: { lines: ['A', 'B'], highlight: [], pose: 'p2' } }] };
}
test('a request changes only known fields, and says what was done', () => {
  const setup = sample(); const plan = applyEdits(setup, { edits: [{ field: 'degrees', target: 'asha', value: 'BDS, MDS' }, { field: 'phone', target: '', value: '98950 00000' }, { field: 'voice', target: 'asha', value: 'steady' }, { field: 'thumbnail', target: 't1', value: 'softer' }, { field: 'thumbnail', target: 't9', value: 'x' }, { field: 'workspaceId', target: '', value: 'other' }, { field: '__proto__', target: '', value: 'x' }], cannot: [{ ask: 'You asked for another coat.', needsVideo: true }] });
  assert.deepEqual(plan.did, ['Degrees: BDS, MDS', 'Phone: 98950 00000', 'Voice: steady', 'Thumbnail 1 made again']);
  assert.equal(setup.doctors[0].degrees, 'BDS, MDS'); assert.equal(setup.workspaceId, undefined); assert.ok(plan.card && plan.needsVideo); assert.deepEqual(plan.thumbnails, [{ id: 't1', request: 'softer' }]);
});
test('an unclear phone number and an empty name are not saved', () => {
  const setup = sample(); const plan = applyEdits(setup, { edits: [{ field: 'phone', target: '', value: '98 9' }, { field: 'name', target: 'asha', value: ' ' }] });
  assert.equal(setup.clinic.phone, '9847000000'); assert.equal(setup.doctors[0].name, 'Dr. Asha Nair'); assert.equal(plan.did.length, 0); assert.equal(plan.cannot.length, 1);
});
test('a picture left out leaves the thumbnail on another one; the last one stays', () => {
  const setup = sample(); applyEdits(setup, { edits: [{ field: 'dropPicture', target: 'asha', value: 'p2' }] });
  assert.deepEqual(repickPoses(setup).map((item) => item.text.pose), ['p1']);
  const plan = applyEdits(setup, { edits: [{ field: 'dropPicture', target: 'asha', value: 'p1' }, { field: 'dropFace', target: 'asha', value: 'f1' }] });
  assert.equal(setup.doctors[0].poses![0].keep, true); assert.equal(plan.cannot.length, 2); assert.match(changePrompt(setup, 'x'), /1 = p1 \(pointing\)/);
});
test('samples: the first topics, every doctor at least once', () => {
  const topics = ['a', 'a', 'a', 'a', 'b'].map((doctor, i) => ({ doctor, i }));
  assert.deepEqual(sampleTopics(topics, ['a', 'b']).map((topic) => topic.i), [0, 1, 4]); assert.equal(sampleTopics(topics.slice(0, 2), ['a']).length, 2);
});
