/**
 * Remake a reel in another language, step 2b (owner, 2026-12-19): write the English scripts for a batch of Malayalam
 * reels in one claude-cli call (line for line), tie every reusable picture (erase.py) to the English words it shows,
 * and write one run.mts job per reel.
 *
 *   npx tsx scripts/remake/translate.mts <sources.json> <batch dir> <account> [id ...]
 *
 * sources.json: [{ id, title, lines, notes, media: [{ uploadId, note } | { missing }] }] (the original reels).
 * <batch dir>/<id>/erased/erased.json: the pictures taken from that reel. Writes <batch dir>/<id>/job.json.
 */
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const [sourcesFile, batchDir, account, ...only] = process.argv.slice(2);
const sources = (JSON.parse(await fs.readFile(sourcesFile, 'utf8')) as any[]).filter((s) => !only.length || only.includes(s.id));
const pictures = new Map<string, any[]>();
for (const s of sources) pictures.set(s.id, await fs.readFile(path.join(batchDir, s.id, 'erased', 'erased.json'), 'utf8').then(JSON.parse, () => []));

const RULES = `You turn Malayalam Instagram reel scripts of a clinic-marketing consultant (Jithu) into English scripts for his new
English channel, read by an AI voice in Indian English. Audience: doctors and clinic owners anywhere in India.
RULES
- Line for line: exactly as many English lines as Malayalam lines, each saying what that line says. Spoken, simple Indian English,
  short sentences, the same energy. About the same length when spoken (an English line may be a little shorter, never longer).
- Keep every fact, number, name, place and quote exactly. Never invent a number, view count, study or result.
- A placeholder in the original ([X], [Y], "x people") was never filled in: say it without a number ("some replied within an hour").
- Real cases (a named clinic, doctor or place in Kerala) stay as they are. General advice that only works in Kerala becomes
  all-India: "Gulf trip" -> "a move abroad", Malayalam consent form -> a ready photo consent form, Onam/Karkidakam-only ideas ->
  the same idea without the Kerala-only festival. Keep Indian words people use everywhere (lakh, OPD, kanji -> rice porridge/kanji).
- Jithu's own page and reels are Malayalam. Where the script says "our reel/our page" with its numbers, say "our Malayalam page"
  or "one of our Malayalam reels" so it stays true on the English channel.
- The comment word for the free PDF stays exactly "PDF" when the original asks for a comment.
- A closing line that names a next episode ("Episode five...") becomes a general "follow for the next Doctor Files episode".
- Write numbers as digits the way the original does (34 lakh, 26,000). No emojis, no hashtags, no stage directions.
- "title": English, max 60 characters, the reel's hook.
- "director": the original director notes in English (keep every rule in them), plus anything the picture director must know now
  that the reel is English. Empty string if there were no notes.
- "pictures": for each picture id given, "said" = the EXACT English words (copied character for character from one of your
  lines, 3-12 words, one contiguous piece) that say what the Malayalam "said" text says. Leave a picture out if its idea is gone.
Reply with JSON only: {"reels":[{"id","title","lines":[...],"director","pictures":[{"id","said"}]}]}`;

function claude(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn('claude', ['-p', '--model', 'opus', '--output-format', 'text'], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { err += d; });
    child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`claude exited ${code}: ${err.slice(0, 400)}`))));
    child.stdin.end(prompt);
  });
}

const input = sources.map((s) => ({
  id: s.id, title: s.title, lines: s.lines, director: s.notes || '',
  pictures: (pictures.get(s.id) ?? []).map((p) => ({ id: p.id, said: p.said, shows: String(p.prompt ?? '').slice(0, 160) })),
}));
const raw = await claude(`${RULES}\n\nTHE REELS:\n${JSON.stringify(input, null, 1)}`);
const reply = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) as { reels: any[] };

for (const s of sources) {
  const r = reply.reels.find((x) => x.id === s.id);
  if (!r) { console.log(`${s.id}: no English script came back`); continue; }
  const problems: string[] = [];
  if (r.lines.length !== s.lines.length) problems.push(`${r.lines.length} lines for ${s.lines.length}`);
  if (r.lines.some((l: string) => /[\u0D00-\u0D7F]/.test(l))) problems.push('Malayalam letters left');
  if (r.lines.some((l: string) => /\[[A-Z]\]/.test(l))) { console.log(`${s.id}: placeholder left in the script, not made`); continue; }
  const full = r.lines.join(' ');
  const picked = new Map((pictures.get(s.id) ?? []).map((p) => [p.id, p]));
  const pics = [];
  for (const m of r.pictures ?? []) {
    const p = picked.get(m.id);
    if (!p || !m.said || !full.includes(m.said)) { problems.push(`picture ${m.id} not tied`); continue; }
    pics.push({ file: p.file, said: m.said, shows: String(p.prompt ?? '').slice(0, 220), ...(p.look ? { look: p.look } : {}) });
  }
  const media = (s.media ?? []).filter((m: any) => m.uploadId).map((m: any) => ({ uploadId: m.uploadId, note: m.note }));
  const director = [r.director, 'Every headline, bubble and caption in English. The free PDF guide all in English too, its cover line included: no Malayalam anywhere. Exactly one AI face moment. Never draw an invented Instagram screen or number.'].filter(Boolean).join('\n');
  const job = { account, title: r.title, lines: r.lines, faces: 1, director, media, pictures: pics, from: s.id };
  await fs.mkdir(path.join(batchDir, s.id), { recursive: true });
  await fs.writeFile(path.join(batchDir, s.id, 'job.json'), JSON.stringify(job, null, 1));
  console.log(`${s.id}: "${r.title}" ${r.lines.length} lines, ${pics.length}/${picked.size} pictures${problems.length ? ' · ' + problems.join('; ') : ''}`);
}
