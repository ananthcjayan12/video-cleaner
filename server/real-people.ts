/**
 * Real people in AI reels (owner, 2026-12-11). Doctor Files (Jithu) features REAL doctors and clinics. The AI
 * pictures made up "Dr. Aryan Mehta", a "BrightSmile Dental Clinic" and an AI dental team for the Wayanad clinic, even
 * when the creator's note said "no AI images of the doctor, show the uploaded screenshot". The rules here are enforced
 * in code (server/hybrid-reel.ts), and the guard below goes into every AI picture request. Owner, 2026-12-12: only
 * named people and institutions (a doctor, a clinic, a hospital, their page) are protected, not places, and the rest of
 * the reel keeps its AI pictures; the creator's own photos and clips about them come first and may repeat.
 */

/** Added to every AI picture request: AI never shows (or invents) a real person, clinic, account or sign board. */
export const NO_REAL_PEOPLE = 'NO REAL OR NAMED PEOPLE: every person in it is an anonymous stranger, never a specific real doctor, creator or patient, and never meant as the doctor or clinic the reel is about. No person\'s name, no @handle, account or profile name, no profile photo, and no clinic, hospital or shop name, sign board or logo anywhere (on a phone screen any account name is a plain placeholder such as "your_clinic"). Names of apps and tools are fine.';

/** Words that are part of many clinic names, so on their own they do not identify one (a name needs a rarer word). */
const COMMON = new Set(['dr', 'doctor', 'dental', 'dentist', 'care', 'clinic', 'clinics', 'hospital', 'eye', 'skin', 'hair', 'smile', 'smiles', 'the', 'and', 'centre', 'center', 'speciality', 'specialty', 'multispeciality', 'health', 'healthcare', 'medical', 'ayurveda', 'ayurvedic', 'cosmetic', 'family', 'kids', 'child', 'mt', 'md', 'bds', 'mds', 'mbbs',
  // Apps and words about pages are never a person: a real-name check on them would block every Instagram picture.
  'instagram', 'insta', 'google', 'whatsapp', 'facebook', 'youtube', 'reel', 'reels', 'page', 'profile', 'account', 'team']);

const norm = (text: string) => text.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

/** The rare words of a name ("Dr. Shamna MT" → shamna; "Vaduvanchal Dental Care" → vaduvanchal). */
export function nameKeys(name: string) {
  return [...new Set(norm(name).split(' ').filter((word) => word.length >= 3 && !COMMON.has(word)))];
}

/** True when the text names any of these real people or places (by one of their rare words). */
export function mentionsAny(text: string, names: string[]) {
  const words = new Set(norm(text).split(' '));
  return names.some((name) => nameKeys(name).some((key) => words.has(key)));
}

/**
 * Names the creator's note protects: "quoted names" and "Dr <Name>" (English or Malayalam ഡോക്ടർ / ഡോ.). The director
 * also lists the real names it hears in the voice-over; both lists are checked.
 */
export function protectedNames(notes: string) {
  const found = new Set<string>();
  // A quote is a name only if it reads like one: English words that all start with a capital ("Vaduvanchal Dental
  // Care"), or a short Malayalam name. Quoted lines of the voice-over ('come looking for this Doctor') are not names.
  const looksLikeName = (text: string) => /^(?:Dr\.?\s+)?[A-Z][\w&'’-]*(?:\s+(?:[A-Z][\w&'’-]*|of|and|&))*$/.test(text) || /^[\u0D00-\u0D7F]+(?:\s[\u0D00-\u0D7F]+){0,2}$/.test(text);
  // Quotes count only in a sentence about showing or naming someone ('When "Advansal Dental Care" is mentioned, show…').
  const aboutShowing = /mention|show|screenshot|image|picture|photo|profile|name|ചിത്ര|ഫോട്ടോ|പറയുമ്പോൾ/i;
  for (const sentence of notes.replace(/\b(Dr|Mr|Mrs|Ms|St)\./g, '$1 ').split(/(?<=[.!?\n])\s*/)) {
    if (!aboutShowing.test(sentence.replace(/["“”'][^"“”'\n]*["“”']/g, ' '))) continue; // the words around the quote, not in it
    for (const match of sentence.matchAll(/["“”']([^"“”'\n]{3,60})["“”']/g)) if (looksLikeName(match[1].trim())) found.add(match[1].trim());
  }
  for (const match of notes.matchAll(/\b(?:Dr\.?|Doctor)\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]*){0,2})/g)) found.add(match[1].trim());
  for (const match of notes.matchAll(/(?:ഡോക്ടർ|ഡോ\.)\s*([ഀ-ൿ]+(?:\s[ഀ-ൿ]+)?)/g)) found.add(match[1].trim());
  // Keep what reads like a name: 1-5 words, not a short code word in capitals ("PDF", "DM", "LINK").
  return [...found].filter((name) => nameKeys(name).length && name.split(/\s+/).length <= 5 && !/^[A-Z0-9]{1,6}$/.test(name));
}
