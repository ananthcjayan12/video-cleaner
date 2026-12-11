import { promises as fs } from 'node:fs';
import path from 'node:path';
import { generateWithAgentCli, type ImageProviderConfig } from './broll.js';
import { personaPoseDir, type JithuPose, type ThumbPersona } from './stick-thumbnail.js';

/**
 * The AI face of a reel matches its thumbnail (owner, 2026-12-11, Jithu and Ananthu): for the thumbnail's pose, a natural
 * frame of a phone video in the same place, clothes and light, the person calm and talking straight to the camera. It
 * is the first picture of every face moment in that reel (InfiniteTalk animates it). Made once per pose with Codex image
 * gen and kept next to the pose photos: talk-<pose>.png and its motion prompt talk-<pose>.prompt.txt.
 */

/** How the person looks, in the short plain caption InfiniteTalk is given (setting B: no list of expressions). */
const LOOKS: Record<string, string> = {
  jithu: 'A young Indian man with curly black hair, a full black beard and black glasses with orange-tinted lenses',
  ananthu: 'A young Indian man with short wavy black hair, a short black beard and black rectangular glasses',
};
/** Where a pose with no own setting is (the persona's usual light). */
const HOME: Record<string, string> = { jithu: 'a dark dental clinic', ananthu: 'his dark home tech studio' };

export const talkPhotoPersona = (persona: ThumbPersona | null | undefined) => Boolean(persona && LOOKS[persona.id]);
export const talkPhotoPath = (persona: ThumbPersona, poseId: string) => path.join(personaPoseDir(persona), `talk-${poseId}.png`);

/** "SETTING AND LIGHT: a cosy Kochi cafe in the evening (warm ...". -> "in a cosy Kochi cafe in the evening" (with its own
 *  word when it has one: "behind the counter of ...", "at a small table in ...", "on the veranda of ..."). */
export function placeOf(pose: JithuPose, persona: ThumbPersona) {
  const where = pose.setting?.match(/SETTING AND LIGHT:\s*([^(.]+)/)?.[1]?.trim().replace(/[,;]$/, '') || HOME[persona.id] || 'a studio';
  return /^(on|at|in|outside|behind|inside)\s/i.test(where) ? where : `in ${where}`;
}

/** The InfiniteTalk caption for this pose's photo. */
export function talkCaption(pose: JithuPose, persona: ThumbPersona) {
  const outfit = pose.outfit ?? 'a black t-shirt';
  return `${LOOKS[persona.id] ?? 'A young Indian man'}, in ${outfit}, is talking to the camera ${placeOf(pose, persona)}.`;
}

/** What Codex is asked for: the pose photo's place, clothes and light, as an ordinary phone video frame. */
export function talkPhotoPrompt(pose: JithuPose, persona: ThumbPersona) {
  const outfit = pose.outfit ?? 'a plain black crew-neck t-shirt';
  const identity = persona.identity.replace(/(He|She) wears [^.]*\./, '').trim();
  return [
    'A real, unedited frame from a vertical phone video: the man in the first reference photo is talking straight to the camera.',
    `Identity: ${identity} Do not beautify, slim, smooth or change him.`,
    `Place, outfit and light: the same place, outfit and light as the second reference photo (${placeOf(pose, persona).replace(/^in /, '')}; he wears ${outfit}), but he is alone, with nothing in his hands and no one else in the frame. Ignore that photo's pose and expression.`,
    'Framing: chest-up, centred, his head in the upper third with a little headroom, shoulders square to the camera, looking straight into the lens, as if the phone stands on a tripod at eye level about one metre away.',
    'Expression: calm and neutral, as between two sentences: mouth closed, lips relaxed together, no smile, no teeth, eyebrows relaxed. Hands down, out of the frame.',
    'Look: an ordinary phone video, not a photo shoot. Natural, slightly uneven room light; real skin with pores, small marks and slight shine; no retouching, no beauty filter, no cinematic colour grade, no glow, no strong background blur (the place is only a little soft, like a phone lens). Vertical portrait 2:3. No text, no logos, no watermark.',
  ].join('\n');
}

const making = new Map<string, Promise<string>>();

/** The pose's talking photo, made now if it is missing (one at a time per pose). */
export async function ensureTalkPhoto(options: { persona: ThumbPersona; poseId: string; config: ImageProviderConfig; workDir: string; onMade?: () => void }) {
  const { persona, poseId } = options;
  const pose = persona.poses.find((p) => p.id === poseId);
  if (!pose || !LOOKS[persona.id]) throw new Error(`No talking photo for ${persona.name}'s pose "${poseId}".`);
  const out = talkPhotoPath(persona, poseId);
  if (await fs.stat(out).then((s) => s.size > 20_000, () => false)) return out;
  const key = out;
  if (!making.has(key)) {
    making.set(key, (async () => {
      const dir = personaPoseDir(persona);
      const refs = [path.join(dir, 'refs', 'reference-1.png'), path.join(dir, `pose-${poseId}.png`)];
      for (const ref of refs) if (!(await fs.stat(ref).catch(() => null))) throw new Error(`${path.basename(ref)} is missing in ${dir}.`);
      const temp = out.replace(/\.png$/, '.new.png');
      await generateWithAgentCli('codex-cli', talkPhotoPrompt(pose, persona), options.config, options.workDir, temp, refs);
      await fs.writeFile(out.replace(/\.png$/, '.prompt.txt'), talkCaption(pose, persona) + '\n');
      await fs.rename(temp, out);
      options.onMade?.();
      return out;
    })().finally(() => making.delete(key)));
  }
  return making.get(key)!;
}
