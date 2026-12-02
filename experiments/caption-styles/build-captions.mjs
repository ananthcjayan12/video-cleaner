// Experiment: turn word timings into Clean Pop caption phrases for one window of the video.
// Usage: node build-captions.mjs <words.json> <from> <to> <out-cues.json>
import { promises as fs } from 'node:fs';

const [wordsPath, fromArg, toArg, outPath, template = 'CleanPop'] = process.argv.slice(2);
const minimal = template === 'MinimalLower' || template === 'GlassCard';
const from = Number(fromArg); const to = Number(toArg);
const { words } = JSON.parse(await fs.readFile(wordsPath, 'utf8'));
const malayalam = /[ഀ-ൿ]/;
const MAX_WORDS = minimal ? 6 : 5; const MAX_CHARS = minimal ? 34 : 26; const PAUSE = 0.35;

// English words stay English; give them Title Case on screen ("social media" -> "Social Media").
const display = (text) => {
  const clean = text.replace(/[.,]+$/u, '');
  if (malayalam.test(clean.split('-')[0])) return clean;
  return clean.replace(/^[a-z]/, (c) => c.toUpperCase());
};

const inWindow = words.filter((w) => w.start >= from && w.start < to);
const phrases = [];
let current = [];
inWindow.forEach((word, i) => {
  current.push(word);
  const next = inWindow[i + 1];
  const chars = current.map((w) => w.text).join(' ').length;
  const sentenceEnd = /[.?!]$/.test(word.text);
  if (!next || next.start - word.end > PAUSE || sentenceEnd || current.length >= MAX_WORDS || chars >= MAX_CHARS) {
    phrases.push(current); current = [];
  }
});
// Word timings can bunch up; a phrase shorter than 0.35 s would only flash, so fold it into its neighbour.
for (let i = 0; i < phrases.length; i += 1) {
  const group = phrases[i];
  if (phrases.length > 1 && group.at(-1).end - group[0].start < 0.35) {
    if (i + 1 < phrases.length) phrases[i + 1] = [...group, ...phrases[i + 1]]; else phrases[i - 1].push(...group);
    phrases.splice(i, 1); i -= 1;
  }
}

const cuePhrases = phrases.map((group, i) => {
  const start = group[0].start - from;
  const nextStart = phrases[i + 1] ? phrases[i + 1][0].start - from : to - from;
  // Bridge short gaps so the caption does not flicker off between phrases.
  const end = nextStart - (group.at(-1).end - from) < 0.8 ? nextStart : Math.min(nextStart, group.at(-1).end - from + 0.6);
  return {
    start: Math.max(0, start - 0.05), end,
    words: group.map((w) => ({ text: display(w.text), at: Math.max(0, w.start - from - 0.04), key: !malayalam.test(w.text.split('-')[0]) })),
  };
});

await fs.writeFile(outPath, JSON.stringify({ from, to, cues: [template === 'GlassCard'
  ? { template: 'GlassCard', start: from, end: to, y: 1250, props: { size: 46, phrases: cuePhrases } }
  : minimal
  ? { template: 'MinimalLower', start: from, end: to, y: 1300, props: { size: 50, phrases: cuePhrases } }
  : { template: 'CleanPop', start: from, end: to, props: { y: 1160, size: 84, phrases: cuePhrases } }] }, null, 1));
console.log(`${cuePhrases.length} phrases from ${inWindow.length} words`);
for (const p of cuePhrases) console.log(`${p.start.toFixed(2)}-${p.end.toFixed(2)}  ${p.words.map((w) => (w.key ? `[${w.text}]` : w.text)).join(' ')}`);
