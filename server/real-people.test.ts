import assert from 'node:assert/strict';
import test from 'node:test';
import { asksNoAiPictures, mentionsAny, nameKeys, protectedNames } from './real-people.js';

test('asksNoAiPictures: a whole-reel ban, in the words the creator used on the Doctor Files reels', () => {
  assert.equal(asksNoAiPictures('Analyze the uploaded screenshots.\nDo not generate or display AI images.'), true);
  assert.equal(asksNoAiPictures('Show this screenshot everywhere that name is mentioned.\nDo not generate any other images.'), true);
  assert.equal(asksNoAiPictures('AI images വേണ്ട, എന്റെ screenshots മാത്രം'), true);
  assert.equal(asksNoAiPictures('no ai pictures in this one'), true);
});

test('asksNoAiPictures: a ban about one person, or other picture wishes, is not a whole-reel ban', () => {
  assert.equal(asksNoAiPictures('Do not use AI-generated images wherever "Suma Karthika" is mentioned.'), false);
  assert.equal(asksNoAiPictures('Do not generate and use an AI image of the doctor.'), false);
  assert.equal(asksNoAiPictures("Don't make the images too dark."), false);
  assert.equal(asksNoAiPictures('Use more pictures of kids brushing.'), false);
  assert.equal(asksNoAiPictures(''), false);
});

test('protectedNames: quoted names and Dr names from the note', () => {
  const names = protectedNames('When "Advansal Dental Care" is mentioned show the profile. Where the name Dr. Archana Anand is mentioned, show the screenshot. "ഡോക്ടർ സുമാ കാർത്തിക" too.');
  assert.ok(names.includes('Advansal Dental Care'));
  assert.ok(names.some((n) => n.startsWith('Archana Anand')));
  assert.ok(names.some((n) => n.includes('സുമാ')));
  assert.deepEqual(protectedNames('Comment "PDF" to get it'), []); // a keyword, not a person
  assert.deepEqual(protectedNames('"Dental Care"'), []); // only common words: identifies nobody
  // A topic that quotes a tool is not a person (it would block every picture of it).
  assert.deepEqual(protectedNames('Why every clinic needs "Google Business Profile" set up right.'), []);
  assert.deepEqual(nameKeys('Instagram Reels'), []);
});

test('mentionsAny: a rare word of the name, in English or Malayalam', () => {
  assert.deepEqual(nameKeys('Dr. Shamna MT, Dent Care Mannarkkad'), ['shamna', 'dent', 'mannarkkad']);
  assert.equal(mentionsAny('Hyper-realistic photo of Dr Shamna in her clinic', ['Dr. Shamna MT']), true);
  assert.equal(mentionsAny('a small dental team in Vaduvanchal, Wayanad', ['Vaduvanchal Dental Care']), true);
  assert.equal(mentionsAny('സുമാ കാർത്തിക ഡോക്ടറുടെ page', ['സുമാ കാർത്തിക']), true);
  assert.equal(mentionsAny('a dentist smiling in a bright dental clinic', ['Vaduvanchal Dental Care']), false);
});
