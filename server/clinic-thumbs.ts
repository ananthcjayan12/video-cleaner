/**
 * Pose thumbnails for any clinic (owner, 2026-12-22: "thumbnail template images for rotation"). Pooja and Athira have
 * their own personas in stick-thumbnail.ts; every other clinic gets one from its details plus a set of REAL frames of
 * the doctor's own videos (never redrawn: "don't make any change in face"), kept in stick-studio/poses/<persona id>/
 * as pose-<id>.png with poses.json saying what each shows. No poses.json: the account keeps its normal cover.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ClinicInfo } from './brand-setup.js';
import type { ClinicDoctor } from './clinic-doctors.js';
import { personaPoseDir, type JithuPose, type ThumbPersona } from './stick-thumbnail.js';

export const clinicPersonaId = (workspaceId: string, doctor?: Pick<ClinicDoctor, 'id'>) => `c-${workspaceId}${doctor ? `--${doctor.id}` : ''}`.replace(/[^a-zA-Z0-9_-]/g, '');
export const isClinicPersona = (persona?: Pick<ThumbPersona, 'id'> | null) => Boolean(persona?.id.startsWith('c-'));

const WORDS: Record<string, { english: string; malayalam: string; tags: string; objects: string }> = {
  dental: { english: 'BRUSH, ROOT CANAL, BRACES, ALIGNERS, IMPLANT, CLEANING, CAVITY, X-RAY, DOCTOR', malayalam: 'പല്ല്, മോണ, വേദന, കേട്, മഞ്ഞ, കുട്ടികൾ', tags: '"DENTAL TIP", "MYTH OR FACT", "KIDS\' TEETH"', objects: 'a toothbrush, a tube of toothpaste, a clear aligner, a dental X-ray, a sweet, a calendar, a clock' },
  physio: { english: 'BACK PAIN, NECK, KNEE, EXERCISE, POSTURE, PHONE, OFFICE, DOCTOR', malayalam: 'നടുവേദന, കഴുത്ത്, മുട്ട്, വേദന, ഇരിപ്പ്', tags: '"BACK CARE", "MYTH OR FACT", "EXERCISE"', objects: 'an office chair, a phone, a pillow, a school bag, a running shoe, a clock' },
  ayurveda: { english: 'SINUS, ALLERGY, DIET, SLEEP, STRESS, DOCTOR', malayalam: 'വേദന, ഉറക്കം, ഭക്ഷണം, എണ്ണ, കുട്ടികൾ', tags: '"AYURVEDA", "MYTH OR FACT", "DAILY HABIT"', objects: 'an amber bottle of herbal oil, a brass bowl of herbs, a pillow, a plate of food, a clock' },
  optometry: { english: 'PHONE, SCREEN, GLASSES, EYE DROPS, DRY EYES, DOCTOR', malayalam: 'കണ്ണ്, കാഴ്ച, എരിച്ചിൽ, കുട്ടികൾ', tags: '"EYE CARE", "MYTH OR FACT", "KIDS\' EYES"', objects: 'a phone glowing at night, a pair of glasses, an eye-drop bottle, a school bag' },
  nutrition: { english: 'DIET, PROTEIN, SUGAR, WEIGHT, RICE, BREAKFAST, DOCTOR', malayalam: 'ഭക്ഷണം, ചോറ്, മധുരം, തടി, കുട്ടികൾ', tags: '"DIET TIP", "MYTH OR FACT"', objects: 'a plate of rice, a glass of juice, a weighing scale, a clock, a fruit bowl' },
};

/** Headline rules for a clinic whose reels are in English (owner, 2026-12-25, GoAsian Wellness: guests from abroad and North India). */
const englishRules = (name: string) => [
  'LANGUAGE: ENGLISH ONLY. The viewers do not read Malayalam: no Malayalam script, no Malayalam or Hindi words, no Manglish. Known treatment names stay as they are (PANCHAKARMA, SHIRODHARA, ABHYANGA). Written in ALL CAPS.',
  'HOW THE HEADLINE MUST SOUND: like a friendly doctor talking to one guest, in short everyday English that people who speak English as a second language also understand at once. Never like a textbook, an advert or an AI-written title.',
  '- INFORMATIVE + CURIOUS: from the thumbnail alone a viewer must know WHAT the reel is about (name the problem, the habit or the treatment) AND feel a gap only the reel fills: a question they have themselves, or a common belief that is wrong. e.g. "PANCHAKARMA / IS NOT A MASSAGE". Never a vague teaser like "THIS IS WHY".',
  '- 3 to 6 words in total, on 2 lines. At most about 14 characters per line, so the letters stay big.',
  `- Start from what ${name} actually says in the script: reuse or shorten that phrase. Do not invent a new slogan.`,
  '- NEVER: colon formulas; idioms or slang a foreign guest may not know; rare or medical words without need; puns; emoji.',
  '- Health rules: only what the script says; no promises or claims ("painless", "best", "guaranteed", "100%", "cure"), no prices or offers, no numbers the doctor did not say.',
];

