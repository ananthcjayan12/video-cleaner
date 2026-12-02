// Jithu thumbnail previews for an existing stick reel (does not touch the reel):
//   npx tsx experiments/stick-thumb.mts options <projectDir> <workDir> [notes]   -> the two AI passes, prints the options + plan
//   npx tsx experiments/stick-thumb.mts draw <workDir> <out.jpg> "LINE 1|LINE 2" [highlight,words]   -> draws with the saved plan
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { availablePoses, buildThumbReviewPrompt, buildThumbWriterPrompt, cleanHeadline, cleanHeadlineOptions, cleanThumbPlan, drawStickThumbnail, stickScriptText, THUMB_REVIEW_SCHEMA, THUMB_WRITER_SCHEMA, thumbTextFrom } from '../server/stick-thumbnail.js';
import { generateStructuredText } from '../server/text-models.js';

const [mode, a, b, c, d] = process.argv.slice(2);
const config = { claudeBin: '/home/ananthu/.local/bin/claude', codexBin: '/home/ananthu/.npm-global/bin/codex' } as never;
const writer = { provider: process.env.WRITER ?? 'claude-cli', model: process.env.WRITER_MODEL ?? 'claude-opus-5-5', effort: 'medium' } as never;
const reviewer = { provider: process.env.REVIEWER ?? 'claude-cli', model: process.env.REVIEWER_MODEL ?? 'claude-opus-5-5', effort: 'high' } as never;
if (mode === 'options') {
  const work = path.resolve(b); await fs.mkdir(work, { recursive: true });
  const draft = JSON.parse(await fs.readFile(path.join(a, 'stick-draft.json'), 'utf8'));
  const script = stickScriptText(draft); const duo = draft.style === 'vackachan-jithu'; const poses = await availablePoses();
  const plan = cleanThumbPlan(await generateStructuredText({ choice: writer, config, workDir: work, outputName: 'w', prompt: buildThumbWriterPrompt(script, duo, poses, c), schema: THUMB_WRITER_SCHEMA as never }), poses);
  console.log('WRITER:'); for (const o of plan.options) console.log('  ', o.lines.join(' / '));
  const best = cleanHeadlineOptions(await generateStructuredText({ choice: reviewer, config, workDir: work, outputName: 'r', prompt: buildThumbReviewPrompt(script, duo, plan.options, c), schema: THUMB_REVIEW_SCHEMA as never }), 3);
  console.log('REVIEWER:'); for (const o of best) console.log('  ', o.lines.join(' / '), ' [', o.highlight.join(', '), '] ', o.why ?? '');
  console.log('pose', plan.pose, JSON.stringify(plan.elements), plan.screen ?? '');
  await fs.writeFile(path.join(work, 'plan.json'), JSON.stringify({ ...plan, options: best }, null, 1));
} else {
  const plan = JSON.parse(await fs.readFile(path.join(a, 'plan.json'), 'utf8'));
  const headline = cleanHeadline(c.split('|'), d ? d.split(',') : undefined)!;
  await drawStickThumbnail({ codexBin: '/home/ananthu/.npm-global/bin/codex', ffmpegBin: 'ffmpeg', chromeBin: '/usr/bin/google-chrome', log: console.log, workDir: path.resolve(a), text: thumbTextFrom(plan, headline), output: path.resolve(b) });
  console.log('done', b);
}