export function clinicPersona(options: { workspaceId: string; niche?: string; clinic: ClinicInfo; doctor?: ClinicDoctor; poses: JithuPose[]; english?: boolean }): ThumbPersona {
  const { clinic, doctor, english } = options; const words = WORDS[options.niche ?? 'dental'] ?? WORDS.dental;
  const full = doctor?.name || clinic.doctorName || clinic.clinicName || 'the doctor';
  const name = full.replace(/^(Dr\.?\s+\S+).*/i, '$1'); const place = [clinic.clinicName, clinic.place].filter(Boolean).join(', ') || 'a clinic in Kerala';
  const pronoun = doctor?.pronoun ?? clinic.pronoun; const their = pronoun === 'he' ? 'his' : pronoun === 'she' ? 'her' : 'their';
  return {
    id: clinicPersonaId(options.workspaceId, doctor), name, poses: options.poses, hi: 'block', icons: true, viewer: english ? 'a patient or guest who reads English' : 'a Malayali patient or parent', ...(english ? { english } : {}),
    identity: `The person facing the camera is ${full}, exactly as in the attached photo. Keep the face, hair, skin tone, clothes and expression exactly the same.`,
    light: 'SETTING AND LIGHT: the same place as in the attached photo.',
    about: () => `this Instagram Reel. ${full} of ${place} explains ${doctor?.topics || clinic.about || 'health problems and treatments'} to ordinary ${english ? 'people in simple spoken English' : 'Malayali families in simple spoken Malayalam'}`,
    scene: `a photo of ${name} in ${their} clinic`,
    rules: (english ? englishRules(name) : [
      'HOW THE HEADLINE MUST SOUND: like a friendly Malayali doctor talking to ordinary families on camera, in the everyday Malayalam people in Kerala actually speak and type. Never like a translated, textbook or AI-written title.',
      `- English for the words Malayalis normally say in English: ${words.english}, numbers. Written in ALL CAPS.`,
      `- Malayalam script for the everyday spoken words that carry the feeling: ${words.malayalam}, and question tags such as ഉണ്ടോ?, ആണോ?, ഇല്ലേ?, എന്താ?, ചെയ്യല്ലേ, മതിയോ?, വേണ്ട, കാരണം.`,
      '- INFORMATIVE + CURIOUS: from the thumbnail alone a viewer must know WHAT the reel is about (name the problem, the habit or the treatment) AND feel a gap only the reel fills. Never a vague teaser like "കാരണം ഇതാണ്".',
      '- 3 to 6 words in total, on 2 lines. At most about 14 characters per line, so the letters stay big.',
      `- Start from what ${name} actually says in the script: reuse or shorten that phrase. Do not invent a new slogan.`,
      '- NEVER: colon formulas; English questions translated word for word; formal or written Malayalam (ചെയ്യുക, താങ്കൾ, -ആകുന്നു); rare or literary words; puns; emoji.',
      '- Health rules: only what the script says; no promises or claims ("painless", "best", "guaranteed", "100%", "cure"), no prices or offers, no numbers the doctor did not say.',
    ]).join('\n'),
    size: 'a big 2-line headline of 3 to 6 words, with a small label above it',
    badgeRule: [
      'badge: the small label above the headline, ALL CAPS English, at most 22 characters.',
      '- If the reel is part of a series (the title or script says Part 1/2/3): "<TOPIC> · PART <N>". Use the part number from the title; never guess one.',
      `- Otherwise a 1 to 3 word topic tag that adds information, e.g. ${words.tags}. Do not repeat the headline words.`,
    ].join('\n'),
    iconRule: [
      `icons: exactly 2 small pictures shown beside ${their} head (first = left, second = right), drawn as glossy 3D icons. Together with the headline they must tell the story in one glance:`,
      '- left: the symptom or what goes wrong. right: the cause or the hidden trap behind it (the fix only when the headline is about the fix).',
      `- picture (English, under 25 words): ONE concrete everyday object ${english ? 'anyone, also a visitor from abroad,' : 'a Kerala patient'} recognises instantly, plus at most one small sign that gives it its meaning (a red ✕ badge, a red question mark, a green tick, a small red alarm burst). e.g. ${words.objects}. No people, no faces, no blood, no text, no logos.`,
      '- label: what the icon means in this story, 1 or 2 words in ALL CAPS English, at most 14 characters, not the headline\'s words.',
    ].join('\n'),
  };
}

export const cleanPoses = (raw: unknown): JithuPose[] => (Array.isArray(raw) ? raw : []).filter((pose) => /^[a-z0-9][a-z0-9-]{0,40}$/.test(String(pose?.id ?? '')) && typeof pose.label === 'string' && pose.label.trim())
  .slice(0, 24).map((pose) => ({ id: pose.id, label: pose.label.trim().slice(0, 160), pose: '' }));

/** The clinic's (or this doctor's) thumbnail persona, or null while it has no photos. */
export async function loadClinicPersona(options: { workspaceId: string; niche?: string; clinic: ClinicInfo; doctor?: ClinicDoctor; english?: boolean }): Promise<ThumbPersona | null> {
  const dir = personaPoseDir({ id: clinicPersonaId(options.workspaceId, options.doctor) } as ThumbPersona);
  const listed = cleanPoses(await fs.readFile(path.join(dir, 'poses.json'), 'utf8').then((file) => (JSON.parse(file) as { poses?: unknown }).poses, () => null));
  const files = new Set(await fs.readdir(dir).catch(() => [] as string[]));
  const poses = listed.filter((pose) => files.has(`pose-${pose.id}.png`));
  return poses.length ? clinicPersona({ ...options, poses }) : null;
}
