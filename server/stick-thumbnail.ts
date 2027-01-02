/**
 * Thumbnails for Jithu's reels (owner, 2026-12-02): a separate image to share with Jithu, never added to the video.
 *
 *  1. Pose set (made once with Codex, his face pack attached): photoreal Jithu in a dark, after-hours clinic lit like a
 *     portrait, kept outside the repo in ~/.video-cleaner/stick-studio/poses/jithu/pose-<id>.png. Each pose is cropped to
 *     9:16 and cut out once (rembg) so the headline can sit behind his head.
 *  2. Per reel: two AI passes write a 2-4 word Manglish headline (a writer, then a Kerala Instagram editor who keeps only
 *     what a Malayali would really say) and pick the pose; Chrome sets it (Anton + Noto Sans Malayalam Black, the key
 *     word in blue) between the photo and the cut-out Jithu. No AI drawing per reel, so every thumbnail looks the same.
 */
import { screenshotHtml } from './chrome-pdf.js';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { generateStructuredText, type TextModelChoice, type TextModelConfig } from './text-models.js';

/** The repo folder, from server/ (tsx) or dist-server/ (built). */
const REPO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Anton + Noto Sans Malayalam live with the stick-reel fonts. */
const FONTS_DIR = path.join(REPO_DIR, 'remotion', 'stick-reel', 'local', 'fonts');

/**
 * One photo of the persona. setting/outfit (owner, 2026-12-08: "they will easily identify i am using similar face"):
 * a photo in another place or other clothes, instead of the persona's one room and black t-shirt.
 */
export type JithuPose = { id: string; label: string; pose: string; setting?: string; outfit?: string };

/**
 * The pose set (owner, 2026-12-02): Jithu in a dark, after-hours clinic, lit like a portrait. The clinic itself says
 * "this is about clinics" (labels, a neon cross and icon clusters were tried and rejected).
 */
/** Camera and framing for every Jithu photo with its own place (the top stays clear for the headline). */
const JITHU_FRAME = [
  'Shot on a full-frame cinema camera, 50mm, f/2, shallow depth of field, tack-sharp on his eyes, natural skin texture. Photorealistic, not CGI, not a stock photo.',
  'Vertical 2:3. Jithu is the clear subject, roughly centred, framed from the chest up (or the waist up when standing or walking), the top of his head at about 40% from the top of the image; the top 38% is calm, out-of-focus background with no faces or bright objects, left clear for a white headline. No text, no logos, no watermark.',
].join('\n');
const jplace = (where: string, light: string) => `SETTING AND LIGHT: ${where} ${light} Background soft and out of focus, a little darker than his face; colour natural with warm skin, rich blacks, no blown highlights, no haze, no neon colours.`;
const J_CLINIC_DARK = jplace('a modern Indian dental clinic after hours, overhead lights off (the operatory lamp, cabinet LED strips and an X-ray light box glow softly behind him).', 'Low-key: a soft key light camera-left, a cool teal rim light behind him.');
const J_RECEPTION = jplace('the reception of a bright, modern Kerala clinic in the morning (reception desk, a plant, waiting chairs blurred behind him).', 'Soft daylight from big windows, clean and fresh.');
const J_CONSULT_DAY = jplace('a clinic consultation room in daylight (a desk, a monitor, a dental chair soft in the background).', 'Soft window light from camera-left.');
const J_AGENCY = jplace('his small marketing agency office in Kochi in the evening (a big monitor with soft graphs, a planner wall, a plant).', 'A soft key light camera-left, warm practical lamps behind.');
const J_ENTRANCE = jplace('outside the glass entrance of a Kerala clinic in soft late-afternoon light (the clinic door and a blurred signboard without readable text).', 'Warm, natural light.');
const J_STREET = jplace('a Kerala town street at dusk (shop boards and autorickshaws blurred behind him, street lights coming on).', 'Last blue light with warm shop light on his face.');
const J_CAFE = jplace('a cosy Kochi cafe in the evening (warm pendant bulbs, brick wall, a glass of chai on the table).', 'Warm and soft.');
const J_MEETING = jplace('a bright meeting room (a whiteboard with blurred boxes and arrows).', 'Soft daylight from a big window camera-left.');

export const JITHU_POSES: JithuPose[] = [
  { id: 'consult', label: 'across the desk from a doctor, explaining (default: tips and advice)', pose: 'OVER-THE-SHOULDER consultation: in the foreground at the lower left a doctor seen from behind, out of focus, in a white coat that catches the rim light, stethoscope around the neck (face not visible). Across the consultation desk, facing the camera, Jithu explains with one open hand, confident, a knowing half smile' },
  { id: 'consult-point', label: 'across the desk, pointing at the viewer (you are making this mistake)', pose: 'OVER-THE-SHOULDER consultation as above (doctor out of focus in the foreground lower left). Jithu leans in over the desk and points his index finger straight at the camera, eyebrows raised, a "listen to this" look' },
  { id: 'consult-thinking', label: 'at the desk, hand on chin, sceptical (myths, is it worth it?)', pose: 'seated at the consultation desk, one hand on his chin, eyes glancing up to the side, a sceptical half smile' },
  { id: 'consult-shocked', label: 'at the desk, hands on head, shocked (losses, mistakes, money wasted)', pose: 'seated at the consultation desk, both hands on his head, eyes wide and mouth open in disbelief' },
  { id: 'consult-count', label: 'at the desk, counting on fingers (3 tips, 5 mistakes)', pose: 'seated at the consultation desk, both hands up in front of his chest, counting on his fingers and showing three fingers, explaining with energy' },
  { id: 'consult-stop', label: 'at the desk, palm up saying stop (stop doing this)', pose: 'seated at the consultation desk, one palm raised flat toward the camera in a firm "stop" gesture, serious, slightly frowning' },
  { id: 'reception', label: 'at the reception counter, concerned (no patients, missed calls, Google listing)', pose: 'standing at the reception counter, one forearm resting on it, calm and slightly concerned; behind him in deep shadow a row of empty waiting-room chairs' },
  { id: 'waiting', label: 'sitting alone in the empty waiting area (empty clinic, no bookings)', pose: 'sitting alone on one of the empty waiting-room chairs, leaning forward with his elbows on his knees, looking into the camera with a "see?" look; the other chairs empty around him' },
  { id: 'chair-arms', label: 'arms crossed beside the dental chair, confident (secrets, case studies)', pose: 'standing beside the dental chair with his arms crossed, a confident smirk' },
  // More expressions, places and clothes (owner, 2026-12-08: "similar thumbnails for jithu too"), so the grid does not repeat one photo.
  { id: 'laugh', label: 'laughing out loud (funny clinic marketing mistakes, relatable)', pose: 'laughing out loud, head tilted slightly back, eyes crinkled, one hand on his chest', setting: J_AGENCY, outfit: 'a dark olive overshirt open over a plain black t-shirt' },
  { id: 'facepalm', label: 'facepalm, peeking through his fingers (silly mistakes clinics make)', pose: 'one hand over his forehead and eyes in a facepalm, peeking at the camera through his fingers, an embarrassed half grin', setting: J_RECEPTION, outfit: 'a plain navy blue t-shirt' },
  { id: 'whisper', label: 'whispering a secret (a trick other clinics do not know, free hack)', pose: 'leaning in close to the camera with one hand raised beside his mouth as if whispering a secret, eyebrows raised, a sly smile', setting: J_CLINIC_DARK },
  { id: 'wait-what', label: '"wait, what?" one eyebrow up (myths, "really?", agency claims)', pose: 'head pulled back slightly, one eyebrow raised high, eyes narrowed, a confused "wait, what?" look, one palm turned up', setting: J_CONSULT_DAY, outfit: 'a plain maroon t-shirt' },
  { id: 'thumbs-down', label: 'thumbs down, unimpressed (bad ads, wasted budget, wrong way)', pose: 'giving a firm thumbs down toward the camera, lips pressed, unimpressed', setting: J_AGENCY },
  { id: 'thumbs-up', label: 'big smile, thumbs up (it works, more patients, results)', pose: 'a big warm smile and a thumbs up toward the camera, relaxed and happy', setting: J_ENTRANCE, outfit: 'a light blue linen shirt with the sleeves rolled up' },
  { id: 'laptop-ads', label: 'turning his laptop toward the viewer (ads dashboards, Google, Meta ads, reports)', pose: 'turning an open laptop toward the camera with one hand and pointing at the glowing screen with the other (screen content soft and unreadable), a "see this?" look', setting: J_AGENCY, outfit: 'a black collared shirt with the top button open' },
  { id: 'phone-reviews', label: 'holding his phone out, pointing at it (Google reviews, Maps listing, Instagram, WhatsApp)', pose: 'holding his phone out toward the camera with the screen glowing (content soft and unreadable) and pointing at it with the other hand, an excited grin', setting: J_RECEPTION, outfit: 'a light grey hoodie' },
  { id: 'phone-call', label: 'phone at his ear, worried (missed patient calls, nobody picks up, bookings lost)', pose: 'holding a phone to his ear, brows knitted, looking into the camera with a worried "nobody picked up?" look', setting: J_RECEPTION, outfit: 'a plain navy blue t-shirt' },
  { id: 'calculator', label: 'looking up from a calculator, surprised (ad budget, cost per patient, fees)', pose: 'holding a calculator and looking up from it at the camera with eyebrows raised in surprise, mouth slightly open', setting: J_AGENCY, outfit: 'a plain maroon t-shirt' },
  { id: 'walk', label: 'walking toward the camera, confident (new series, big announcement)', pose: 'walking toward the camera with a confident, determined look, one hand holding a phone at his side, mid-stride', setting: J_STREET, outfit: 'a dark denim overshirt over a black t-shirt' },
  { id: 'cafe', label: 'relaxed at a cafe with a laptop and chai (easy tips, quick wins, 10 minutes)', pose: 'sitting at the cafe table with an open laptop, holding a glass of chai, a relaxed easy grin at the camera', setting: J_CAFE, outfit: 'a light grey hoodie' },
  { id: 'shocked-phone', label: 'shocked at his phone (bad review, zero bookings, losses)', pose: 'staring at his phone in disbelief and then up at the camera, mouth open, one hand on his cheek', setting: J_CONSULT_DAY },
  { id: 'whiteboard', label: 'at a whiteboard explaining (marketing plan, steps, funnel)', pose: 'standing beside a whiteboard holding a marker, turned to the camera mid-explanation, one hand gesturing to the board, confident', setting: J_MEETING, outfit: 'a plain white t-shirt under an open dark grey shirt' },
];

/** The light and camera shared by every pose (low-key, after-hours clinic). */
export const POSE_LIGHT = [
  'LIGHTING (low-key, cinematic, a modern Indian dental clinic after hours; the overhead room lights are OFF):',
  '- Key: one large soft octabox camera-left at 45 degrees, slightly above eye level, a soft loop/Rembrandt pattern on his face; negative fill camera-right so the shadow side falls off (about 3:1). Catchlights in his eyes.',
  '- Rim: a cool teal strip light behind him camera-right, a crisp clean edge on his hair, ear and shoulder that separates him from the dark background.',
  '- Background 3 stops under the key: the clinic falls into deep shadow; only the practicals glow softly and out of focus: the warm dental operatory lamp, cool LED strips under the cabinets, a glowing X-ray light box on the wall. Still clearly a clinic, but dark and moody.',
  '- Colour: teal-and-amber grade, deep rich blacks, skin true and warm, no blown highlights, no haze.',
  'Shot on a full-frame cinema camera, 50mm, f/2, shallow depth of field, tack-sharp on his eyes, natural skin texture. Photorealistic, not CGI.',
  'Vertical 2:3. Jithu is centred, framed from the chest up (or the waist up when seated or standing at a counter), the top of his head at about 40% from the top of the image; the top 38% is dark, out-of-focus background, left clear for a white headline. No text, no logos, no watermark.',
].join('\n');

const IDENTITY = 'The man facing the camera is the man in the attached reference photos (Jithu, a young Malayali marketing consultant). Keep his face exactly: same face shape, thick curly black hair, full black beard and moustache, skin tone, small earring, and his black rectangular glasses with orange-tinted lenses. Do not beautify, slim, age or change him; it must be clearly the same person. He wears a plain black crew-neck t-shirt.';

export function jithuPosePrompt(pose: JithuPose, persona: ThumbPersona = JITHU) {
  const identity = pose.outfit ? persona.identity.replace(/(He|She) wears [^.]*\./, (_m, who) => `${who} wears ${pose.outfit}.`) : persona.identity;
  const light = pose.setting ? [pose.setting, persona.frame ?? ''].filter(Boolean).join('\n') : persona.light;
  return [`A photorealistic cinematic photo. Pose: ${pose.pose}.`, identity, light].join('\n');
}

/**
 * Whose thumbnails these are. Jithu (clinic marketing, blue key word) and Ananthu (owner's own business-AI reels,
 * 2026-12-03: "create the thumbnails feature also just like we did for Jithu"; dark-and-white brand, so the key word is
 * black on a white block).
 */
export type ThumbPersona = {
  id: string; name: string; poses: JithuPose[]; identity: string; light: string;
  /** Camera and framing shared by every photo (used with a pose's own setting, so the headline still has room). */
  frame?: string;
  /** One sentence for the AI: what the reel is and who it is for. */
  about: (duo: boolean) => string;
  /** How the thumbnail photo looks, for the headline writer. */
  scene: string;
  rules: string;
  /** Key-word look: Jithu's electric blue, or a white block with black letters. */
  hi: 'blue' | 'block';
  /** Their Instagram page (the PDF guide's last page asks readers to follow it). */
  instagram?: string;
  /** Their WhatsApp number: the PDF's last page gets the "free clinic check" button (owner, 2027-01-02: Jithu). */
  whatsapp?: string;
  /** What the writer is told about the headline size (default: Jithu's huge 2-line, 2 to 4 words). */
  size?: string;
  /** How to write the small label above the headline (series "ERPNEXT · PART 2", or a topic tag). None: no label. */
  badgeRule?: string;
  /** Two story icons beside the head, drawn by Codex image gen (owner, 2026-12-10: Jithu and Ananthu for now). */
  icons?: boolean;
  /** What the icons may show, when the business-owner ICON_RULE does not fit (a doctor's patients). */
  iconRule?: string;
  /** Who should stop on the thumbnail, for the reviewer's "why" (default: a Malayali business owner). */
  viewer?: string;
  /** The account's reels are in English (studio scriptLanguage): headlines in English only, no Malayalam. */
  english?: boolean;
};

/** Camera and framing for every Ananthu photo: the top of the picture stays clear for the headline. */
const ANANTHU_FRAME = [
  'Shot on a full-frame cinema camera, 50mm, f/2, shallow depth of field, tack-sharp on his eyes, natural skin texture. Photorealistic, not CGI, not a stock photo.',
  'Vertical 2:3. He is the clear subject, roughly centred, framed from the chest up (or the waist up when standing or walking), the top of his head at about 40% from the top of the image; the top 38% is calm, out-of-focus background with no faces or bright objects, left clear for a white headline. No text, no logos, no watermark.',
].join('\n');
const place = (where: string, light: string) => `SETTING AND LIGHT: ${where} ${light} Background soft and out of focus, a little darker than his face; colour natural with warm skin, rich blacks, no blown highlights, no haze, no neon colours.`;
const STUDIO = place('his home tech studio in a Kerala house at night (laptop and monitor glow, a warm desk lamp, a wooden window with shutters).', 'Low-key: a soft key light camera-left, a cool rim light behind him.');
const OFFICE = place('a small modern office in Kochi in the late afternoon (glass partition, a plant, desks and a monitor behind him).', 'Soft window light from camera-left, gentle and natural, a slightly darker background.');
const SHOP = place('behind the counter of a busy Kerala retail shop in the evening (shelves of boxes and packets, a billing computer, warm tube lights).', 'Warm practical light, a soft key on his face.');
const VERANDA = place('on the veranda of a traditional Kerala house in soft daylight (red oxide floor, wooden pillars, green coconut trees beyond).', 'Soft open shade, natural and bright but not washed out.');
const CAFE = place('at a small table in a cosy Kochi cafe in the evening (warm pendant bulbs, brick wall, a glass of chai on the table).', 'Warm, soft and inviting.');
const STREET = place('on a Kerala town street at dusk (shop boards and autorickshaws blurred behind him, street lights coming on).', 'The last blue light of the evening with warm shop light on his face.');
const MEETING = place('in a bright meeting room (a whiteboard with blurred boxes and arrows, a wall screen).', 'Soft daylight from a big window camera-left.');

export const ANANTHU_POSES: JithuPose[] = [
  { id: 'desk-explain', label: 'at his desk with the laptop, explaining (default: tips, how-to, workflows)', pose: 'seated at a dark wooden desk with an open laptop beside him, turned to the camera, explaining with one open hand, confident, a knowing half smile' },
  { id: 'point', label: 'leaning in, pointing at the viewer (you are doing this wrong)', pose: 'leaning in toward the camera over the desk and pointing his index finger straight at the viewer, eyebrows raised, a "listen to this" look' },
  { id: 'thinking', label: 'hand on chin, sceptical (myths, is it worth it?, does AI really...)', pose: 'one hand on his chin, eyes glancing up to the side, a sceptical half smile' },
  { id: 'shocked', label: 'hands on head, shocked (mistakes, money or time wasted, viral numbers)', pose: 'both hands on his head, eyes wide and mouth open in disbelief' },
  { id: 'count', label: 'counting on fingers (3 steps, 5 tools)', pose: 'both hands up in front of his chest, counting on his fingers and showing three fingers, explaining with energy' },
  { id: 'phone', label: 'holding up his phone toward the viewer (apps, WhatsApp, Instagram, reels)', pose: 'holding his smartphone up beside his face with the screen turned toward the camera (the screen glows, its content is soft and unreadable), a "look at this" grin' },
  { id: 'stop', label: 'palm up saying stop (stop doing this, never do this)', pose: 'one palm raised flat toward the camera in a firm "stop" gesture, serious, slightly frowning' },
  { id: 'arms', label: 'arms crossed, confident (results, secrets, case studies)', pose: 'standing beside the desk with his arms crossed, a confident smirk' },
  // More expressions, places and clothes (owner, 2026-12-08), so the grid does not repeat one photo.
  { id: 'laugh', label: 'laughing out loud (funny mistakes, "we all did this", relatable)', pose: 'laughing out loud, head tilted slightly back, eyes crinkled, one hand on his chest, a big genuine laugh', setting: STUDIO, outfit: 'a dark olive overshirt open over a plain black t-shirt' },
  { id: 'facepalm', label: 'facepalm, peeking through his fingers (silly mistakes, staff errors, "why did I do this")', pose: 'one hand over his forehead and eyes in a facepalm, peeking at the camera through his fingers, an embarrassed half grin', setting: OFFICE, outfit: 'a plain navy blue t-shirt' },
  { id: 'whisper', label: 'whispering a secret to the viewer (hidden trick, nobody tells you, free hack)', pose: 'leaning in close to the camera with one hand raised beside his mouth as if whispering a secret, eyebrows raised, a sly smile', setting: STUDIO },
  { id: 'wait-what', label: '"wait, what?" one eyebrow up, confused (myths, "really?", strange prices)', pose: 'head pulled back slightly, one eyebrow raised high, eyes narrowed, a confused "wait, what?" look, one palm turned up', setting: SHOP, outfit: 'a plain maroon t-shirt' },
  { id: 'thumbs-down', label: 'thumbs down, unimpressed (expensive software, bad tools, wrong way)', pose: 'giving a firm thumbs down toward the camera, lips pressed, unimpressed and shaking his head slightly', setting: OFFICE },
  { id: 'thumbs-up', label: 'big smile, thumbs up (it works, free tool, results, done)', pose: 'a big warm smile and a thumbs up toward the camera, relaxed and happy', setting: VERANDA, outfit: 'a light blue linen shirt with the sleeves rolled up' },
  { id: 'laptop-show', label: 'turning his laptop toward the viewer, pointing at the screen (software demo, CRM, ERP, dashboards)', pose: 'turning an open laptop toward the camera with one hand and pointing at the glowing screen with the other (the screen content is soft and unreadable), a "see this?" look', setting: STUDIO, outfit: 'a black collared shirt with the top button open' },
  { id: 'diary', label: 'holding up an old paper diary, sceptical (diary, register, Excel, paper records)', pose: 'holding up a worn paper diary/register toward the camera with one hand, the other hand open, a sceptical "still using this?" look', setting: SHOP },
  { id: 'whiteboard', label: 'at a whiteboard with a marker, explaining (steps, plan, setup, how it works)', pose: 'standing beside a whiteboard holding a marker, turned to the camera mid-explanation, one hand gesturing to the board, confident', setting: MEETING, outfit: 'a plain white t-shirt under an open dark grey shirt' },
  { id: 'phone-call', label: 'phone at his ear, worried (missed calls, leads not called, customer follow-up)', pose: 'holding a phone to his ear, brows knitted, looking into the camera with a worried "nobody picked up?" look', setting: OFFICE, outfit: 'a plain navy blue t-shirt' },
  { id: 'calculator', label: 'looking up from a calculator, surprised (costs, prices, savings, how much it really is)', pose: 'holding a calculator in one hand and looking up from it at the camera with eyebrows raised in surprise, mouth slightly open', setting: SHOP, outfit: 'a plain maroon t-shirt' },
  { id: 'walk', label: 'walking toward the camera, confident (new series, journey, big announcement)', pose: 'walking toward the camera with a confident, determined look, one hand holding a phone at his side, mid-stride', setting: STREET, outfit: 'a dark denim overshirt over a black t-shirt' },
  { id: 'cafe', label: 'relaxed at a cafe table with a laptop and chai (easy, quick, work from anywhere, 10 minutes)', pose: 'sitting at the cafe table with an open laptop, holding a glass of chai, a relaxed easy grin at the camera', setting: CAFE, outfit: 'a light grey hoodie' },
  { id: 'shocked-phone', label: 'shocked at his phone screen (messages, viral numbers, losses, bad reviews)', pose: 'staring at his phone in disbelief and then up at the camera, mouth open, one hand on his cheek', setting: SHOP },
  { id: 'thinking-screen', label: 'standing, hand on chin, comparing on a screen (which tool?, compare, decide)', pose: 'standing with one arm folded and the other hand on his chin, glancing sideways at a wall screen, weighing it up', setting: MEETING, outfit: 'a black collared shirt with the top button open' },
  { id: 'phone-excited', label: 'holding his phone out, excited, pointing at it (apps, WhatsApp, new feature)', pose: 'holding his phone out toward the camera with the screen glowing (content soft and unreadable) and pointing at it with the other hand, excited open-mouth smile', setting: VERANDA, outfit: 'a light grey hoodie' },
];

export const ANANTHU: ThumbPersona = {
  instagram: '@ananthu.automate',
  id: 'ananthu', name: 'Ananthu', poses: ANANTHU_POSES, hi: 'block', frame: ANANTHU_FRAME, icons: true,
  identity: 'The man facing the camera is the man in the attached reference photos (Ananthu, a Malayali AI engineer and founder in his early thirties). Keep his face exactly: same face shape, short thick wavy black hair, short black beard and moustache, skin tone, and his black rectangular glasses with clear lenses. Do not beautify, slim, age or change him; it must be clearly the same person. He wears a plain black crew-neck t-shirt.',
  light: [
    'LIGHTING (low-key, cinematic, a modern home tech studio in a Kerala house at night; the room lights are OFF):',
    '- Key: one large soft light camera-left at 45 degrees, slightly above eye level, a soft loop/Rembrandt pattern on his face; negative fill camera-right (about 3:1). Catchlights in his eyes.',
    '- Rim: a cool white strip light behind him camera-right, a crisp edge on his hair and shoulder that separates him from the dark background.',
    '- Background 3 stops under the key: deep shadow; only practicals glow softly and out of focus: a laptop and a monitor screen glow, a warm desk lamp, a wooden window with shutters. Clearly a real workspace, but dark and moody.',
    '- Colour: neutral-cool grade with warm skin, deep rich blacks, no blown highlights, no haze, no neon colours.',
    'Shot on a full-frame cinema camera, 50mm, f/2, shallow depth of field, tack-sharp on his eyes, natural skin texture. Photorealistic, not CGI.',
    'Vertical 2:3. He is centred, framed from the chest up (or the waist up when standing), the top of his head at about 40% from the top of the image; the top 38% is dark, out-of-focus background, left clear for a white headline. No text, no logos, no watermark.',
  ].join('\n'),
  about: () => 'this Instagram Reel. Ananthu is a Malayali AI engineer who shows small business owners (shops, clinics, startups) practical ways to use AI, in everyday Manglish',
  scene: 'a dark, cinematic photo of Ananthu at his desk in a home tech studio',
  rules: [
    'HOW THE HEADLINE MUST SOUND: like a real Malayali creator talking on camera, in the everyday Manglish people in Kerala actually speak and type. Never like a translated or AI-written title.',
    '- English for the words Malayalis normally say in English: AI, CLAUDE, CHATGPT, GEMINI, BUSINESS, RESEARCH, REEL, VIRAL, PROMPT, WHATSAPP, STAFF, SHOP, numbers. Written in ALL CAPS.',
    '- Malayalam script for the everyday spoken words that carry the feeling: question tags, verbs and small words such as മതിയോ?, പോരാ, ആണോ?, ഇല്ലേ?, എന്താ?, ചെയ്യല്ലേ, ചെയ്യും, കിട്ടും, വേണ്ട, ഇനി, വെറുതെ, മാത്രം, ഇങ്ങനെ. Usually 1 or 2 Malayalam words, at most 3. Spoken forms only, spelt the way people write them.',
    '- The tone: one short spoken hook a business owner would say to himself, e.g. "AI-യോട് / ഇങ്ങനെ ചോദിക്കല്ലേ", "RESEARCH / ഇനി CLAUDE ചെയ്യും".',
    '- INFORMATIVE + CURIOUS (owner, 2026-12-06): from the thumbnail alone a business owner must know WHAT the reel is about (name the tool, app or topic, e.g. ERPNEXT, TALLY, WHATSAPP, GST) AND feel a gap only the reel fills: a question he wants answered, a surprising number or price from the script, or a "this instead of that" contrast. e.g. "TALLY-ക്ക് പകരം / FREE ERP ഉണ്ട്!", "ERPNEXT / 30 MIN-ൽ INSTALL?", "₹67,500 / വെറുതെ കളയണോ?". Never vague ("ഇത് കണ്ടോ?") and never the whole answer.',
    '- 3 to 6 words in total, on 2 lines (3 only if it really needs it). At most about 14 characters per line, so the letters stay big.',
    '- Start from what Ananthu actually says in the script: reuse or shorten his own phrase. Do not invent a new slogan.',
    '- Never stamp KERALA on it unless the script is about Kerala.',
    '- NEVER: colon formulas; English questions translated word for word; formal or written Malayalam (case endings like -ങ്ങളിൽ, -ആകുന്നു, ചെയ്യുക, താങ്കൾ); rare or literary words; a Malayalam word dropped in just to have one; puns; clickbait the script does not back up; emoji.',
    '- Only what the script says: no invented numbers or results, no income or growth guarantees.',
  ].join('\n'),
  size: 'a big 2-line headline of 3 to 6 words, with a small label above it',
  badgeRule: [
    'badge: the small label above the headline, ALL CAPS English, at most 22 characters.',
    '- If the reel is part of a series (the title or script says Part 1/2/3, episode, "last part", "next part"): "<SERIES TOPIC> · PART <N>", e.g. "ERPNEXT · PART 2", "FREE SOFTWARE · EP 3". Use the part number from the title; never guess one.',
    '- Otherwise a 1 to 3 word topic tag that adds information, e.g. "FREE TOOL", "AI TRICK", "WHATSAPP HACK". Do not repeat the headline words.',
  ].join('\n'),
};

// ---- Dr. Pooja (owner, 2026-12-08: "follow the same pattern of Jithu and Ananthu" for her camera reels' thumbnails).
/** Camera and framing for every Pooja photo: the top of the picture stays clear for the headline. */
const POOJA_FRAME = [
  'Shot on a full-frame cinema camera, 50mm, f/2, shallow depth of field, tack-sharp on her eyes, natural skin texture. Photorealistic, not CGI, not a stock photo.',
  'Vertical 2:3. She is the clear subject, roughly centred, framed from the chest up (or the waist up when she holds something), the top of her head at about 40% from the top of the image; the top 38% is calm, out-of-focus background with no faces or bright objects, left clear for a white headline. No text, no logos, no watermark.',
].join('\n');
const pplace = (where: string, light: string) => `SETTING AND LIGHT: ${where} ${light} Background soft and out of focus, a little darker than her face; colour natural with warm skin, rich blacks, no blown highlights, no haze, no neon colours.`;
const P_CLINIC_DARK = pplace('her modern dental clinic after hours, overhead lights off (the dental chair, the operatory lamp and cabinet LED strips glow softly behind her).', 'Low-key: a soft key light camera-left, a cool rim light behind her.');
const P_CLINIC_DAY = pplace('her bright, modern dental clinic in the morning (the dental chair and white cabinets soft behind her).', 'Soft daylight from a big window camera-left, clean and fresh.');
const P_CONSULT = pplace('the consultation desk of her clinic (a monitor with a soft, unreadable dental X-ray, a dental model on the desk).', 'A soft key light camera-left, the room a little darker.');
const P_RECEPTION = pplace('the reception of her clinic (reception desk, a plant, waiting chairs blurred behind her).', 'Soft daylight, calm and welcoming.');
const P_KITCHEN = pplace('a Kerala home kitchen in the evening (steel vessels, a gas stove and a window blurred behind her).', 'Warm, soft light.');
const P_BATHROOM = pplace('a bright, clean home bathroom with a mirror and a washbasin blurred behind her.', 'Soft, clean daylight.');
const P_VERANDA = pplace('the veranda of a traditional Kerala house in soft daylight (red oxide floor, wooden pillars, green coconut trees beyond).', 'Soft open shade, natural and bright but not washed out.');
const P_CAFE = pplace('a cosy Kerala tea shop / cafe in the evening (glass jars of sweets, a glass of chai, warm bulbs).', 'Warm and soft.');

export const POOJA_POSES: JithuPose[] = [
  { id: 'model-show', label: 'holding up a dental model toward the viewer, concerned (default: a problem on the teeth, stains, gaps, gum problems)', pose: 'holding a realistic dental model (typodont) up toward the camera at chest height with both hands, looking into the lens with a calm, concerned, knowing look, eyebrows slightly raised', setting: P_CLINIC_DARK },
  { id: 'point', label: 'leaning in, pointing at the viewer (you are making this mistake)', pose: 'leaning in toward the camera and pointing her index finger straight at the viewer, eyebrows raised, a "listen to this" look', setting: P_CLINIC_DAY },
  { id: 'thinking', label: 'hand on chin, sceptical (myths, is it true?, does it really work?)', pose: 'one hand on her chin, eyes glancing up to the side, a sceptical half smile', setting: P_CONSULT },
  { id: 'shocked', label: 'hands on her cheeks, shocked (damage, big mistakes, "you did what?")', pose: 'both hands on her cheeks, eyes wide, shocked, lips pressed together', setting: P_CLINIC_DARK },
  { id: 'count', label: 'counting on her fingers (3 tips, steps, a routine)', pose: 'both hands up in front of her chest, counting on her fingers and showing three fingers, explaining with energy', setting: P_CLINIC_DAY },
  { id: 'stop', label: 'palm up saying stop (stop doing this, never do this)', pose: 'one palm raised flat toward the camera in a firm "stop" gesture, serious, slightly frowning', setting: P_CLINIC_DARK },
  { id: 'brush', label: 'holding up a toothbrush, explaining (brushing, toothpaste, the right way)', pose: 'holding a toothbrush up beside her face toward the camera, explaining, a confident knowing look', setting: P_BATHROOM, outfit: 'teal blue V-neck dental scrubs with a thin gold chain' },
  { id: 'brush-wrong', label: 'holding a worn-out toothbrush, unimpressed (old brush, hard brush, brushing wrong)', pose: 'holding up a worn-out toothbrush with splayed bristles between two fingers, nose slightly wrinkled, an unimpressed "really?" look', setting: P_BATHROOM },
  { id: 'xray', label: 'holding up a dental X-ray, serious (hidden problems, cavities, root canal, wisdom teeth)', pose: 'holding a dental X-ray film up beside her face toward the light (the film soft and unreadable), looking into the camera with a serious, focused look', setting: P_CONSULT, outfit: 'a white doctor\'s coat over navy blue V-neck dental scrubs, a thin gold chain' },
  { id: 'water', label: 'holding a steel tumbler of water, one eyebrow raised (water, fluoride, rinsing, drinking habits)', pose: 'holding a traditional Kerala steel tumbler of water up beside her face toward the camera, one eyebrow raised, a sceptical, questioning look', setting: P_KITCHEN },
  { id: 'sweets', label: 'holding a sweet or a soft drink, sceptical (sugar, cavities, kids and chocolates, tea and coffee stains)', pose: 'holding a piece of chocolate in one hand toward the camera, shaking her head slightly with a sceptical, warning look', setting: P_CAFE, outfit: 'a plain maroon kurta with a thin gold chain' },
  { id: 'mirror-check', label: 'holding a dental mirror and probe, ready to check (check-ups, early signs, "let me see")', pose: 'holding a dental mouth mirror and a probe up in front of her chest, ready to examine, a warm but serious look', setting: P_CLINIC_DAY, outfit: 'a white doctor\'s coat over navy blue V-neck dental scrubs, a thin gold chain' },
  { id: 'thumbs-up', label: 'warm smile, thumbs up (good habits, it is fine, healthy teeth, it works)', pose: 'a big warm closed-mouth smile and a thumbs up toward the camera, relaxed and happy', setting: P_RECEPTION },
  { id: 'thumbs-down', label: 'thumbs down, unimpressed (bad habits, wrong products, home remedies that harm)', pose: 'giving a firm thumbs down toward the camera, lips pressed, unimpressed', setting: P_CLINIC_DARK },
  { id: 'whisper', label: 'whispering a tip (what nobody tells you, a simple trick)', pose: 'leaning in close to the camera with one hand raised beside her mouth as if whispering a secret, eyebrows raised, a knowing smile', setting: P_CLINIC_DARK },
  { id: 'arms', label: 'arms crossed beside the dental chair, confident (the truth, myths busted, expert answer)', pose: 'standing beside the dental chair with her arms crossed, a confident closed-mouth smile', setting: P_CLINIC_DAY },
  { id: 'kids', label: 'holding a small kids\' toothbrush, warm (children\'s teeth, milk teeth, parents)', pose: 'holding a small colourful kids\' toothbrush up toward the camera, a warm, kind look, slightly tilted head', setting: P_VERANDA, outfit: 'a soft pink V-neck dental scrubs top with a thin gold chain' },
  { id: 'facepalm', label: 'facepalm, peeking through her fingers (silly habits everyone has)', pose: 'one hand over her forehead and eyes in a facepalm, peeking at the camera through her fingers, an embarrassed half grin with lips closed', setting: P_KITCHEN, outfit: 'a plain maroon kurta with a thin gold chain' },
];

export const POOJA_RULES = [
  'HOW THE HEADLINE MUST SOUND: like a friendly Malayali dentist talking to ordinary families on camera, in the everyday Malayalam people in Kerala actually speak and type. Never like a translated, textbook or AI-written title.',
  '- English for the words Malayalis normally say in English: BRUSH, PASTE, CLEAN, ROOT CANAL, BRACES, CAVITY, SENSITIVITY, X-RAY, FLUORIDE, DOCTOR, numbers. Written in ALL CAPS.',
  '- Malayalam script for the everyday spoken words that carry the feeling: പല്ല്, മഞ്ഞ, വേദന, കേട്, മോണ, കുട്ടികൾ, and question tags such as ഉണ്ടോ?, ആണോ?, ഇല്ലേ?, എന്താ?, ചെയ്യല്ലേ, മതിയോ?, വേണ്ട, കാരണം.',
  '- The tone: one short spoken hook a patient or a parent would think, e.g. "പല്ലിലെ മഞ്ഞ / എന്താ?", "BRUSH / ഇങ്ങനെ ചെയ്യല്ലേ".',
  '- INFORMATIVE + CURIOUS: from the thumbnail alone a viewer must know WHAT the reel is about (name the problem or the habit) AND feel a gap only the reel fills: a question about their own teeth, or a surprising cause. Never a vague teaser like "കാരണം ഇതാണ്".',
  '- 3 to 6 words in total, on 2 lines. At most about 14 characters per line, so the letters stay big.',
  '- Start from what Dr. Pooja actually says in the script: reuse or shorten her own phrase. Do not invent a new slogan.',
  '- NEVER: colon formulas; English questions translated word for word; formal or written Malayalam (ചെയ്യുക, താങ്കൾ, -ആകുന്നു); rare or literary words; puns; emoji.',
  '- Health rules: only what the script says; no promises or claims ("painless", "best", "guaranteed", "100%", "cure"), no prices or offers, no numbers she did not say.',
].join('\n');

export const POOJA: ThumbPersona = {
  id: 'pooja', name: 'Dr. Pooja', poses: POOJA_POSES, hi: 'block', frame: POOJA_FRAME,
  identity: 'The woman facing the camera is the woman in the attached reference photos (Dr. Pooja, a Malayali dentist in her early thirties). Keep her face exactly: same face shape, skin tone, long wavy dark hair tied back loosely, small red bindi, small gold stud earrings. Do not beautify, slim, age or change her; it must be clearly the same person. Mouth closed in every photo (lips together, no teeth showing). She wears navy blue V-neck dental scrubs with a thin gold chain.',
  light: [P_CLINIC_DARK, POOJA_FRAME].join('\n'),
  about: () => 'this Instagram Reel. Dr. Pooja is a dentist at Smile Craft Dental Clinic in Kerala who explains teeth problems and everyday habits to ordinary Malayali families in simple spoken Malayalam',
  scene: 'a cinematic photo of Dr. Pooja in her dental clinic',
  rules: POOJA_RULES,
  size: 'a big 2-line headline of 3 to 6 words, with a small label above it',
  badgeRule: [
    'badge: the small label above the headline, ALL CAPS English, at most 22 characters.',
    '- If the reel is part of a series (the title or script says Part 1/2/3): "<TOPIC> · PART <N>". Use the part number from the title; never guess one.',
    '- Otherwise a 1 to 3 word topic tag that adds information, e.g. "DENTAL TIP", "MYTH OR FACT", "KIDS\' TEETH", or the place when she names one (e.g. "ALAPPUZHA"). Do not repeat the headline words.',
  ].join('\n'),
};

// ---- Dr. Athira, Nethra Sanjeevani (owner, 2026-12-12: "thumbnails like Ananthu and Jithu only", side icons too).
/** Camera and framing for every Athira photo: the top of the picture stays clear for the headline. */
const ATHIRA_FRAME = POOJA_FRAME;
const A_CLINIC_DARK = pplace('her Ayurveda eye and ENT clinic after hours, room lights off (a wooden treatment table, a hanging brass dhara pot and warm wall lamps glow softly behind her).', 'Low-key: a soft key light camera-left, a cool rim light behind her.');
const A_CONSULT = pplace('the eye examination room of her clinic in the morning (a slit-lamp, an eye chart on the wall and a green plant soft behind her).', 'Soft daylight from a big window camera-left, clean and fresh.');
const A_THERAPY = pplace('a calm Panchakarma treatment room (a polished wooden droni table, brass oil vessels, folded white towels, warm lamps blurred behind her).', 'Warm, soft key light camera-left, the room a little darker.');
const A_PHARMACY = pplace('the Ayurveda medicine shelf of her clinic (rows of amber glass bottles of herbal oils and jars of herbs, a brass lamp, blurred).', 'Warm, soft light.');
const A_HOME = pplace('a Kerala living room at night (a sofa, a TV glow and a warm table lamp blurred behind her).', 'A soft key light camera-left, the room dim.');
const A_VERANDA = P_VERANDA;
const A_RECEPTION = pplace('the reception of her clinic (a wooden desk, potted money plants, waiting chairs blurred behind her).', 'Soft daylight, calm and welcoming.');

export const ATHIRA_POSES: JithuPose[] = [
  { id: 'eye-point', label: 'pointing at her own eye, concerned (default: eye problems, strain, dryness, redness, vision)', pose: 'pointing with one index finger to just below her own eye, looking into the lens with a calm, concerned, knowing look, eyebrows slightly raised', setting: A_CONSULT },
  { id: 'phone-tired', label: 'holding a glowing phone, rubbing one eye (screen time, phone at night, eye strain, burning eyes)', pose: 'holding a glowing phone in one hand (the screen soft and unreadable) and rubbing one eye under her glasses with the other hand, a tired, wincing look', setting: A_HOME },
  { id: 'point', label: 'leaning in, pointing at the viewer (you are making this mistake)', pose: 'leaning in toward the camera and pointing her index finger straight at the viewer, eyebrows raised, a "listen to this" look', setting: A_CONSULT },
  { id: 'thinking', label: 'hand on chin, sceptical (myths, is it true?, does it really work?)', pose: 'one hand on her chin, eyes glancing up to the side, a sceptical half smile', setting: A_PHARMACY },
  { id: 'shocked', label: 'hands on her cheeks, shocked (damage, big mistakes, "you did what?")', pose: 'both hands on her cheeks, eyes wide, shocked, lips pressed together', setting: A_CLINIC_DARK },
  { id: 'count', label: 'counting on her fingers (3 tips, steps, a routine)', pose: 'both hands up in front of her chest, counting on her fingers and showing three fingers, explaining with energy', setting: A_CONSULT },
  { id: 'stop', label: 'palm up saying stop (stop doing this, never do this)', pose: 'one palm raised flat toward the camera in a firm "stop" gesture, serious, slightly frowning', setting: A_CLINIC_DARK },
  { id: 'ear', label: 'touching her ear, listening (ear pain, blocked ear, hearing, ear cleaning, buds)', pose: 'one hand cupped behind her ear, leaning slightly toward the camera as if listening hard, a questioning look', setting: A_CLINIC_DARK },
  { id: 'sinus', label: 'two fingers pressed beside her nose, wincing (sinus, blocked nose, headache, cold, allergy)', pose: 'pressing two fingertips on both sides of the bridge of her nose under her glasses, eyes half closed, wincing as if with a sinus headache', setting: A_HOME, outfit: 'a plain maroon cotton kurta with a thin gold chain' },
  { id: 'oil', label: 'holding a small amber bottle of herbal oil or ghee (Ayurveda medicines, Netra Tarpanam, Nasyam, oils)', pose: 'holding a small amber glass bottle of herbal oil up beside her face toward the camera, a calm, confident, knowing look', setting: A_PHARMACY },
  { id: 'dropper', label: 'holding an eye-drop bottle, one eyebrow raised (eye drops, drops in the nose, self-medication)', pose: 'holding a small white eye-drop bottle up between two fingers toward the camera, one eyebrow raised, a sceptical, warning look', setting: A_CONSULT },
  { id: 'herbs', label: 'holding a small brass bowl of fresh herbs, warm (home remedies, tradition, diet and habits)', pose: 'holding a small brass bowl of fresh green herbs (tulsi and curry leaves) in both hands at chest height, a warm, kind smile', setting: A_VERANDA, outfit: 'a cream Kerala cotton saree with a thin gold border and a thin gold chain' },
  { id: 'glasses-off', label: 'holding her glasses in one hand, serious (glasses, eyesight, cataract, eye tests)', pose: 'holding her glasses in one hand beside her face, looking straight into the camera with a serious, focused look', setting: A_CONSULT, outfit: 'a white doctor\'s coat over a pale green churidar, a thin gold chain' },
  { id: 'thumbs-up', label: 'warm smile, thumbs up (good habits, it is fine, it works)', pose: 'a big warm smile and a thumbs up toward the camera, relaxed and happy', setting: A_RECEPTION },
  { id: 'thumbs-down', label: 'thumbs down, unimpressed (bad habits, wrong products, home remedies that harm)', pose: 'giving a firm thumbs down toward the camera, lips pressed, unimpressed', setting: A_CLINIC_DARK },
  { id: 'whisper', label: 'whispering a tip (what nobody tells you, a simple trick)', pose: 'leaning in close to the camera with one hand raised beside her mouth as if whispering a secret, eyebrows raised, a knowing smile', setting: A_CLINIC_DARK },
  { id: 'arms', label: 'arms crossed in the Panchakarma room, confident (the truth, myths busted, Panchakarma, expert answer)', pose: 'standing beside the wooden treatment table with her arms crossed, a confident smile', setting: A_THERAPY },
  { id: 'kids', label: 'holding a small pair of children\'s glasses, warm (children\'s eyes, school, screens and kids)', pose: 'holding a small colourful pair of children\'s glasses up toward the camera, a warm, kind look, slightly tilted head', setting: A_VERANDA },
  { id: 'facepalm', label: 'facepalm, peeking through her fingers (silly habits everyone has)', pose: 'one hand over her forehead in a facepalm, peeking at the camera through her fingers, an embarrassed half grin', setting: A_HOME, outfit: 'a plain maroon cotton kurta with a thin gold chain' },
];

export const ATHIRA_RULES = [
  'HOW THE HEADLINE MUST SOUND: like a friendly Malayali Ayurveda doctor talking to ordinary families on camera, in the everyday Malayalam people in Kerala actually speak and type. Never like a translated, textbook or AI-written title.',
  '- English for the words Malayalis normally say in English: PHONE, SCREEN, EYE DROPS, GLASSES, SINUS, ALLERGY, DRY EYES, CATARACT, AC, DOCTOR, numbers. Written in ALL CAPS.',
  '- Malayalam script for the everyday spoken words that carry the feeling and for Ayurveda names: കണ്ണ്, ചെവി, മൂക്ക്, തൊണ്ട, വേദന, എരിച്ചിൽ, ചൊറിച്ചിൽ, കുട്ടികൾ, നസ്യം, തർപ്പണം, പഞ്ചകർമ്മ, and question tags such as ഉണ്ടോ?, ആണോ?, ഇല്ലേ?, എന്താ?, ചെയ്യല്ലേ, മതിയോ?, വേണ്ട, കാരണം.',
  '- The tone: one short spoken hook a patient or a parent would think, e.g. "Phone നോക്കി / കണ്ണ് എരിയുന്നോ?", "BUDS / ചെവിയിൽ ഇടല്ലേ".',
  '- INFORMATIVE + CURIOUS: from the thumbnail alone a viewer must know WHAT the reel is about (name the problem, the habit or the treatment) AND feel a gap only the reel fills: a question about their own eyes, ears or nose, or a surprising cause. Never a vague teaser like "കാരണം ഇതാണ്".',
  '- 3 to 6 words in total, on 2 lines. At most about 14 characters per line, so the letters stay big.',
  '- Start from what Dr. Athira actually says in the script: reuse or shorten her own phrase. Do not invent a new slogan.',
  '- NEVER: colon formulas; English questions translated word for word; formal or written Malayalam (ചെയ്യുക, താങ്കൾ, -ആകുന്നു); rare or literary words; puns; emoji.',
  '- Health rules: only what the script says; no promises or claims ("cure", "permanent", "100%", "no side effects", "without surgery", "remove your glasses"), no prices or offers, no numbers she did not say.',
].join('\n');

const ATHIRA_ICON_RULE = [
  'icons: exactly 2 small pictures shown beside her head (first = left, second = right), drawn as glossy 3D icons. Together with the headline they must tell the story in one glance, so a viewer who reads nothing else still understands the problem:',
  '- left: the symptom or what goes wrong (the pain). right: the cause or the hidden trap behind it (the fix only when the headline is about the fix).',
  '- picture (English, under 25 words): ONE concrete everyday object a Kerala patient or parent recognises instantly, plus at most one small sign that gives it its meaning (a red ✕ badge, a red question mark, a red down arrow, a green tick, a small red alarm burst). e.g. a phone glowing at night, an eye-drop bottle, a pair of glasses, cotton ear buds, an AC unit, a tissue box, a pillow, an amber bottle of herbal oil, a clock showing midnight, a school bag. No people, no faces, no eyes or body parts drawn realistically, no blood, no words, letters or numbers inside the picture.',
  '- label: what the icon means in this story, 1 or 2 words in ALL CAPS English, at most 14 characters (a number from the script is best), not the headline\'s words. e.g. "6 HOURS/DAY", "DRY EYES", "SELF DROPS?".',
  '- e.g. for a reel about burning eyes after using the phone at night: left "a smartphone glowing in the dark with a small red alarm burst on its corner" / "MIDNIGHT SCROLL"; right "a wall AC unit blowing cold air with a red question mark" / "DRY AIR".',
].join('\n');

export const ATHIRA: ThumbPersona = {
  id: 'athira', name: 'Dr. Athira', poses: ATHIRA_POSES, hi: 'block', frame: ATHIRA_FRAME, icons: true, iconRule: ATHIRA_ICON_RULE, viewer: 'a Malayali patient or parent',
  identity: 'The woman facing the camera is the woman in the attached reference photos (Dr. Athira, a Malayali Ayurveda eye and ENT doctor in her early thirties). Keep her face exactly: same round face shape, skin tone, full cheeks, long wavy black hair worn loose over her shoulders, small black bindi, thin metal-frame octagonal glasses, small stud earrings, a thin gold bracelet and a dark watch with a green strap. Do not beautify, slim, age or change her; it must be clearly the same person. She wears a cream cotton churidar with small printed trees and flowers and a sheer dupatta with a gold border.',
  light: [A_CLINIC_DARK, ATHIRA_FRAME].join('\n'),
  about: () => 'this Instagram Reel. Dr. Athira is an Ayurveda doctor at Nethra Sanjeevani, an eye, ENT and Panchakarma clinic in Kerala, who explains eye, ear, nose and throat problems, everyday habits and Ayurveda treatments to ordinary Malayali families in simple spoken Malayalam',
  scene: 'a cinematic photo of Dr. Athira in her Ayurveda eye and ENT clinic',
  rules: ATHIRA_RULES,
  size: 'a big 2-line headline of 3 to 6 words, with a small label above it',
  badgeRule: [
    'badge: the small label above the headline, ALL CAPS English, at most 22 characters.',
    '- If the reel is part of a series (the title or script says Part 1/2/3): "<TOPIC> · PART <N>". Use the part number from the title; never guess one.',
    '- Otherwise a 1 to 3 word topic tag that adds information, e.g. "EYE CARE", "MYTH OR FACT", "KIDS\' EYES", "SINUS", "PANCHAKARMA". Do not repeat the headline words.',
  ].join('\n'),
};

// ---- Per reel: headline + pose (two AI passes), then the layout (Chrome).

/** Where the pose set lives (outside the repo: photos of a real person). */
export const jithuPoseDir = () => path.join(os.homedir(), '.video-cleaner', 'stick-studio', 'poses', 'jithu');
/** Poses whose photo exists, in set order. */
export async function availablePoses(dir = jithuPoseDir(), persona: ThumbPersona = JITHU) {
  const files = new Set(await fs.readdir(dir).catch(() => [] as string[]));
  return persona.poses.filter((pose) => files.has(`pose-${pose.id}.png`));
}

/**
 * look: how the headline is set (owner, 2026-12-08: the grid all looked the same). block = key word on a white block
 * (Ananthu's default), tilt = each line a white sticker, slightly tilted, key word red, yellow = key word in yellow.
 * Unset: the persona's own look (Jithu blue, Ananthu block).
 */
export type ThumbLook = 'block' | 'blue' | 'tilt' | 'yellow';
export const THUMB_LOOKS: ThumbLook[] = ['block', 'blue', 'tilt', 'yellow'];
/** The looks a persona rotates through, its own first (Ananthu: white block; Jithu: his electric blue). */
export const personaLooks = (persona: Pick<ThumbPersona, 'hi'>): ThumbLook[] => (persona.hi === 'blue' ? ['blue', 'tilt', 'yellow'] : ['block', 'tilt', 'yellow']);
/** A story icon beside the head: its picture (a square cut from the Codex sheet, on white) and the word under it. */
export type ThumbIconFile = { file: string; label: string };
export type StickThumbText = { lines: string[]; highlight: string[]; pose: string; badge?: string; look?: ThumbLook; icons?: ThumbIconFile[] };
/** The look for a new thumbnail: not one of the account's latest two (older thumbnails, with no look saved, had the persona's own). */
export function nextThumbLook(recent: Array<ThumbLook | undefined>, looks: ThumbLook[] = personaLooks({ hi: 'block' })) {
  const last = recent[0] ?? looks[0];
  const unused = looks.filter((look) => !recent.slice(0, looks.length - 1).map((x) => x ?? looks[0]).includes(look));
  return unused[0] ?? looks[(looks.indexOf(last) + 1) % looks.length];
}
/** One headline the owner can pick: 2 lines, the words shown in blue, and why it works (from the reviewer). */
export type HeadlineOption = { lines: string[]; highlight: string[]; why?: string; badge?: string };
/** The pose and the headline options, best first. */
/** What a story icon shows (for Codex, in English) and the 1-2 word label under it. */
export type ThumbIcon = { picture: string; label: string };
export type ThumbPlan = { pose: string; options: HeadlineOption[]; icons?: ThumbIcon[] };

/**
 * How the headline must sound (owner, 2026-12-02: the first tries read like AI titles: "GOOGLE: OPEN / CLINIC: പൂട്ടി",
 * "GOOGLE ONLY? / 25 സ്ഥലങ്ങളിൽ / YOU THERE?"). The owner's approved example of the tone: "GOOGLE മാത്രം മതിയോ?".
 */
export const MANGLISH_RULES = [
  'HOW THE HEADLINE MUST SOUND: like a real Malayali creator talking on camera, in the everyday Manglish people in Kerala actually speak and type. Never like a translated or AI-written title.',
  '- English for the words Malayalis normally say in English: CLINIC, GOOGLE, ADS, PATIENTS, DOCTOR, REVIEW, BUDGET, LEAVE, OPEN, CALLS, BOOKING, POST, REEL, numbers. Written in ALL CAPS.',
  '- Malayalam script for the everyday spoken words that carry the feeling: question tags, verbs and small words such as മതിയോ?, പോരാ, ആണോ?, ഇല്ലേ?, എന്താ?, ചെയ്യല്ലേ, പോയി, കിട്ടും, വേണ്ട, ഇനി, വെറുതെ, മാത്രം, ഇപ്പോഴും, കാരണം. Usually 1 or 2 Malayalam words, at most 3. Spoken forms only, spelt the way people write them.',
  '- The approved example of the tone: "GOOGLE / മാത്രം മതിയോ?": one short spoken hook a clinic owner would ask himself.',
  // Ananthu's style (owner, 2026-12-09: "just follow the style of ananthu" for Jithu's thumbnails too).
  '- INFORMATIVE + CURIOUS: from the thumbnail alone a clinic owner must know WHAT the reel is about (name the topic: GOOGLE, ADS, REVIEWS, WHATSAPP, BOOKING, REELS) AND feel a gap only the reel fills: a question he wants answered, a surprising number from the script, or a "this instead of that" contrast. e.g. "GOOGLE REVIEW / ഇങ്ങനെ ചോദിക്കണം", "ADS-ന് ₹5000 / വെറുതെ കളയണോ?". Never vague ("ഇത് കണ്ടോ?") and never the whole answer.',
  '- 3 to 6 words in total, on 2 lines (3 only if it really needs it). At most about 14 characters per line, so the letters stay big.',
  '- Start from what Jithu actually says in the script: reuse or shorten his own phrase. Do not invent a new slogan.',
  '- The photo already shows a clinic, so the headline does not need the word CLINIC; use CLINIC, PATIENTS or DOCTOR only when it is the natural word (e.g. "GOOGLE-ൽ OPEN / CLINIC പൂട്ടി").',
  '- NEVER: colon formulas ("GOOGLE: OPEN", "CLINIC: ..."); English questions translated word for word ("YOU THERE?", "GOOGLE ONLY?"); formal or written Malayalam (case endings like -ങ്ങളിൽ, -ആകുന്നു, ചെയ്യുക, താങ്കൾ); rare or literary words; a Malayalam word dropped in just to have one; puns; clickbait the script does not back up; emoji.',
  '- Only what the script says: no invented numbers or results, no guarantees, no medical promises.',
].join('\n');

const OPTION_ITEM = {
  type: 'object', additionalProperties: false, required: ['lines', 'highlight', 'why', 'badge'],
  properties: { lines: { type: 'array', minItems: 2, maxItems: 3, items: { type: 'string' } }, highlight: { type: 'array', maxItems: 3, items: { type: 'string' } }, why: { type: 'string' }, badge: { type: 'string' } },
} as const;

/** Pass 1 (writer): the pose and 6 headline options. */
export const THUMB_WRITER_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['pose', 'options'],
  properties: { pose: { type: 'string' }, options: { type: 'array', minItems: 3, maxItems: 6, items: OPTION_ITEM } },
} as const;

/** Pass 2 (reviewer): the best 3 headlines, fixed where needed, best first. */
export const THUMB_REVIEW_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['options'],
  properties: { options: { type: 'array', minItems: 1, maxItems: 3, items: OPTION_ITEM } },
} as const;
const ICONS_PROPERTY = { type: 'array', minItems: 2, maxItems: 2, items: { type: 'object', additionalProperties: false, required: ['picture', 'label'], properties: { picture: { type: 'string' }, label: { type: 'string' } } } } as const;
/** The same two passes with the 2 story icons (personas with icons). */
const withIcons = (schema: { required: readonly string[]; properties: Record<string, unknown> }) => ({ ...schema, required: [...schema.required, 'icons'], properties: { ...schema.properties, icons: ICONS_PROPERTY } });
export const thumbWriterSchema = (persona: ThumbPersona) => (persona.icons ? withIcons(THUMB_WRITER_SCHEMA) : THUMB_WRITER_SCHEMA);
export const thumbReviewSchema = (persona: ThumbPersona) => (persona.icons ? withIcons(THUMB_REVIEW_SCHEMA) : THUMB_REVIEW_SCHEMA);

/**
 * The 2 icons beside his head (owner, 2026-12-10: "relatable icons in the side ... with these icons the viewer should
 * understand what we are communicating"). Together with the headline they tell the problem in one glance.
 */
export const ICON_RULE = [
  'icons: exactly 2 small pictures shown beside his head (first = left, second = right), drawn as glossy 3D icons. Together with the headline they must tell the story in one glance, so a viewer who reads nothing else still understands the problem:',
  '- left: what the owner loses or what goes wrong (the pain). right: the cause or the hidden trap behind it (the fix only when the headline is about the fix).',
  '- picture (English, under 25 words): ONE concrete object a business owner recognises instantly, plus at most one small sign that gives it its meaning (a red ✕ badge, a red question mark, a broken chain, a red down arrow, a green tick). When the story is about an app, use that app\'s icon (Instagram, WhatsApp, Gmail, Google, Excel, Tally); otherwise an everyday object (key, padlock, rupee notes, phone, bill, calendar, staff ID card, shop shutter). No people, no faces, no words, letters or numbers inside the picture.',
  '- label: what the icon means in this story, 1 or 2 words in ALL CAPS English, at most 14 characters (a number from the script is best), not the headline\'s words. e.g. "12K FOLLOWERS", "PASSWORD?", "₹500/MONTH".',
  '- e.g. for a reel about losing the Instagram page when the staff member who ran it resigns: left "the Instagram app icon with a red ✕ badge on its corner" / "12K FOLLOWERS"; right "a gold door key on a ring" / "PASSWORD?".',
].join('\n');

const about = (duo: boolean) => `this Instagram Reel${duo ? ', a Malayalam comedy sketch where Jithu explains a marketing tip to a clinic owner and loud Vackachan (an old-school achayan) argues back' : ''}. Jithu is a young Malayali marketing consultant who helps clinic owners (doctors, dentists) get more patients`;
export const JITHU: ThumbPersona = { id: 'jithu', name: 'Jithu', poses: JITHU_POSES, identity: IDENTITY, light: POSE_LIGHT, frame: JITHU_FRAME, about, scene: 'a dark, cinematic photo of Jithu in a clinic', rules: MANGLISH_RULES, whatsapp: '919567804584', instagram: 'https://www.instagram.com/clinic_growth_hacker',
  // Ananthu's style (owner, 2026-12-09): the key word on a white block (rotating with tilt and yellow) and a small label.
  hi: 'block', size: 'a big 2-line headline of 3 to 6 words, with a small label above it', icons: true,
  badgeRule: [
    'badge: the small label above the headline, ALL CAPS English, at most 22 characters.',
    '- If the reel is part of a series (the title or script says Part 1/2/3, episode, trailer, "last part", "next part"): "<SERIES TOPIC> · PART <N>", e.g. "CLINIC GROWTH · PART 2". Use the part number from the title; never guess one.',
    '- Otherwise a 1 to 3 word topic tag that adds information, e.g. "CLINIC MARKETING", "GOOGLE TIP", "INSTAGRAM HACK", "CASE STUDY". Do not repeat the headline words.',
  ].join('\n'),
};
/** Where a persona's pose set lives (outside the repo: photos of a real person). */
/**
 * Camera reels (owner, 2026-12-11: "else our feed becomes uneven"): the cover photo is a frame of the reel's own video,
 * re-shot by AI in the look of the pose set (same person, clothes and pose; cleaner place and light), then the same
 * headline design. Its pose id starts with CAMERA_POSE and the photo lives in the reel's folder.
 */
export const CAMERA_POSE = 'cam-';
export const cameraPoseChoice = (persona: ThumbPersona): JithuPose => ({ id: 'camera', label: `a frame of ${persona.name}'s own video for this reel (the only photo)`, pose: '' });
export function cameraPosePrompt(persona: ThumbPersona) {
  return [
    `Re-make the attached photo (a still from ${persona.name}'s own phone video) as a photorealistic cinematic portrait for an Instagram Reel cover.`,
    'KEEP EXACTLY from the attached photo: the face (same face shape, skin tone, hair, any bindi, glasses or beard), the clothes and jewellery, the pose, the hands and the expression. Do not beautify, slim, age or change the person; it must be clearly the same person in the same moment. Mouth closed.',
    'CHANGE ONLY the photography: SETTING AND LIGHT: the same place as in the attached photo, tidied and made more cinematic. A soft key light camera-left, clean and fresh. Background soft and out of focus, a little darker than the face; colour natural with warm skin, rich blacks, no blown highlights, no haze, no neon colours. Remove any phone held in the hands and any clip-on microphone.',
    persona.frame ?? '',
  ].filter(Boolean).join('\n');
}
/**
 * "From my photo" (owner, 2026-12-12): the cover photo made from a photo the creator picked, in the look of their
 * other covers. Their request (optional) is followed; a photo with nobody in it gets the person from the reference photo.
 */
export function ownPhotoPosePrompt(persona: ThumbPersona, note?: string, withReference = false) {
  return [
    `Re-make the first attached photo (picked by ${persona.name} for the cover of their Instagram Reel) as a photorealistic cinematic portrait for the reel cover, vertical 9:16.`,
    'KEEP EXACTLY from the attached photo: every person in it (same face shape, skin tone, hair, any bindi, glasses or beard), their clothes, pose, hands and expression. Do not beautify, slim, age or change anyone. Keep what the photo is about (the place, the objects that matter).',
    withReference ? `If the first photo shows no person, put ${persona.name} from the second attached photo into it, naturally, facing the camera, chest up, in the lower half of the frame. Same face, exactly.` : '',
    'CHANGE ONLY the photography: a soft key light, clean and fresh; background soft and a little darker than the face; natural colour, warm skin, rich blacks, no haze, no neon. Leave the top third calm and uncluttered: a headline goes there. No text, no logos, no watermarks.',
    note ? `THE CREATOR ASKED: ${note}` : '',
    persona.frame ?? '',
  ].filter(Boolean).join('\n');
}
export const personaPoseDir = (persona: ThumbPersona) => path.join(os.homedir(), '.video-cleaner', 'stick-studio', 'poses', persona.id);

const badgeLine = (persona: ThumbPersona) => persona.badgeRule ?? 'badge: always an empty string (no label on these thumbnails).';
const titleLine = (title?: string) => (title ? `The reel's title: "${title.slice(0, 120)}"` : '');

/**
 * The owner's request comes first and wins over the house rules (owner, 2026-12-10: "when we ask to change the thumbnail
 * the instruction is not being considered"; it used to sit after the return format, as an afterthought).
 */
const ownerRequest = (notes?: string) => (notes ? [
  `THE OWNER'S REQUEST FOR THIS THUMBNAIL (the most important instruction; where it conflicts with the rules below, the request wins; only the facts must still come from the script): ${notes}`,
  '',
] : []);
const followRequest = (notes: string | undefined, posePick: boolean) => (notes ? `\nCheck before you answer: every option follows the owner's request ("${notes}")${posePick ? ', and if it names or describes a photo, pose is that photo' : ''}.` : '');
/**
 * Meaning first (owner, 2026-12-10: "thumbnails should be very meaningful, should understand what problem we are solving;
 * currently it is abrupt"): a mid-story twist ("OTP പോയത് STAFF-ന്റെ GMAIL-ൽ!") only makes sense after the reel.
 */
export const MEANING_RULE = '- MEANING FIRST: someone who has not seen the reel must understand from the headline (with the label) alone the PROBLEM the reel solves: who loses what, or what goes wrong. Say the problem in plain words. Never a detail or twist from the middle of the story that only makes sense after watching. e.g. for a reel about losing the Instagram page when the staff member who ran it resigns: "OTP പോയത് / STAFF GMAIL-ൽ!" is a detail (abrupt); "STAFF പോയി, / PAGE-ഉം പോയി!" is the problem.';

/** The same rule for an account whose viewers do not read Malayalam (GoAsian Wellness, owner 2026-12-25). */
export const ENGLISH_MEANING_RULE = '- MEANING FIRST: someone who has not seen the reel must understand from the headline (with the label) alone the PROBLEM or the wrong belief the reel clears up. Say it in plain words. Never a detail or twist from the middle of the story that only makes sense after watching. e.g. for a reel about losing the Instagram page when the staff member who ran it resigns: "THE CODE WENT / TO HIS GMAIL" is a detail (abrupt); "STAFF LEFT. / SO DID OUR PAGE" is the problem.';
const meaningRule = (persona: ThumbPersona) => (persona.english ? ENGLISH_MEANING_RULE : MEANING_RULE);
const keyWord = (persona: ThumbPersona) => (persona.english ? 'the word that carries the point' : 'the Malayalam word');

export function buildThumbWriterPrompt(script: string, duo: boolean, poses: JithuPose[], notes?: string, persona: ThumbPersona = JITHU, title?: string) {
  return [
    `Write the thumbnail headline for ${persona.about(duo)}. The thumbnail is ${persona.scene} with ${persona.size ?? 'a huge 2-line headline of only 2 to 4 words'} over the top.`,
    titleLine(title),
    '',
    ...ownerRequest(notes),
    'The reel script:',
    `"""${script.slice(0, 5000)}"""`,
    '',
    persona.rules,
    meaningRule(persona),
    '',
    'Return:',
    `- options: 6 different headline options following the rules above. For each: lines (2 lines, top to bottom), highlight (the 1 or 2 words or numbers shown in electric blue, copied exactly from lines: usually ${keyWord(persona)} or the key number), why (the script phrase it comes from, in a few words), and:`,
    badgeLine(persona),
    `- pose: the id of the photo of ${persona.name} that fits the topic best, one of:\n${poses.map((pose) => `  ${pose.id}: ${pose.label}`).join('\n')}`,
    persona.icons ? `- ${persona.iconRule ?? ICON_RULE}\n  (They go with your first option.)` : '',
    followRequest(notes, true),
  ].filter((line) => line !== undefined).join('\n').replace(/\n{3,}/g, '\n\n');
}

export function buildThumbReviewPrompt(script: string, duo: boolean, candidates: HeadlineOption[], notes?: string, persona: ThumbPersona = JITHU, title?: string, icons?: ThumbIcon[]) {
  return [
    `You are a senior Instagram editor ${persona.english ? 'who writes thumbnails for top English-language health creators' : 'from Kerala, a native Malayalam speaker who writes thumbnails for top Malayali creators'}. Review the headline options for the thumbnail of ${persona.about(duo)}.`,
    titleLine(title),
    '',
    ...ownerRequest(notes),
    'The reel script:',
    `"""${script.slice(0, 5000)}"""`,
    '',
    persona.rules,
    meaningRule(persona),
    '',
    'The candidates:',
    ...candidates.map((option, i) => `${i + 1}. ${option.lines.join(' / ')}${option.badge ? `  [label: ${option.badge}]` : ''}`),
    '',
    ...(notes ? ["Throw out every option that does not follow the owner's request; if none is left, write new ones from the script that do."] : []),
    'Throw out any that only makes sense after watching the reel (a detail or twist instead of the problem); put first the one that makes the problem clearest in one second.',
    `Read each one aloud in your head. Throw out any that ${persona.english ? 'is not in English, that a person would not actually say, that sound bookish, formal' : 'a Malayali would not actually say, that sound bookish, formal, translated from English'} or AI-written, that have a spelling or grammar mistake, that are not clear in one second, or that the script does not back up.`,
    'Fix small things in the good ones (a more natural word, correct spelling, shorter). You may write a better one from the script if none is natural enough.',
    `Return options: the best 3 (fewer only if the rest are bad), best first. For each: lines, highlight (1 or 2 words or numbers copied exactly from lines, usually ${keyWord(persona)} or the key number), why (in one short English sentence: why ${persona.viewer ?? (persona.id === 'jithu' ? 'a Malayali clinic owner' : persona.id === 'pooja' ? 'a Malayali patient or parent' : 'a Malayali business owner')} would stop on it), and:`,
    badgeLine(persona),
    persona.icons ? `And ${persona.iconRule ?? ICON_RULE}\n  They go with your FIRST option. The writer suggested: ${(icons ?? []).map((icon) => `"${icon.picture}" / "${icon.label}"`).join(' and ') || 'nothing'}. Keep them if they tell the story clearly, else write better ones.` : '',
    followRequest(notes, false),
  ].filter((line) => line !== undefined).join('\n').replace(/\n{3,}/g, '\n\n');
}

const MALAYALAM_RUN = /[ഀ-ൿ‌‍]+/g;
/** Tidy one headline: English in capitals, highlights only words that are in it (default: its Malayalam words). */
export const cleanBadge = (raw: unknown) => String(raw ?? '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 26);
export function cleanHeadline(rawLines: unknown, rawHighlight?: unknown, rawBadge?: unknown): HeadlineOption | null {
  const lines = (Array.isArray(rawLines) ? rawLines : String(rawLines ?? '').split('\n')).map((line) => String(line).replace(/\s+/g, ' ').trim().toUpperCase()).filter(Boolean).slice(0, 3);
  if (lines.length < 1 || lines.join('').length > 70) return null;
  const text = lines.join(' ');
  let highlight = [...new Set((Array.isArray(rawHighlight) ? rawHighlight : []).map((word) => String(word).trim().toUpperCase()))].filter((word) => word && text.includes(word)).slice(0, 3);
  if (!highlight.length) highlight = [...new Set(text.match(MALAYALAM_RUN) ?? [])].slice(0, 2);
  const badge = cleanBadge(rawBadge);
  return { lines, highlight, ...(badge ? { badge } : {}) };
}

export function cleanHeadlineOptions(raw: unknown, max: number): HeadlineOption[] {
  const list = Array.isArray((raw as { options?: unknown })?.options) ? (raw as { options: unknown[] }).options : [];
  const seen = new Set<string>(); const out: HeadlineOption[] = [];
  for (const item of list) {
    const value = (item ?? {}) as { lines?: unknown; highlight?: unknown; why?: unknown; badge?: unknown };
    const option = cleanHeadline(value.lines, value.highlight, value.badge);
    if (!option || option.lines.length < 2 || seen.has(option.lines.join('|'))) continue;
    seen.add(option.lines.join('|'));
    const why = String(value.why ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
    out.push({ ...option, ...(why ? { why } : {}) });
  }
  return out.slice(0, max);
}

/** Exactly 2 icons with a picture and a short label, else none. */
export function cleanThumbIcons(raw: unknown): ThumbIcon[] | undefined {
  const list = Array.isArray((raw as { icons?: unknown })?.icons) ? (raw as { icons: unknown[] }).icons : [];
  const icons = list.map((item) => {
    const value = (item ?? {}) as { picture?: unknown; label?: unknown };
    return { picture: String(value.picture ?? '').replace(/\s+/g, ' ').trim().slice(0, 300), label: String(value.label ?? '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 16) };
  }).filter((icon) => icon.picture && icon.label).slice(0, 2);
  return icons.length === 2 ? icons : undefined;
}

export function cleanThumbPlan(raw: unknown, poses: JithuPose[]): ThumbPlan {
  const value = (raw ?? {}) as Record<string, unknown>;
  const pose = poses.find((p) => p.id === String(value.pose ?? '').trim())?.id ?? poses[0]?.id ?? 'consult';
  const options = cleanHeadlineOptions(value, 6);
  if (!options.length) throw new Error('No thumbnail headlines came back');
  const icons = cleanThumbIcons(value);
  return { pose, options, ...(icons ? { icons } : {}) };
}

/**
 * No repeats (owner, 2026-12-08: the grid showed the same phone photo 3 times): photos used by the account's latest
 * thumbnails are not offered, as long as at least 4 others are left (the oldest of them come back first). A small set
 * (Dr Abhisha has 3 photos) still never repeats the latest one.
 */
export function freshPoses(poses: JithuPose[], recent: string[], keep = 4) {
  const used = [...recent];
  while (used.length) {
    const blocked = new Set(used); const left = poses.filter((pose) => !blocked.has(pose.id));
    if (left.length >= Math.max(1, Math.min(keep, poses.length - 1))) return left;
    used.pop(); // the oldest one is allowed again
  }
  return poses;
}

/** The two AI passes: the writer's 6 options, then the reviewer's best 3 (the writer's first 3 if the review fails). */
export async function planStickThumbnail(options: { script: string; duo: boolean; notes?: string; title?: string; writer: TextModelChoice; reviewer: TextModelChoice; config: TextModelConfig; workDir: string; poses?: JithuPose[]; persona?: ThumbPersona; recent?: string[]; log?: (line: string) => void }): Promise<ThumbPlan> {
  const persona = options.persona ?? JITHU;
  const all = options.poses ?? await availablePoses(personaPoseDir(persona), persona); if (!all.length) throw new Error(`${persona.name} has no thumbnail poses yet.`);
  // A request may name a photo used recently: then every photo is offered (the no-repeat rule must not block it).
  const poses = options.notes ? all : freshPoses(all, options.recent ?? []);
  // An English account never gets a Malayalam headline, unless the owner's request for this thumbnail asks for one.
  const readable = <T extends HeadlineOption>(list: T[]) => (persona.english && !/malayalam|[\u0D00-\u0D7F]/i.test(options.notes ?? '') ? list.filter((option) => !MALAYALAM.test([...option.lines, option.badge ?? ''].join(' '))) : list);
  const written = cleanThumbPlan(await generateStructuredText({ choice: options.writer, config: options.config, workDir: options.workDir, outputName: 'stick-thumb-write',
    prompt: buildThumbWriterPrompt(options.script, options.duo, poses, options.notes, persona, options.title), schema: thumbWriterSchema(persona) as unknown as Record<string, unknown> }), poses);
  written.options = readable(written.options); if (!written.options.length) throw new Error('No English headline came back. Try again.');
  let reviewedIcons: ThumbIcon[] | undefined;
  const reviewed = await generateStructuredText({ choice: options.reviewer, config: options.config, workDir: options.workDir, outputName: 'stick-thumb-review',
    prompt: buildThumbReviewPrompt(options.script, options.duo, written.options, options.notes, persona, options.title, written.icons), schema: thumbReviewSchema(persona) as unknown as Record<string, unknown> })
    .then((raw) => { reviewedIcons = cleanThumbIcons(raw); return readable(cleanHeadlineOptions(raw, 3)); }).catch((error) => { options.log?.(`review pass failed, using the writer's options: ${error instanceof Error ? error.message : String(error)}`); return [] as HeadlineOption[]; });
  const icons = persona.icons ? (reviewed.length && reviewedIcons) || written.icons : undefined;
  return { pose: written.pose, options: reviewed.length ? reviewed : written.options.slice(0, 3), ...(icons ? { icons } : {}) };
}

const MALAYALAM = /[ഀ-ൿ‌‍]+/;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** One headline line as HTML: Malayalam runs in the Malayalam face, highlighted words in blue. */
export function headlineLineHtml(line: string, highlight: string[]) {
  return line.split(/(\s+)/).map((part) => {
    if (!part.trim()) return ' ';
    const hi = highlight.some((word) => word.split(/\s+/).includes(part) || part === word);
    const html = part.split(new RegExp(`(${MALAYALAM.source})`)).filter(Boolean)
      .map((run) => (MALAYALAM.test(run) ? `<span class="ml">${escapeHtml(run)}</span>` : escapeHtml(run))).join('');
    return hi ? `<span class="hi">${html}</span>` : html;
  }).join('');
}

/** Lines for the layout: a very long line is split at the space nearest its middle (up to 3 lines). */
export function layoutLines(lines: string[], maxChars = 20) {
  const out = [...lines];
  while (out.length < 3) {
    const i = out.reduce((best, line, j) => (line.length > out[best].length ? j : best), 0);
    const line = out[i]; if (line.length <= maxChars) break;
    const spaces = [...line.matchAll(/ /g)].map((m) => m.index!); if (!spaces.length) break;
    const cut = spaces.reduce((best, at) => (Math.abs(at - line.length / 2) < Math.abs(best - line.length / 2) ? at : best));
    out.splice(i, 1, line.slice(0, cut), line.slice(cut + 1));
  }
  return out;
}

/**
 * The finished thumbnail page (1080x1920): the pose photo, a shade under the headline, the headline (each line fitted
 * to the width, no line more than 1.45x another), then the cut-out Jithu on top so his hair covers the lower part of
 * the last line (less when that line is Malayalam). Without a cutout the headline ends just above his head.
 * A photo with the head high in the frame (Pooja's count pose starts at 456 px, owner 2026-12-09: the headline came out
 * tiny) slides down by up to 200 px, the gap above filled with a blurred copy of the photo, so the headline keeps room.
 */
/** Where the top of the head should be at least (Jithu's and Ananthu's photos: 530 to 850 px). */
const HEAD_ROOM = 640;
/** The most a photo slides down (more would cut too much off the bottom: hands, a held object). */
const MAX_PHOTO_SHIFT = 200;

/** The 2 icon tiles, behind the cut-out person (left tilts left, right tilts right), each with its label under it. */
function iconsHtml(icons: ThumbIconFile[] | undefined, tops: [number, number] | undefined, shift: number, url: (file: string) => string) {
  if (!icons?.length || !tops) return '';
  return icons.slice(0, 2).map((icon, i) => `<div class="ic" style="${i ? 'right' : 'left'}:${ICON_X}px;top:${Math.round(tops[i] + shift)}px;transform:rotate(${i ? 7 : -8}deg)"><img src="${url(icon.file)}"><small>${escapeHtml(icon.label)}</small></div>`).join('');
}

export function thumbnailHtml(options: { scene: string; person?: string; headTop: number; text: StickThumbText; fontsDir: string; hi?: 'blue' | 'block'; iconTops?: [number, number] }) {
  const look = options.text.look ?? (options.hi === 'blue' ? 'blue' : 'block');
  const tiltKey = options.hi === 'blue' ? '#1F5BFF' : '#E11D2E'; // Jithu's tilted stickers keep his blue key word
  const url = (file: string) => `file://${encodeURI(file)}`;
  const font = (name: string) => url(path.join(options.fontsDir, name)).replace(/\[/g, '%5B').replace(/\]/g, '%5D');
  const lines = layoutLines(options.text.lines);
  const overlap = !options.person ? -0.12 : MALAYALAM.test(lines.at(-1) ?? '') ? 0.14 : 0.3;
  const shift = Math.round(Math.min(MAX_PHOTO_SHIFT, Math.max(0, HEAD_ROOM - options.headTop)));
  const headTop = Math.round(options.headTop) + shift;
  const down = shift ? ` style="top:${shift}px"` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Head;src:url("${font('Anton-Regular.ttf')}")}
@font-face{font-family:Mal;src:url("${font('NotoSansMalayalam[wdth,wght].ttf')}");font-weight:100 900;font-stretch:62.5% 100%}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:#000}
.l{position:absolute;inset:0;width:1080px;height:1920px}
.bg{object-fit:cover}
.shade{background:linear-gradient(180deg,rgba(6,10,14,.78) 0%,rgba(6,10,14,.55) 22%,rgba(6,10,14,.18) 38%,rgba(6,10,14,0) 50%)}
#head{position:absolute;left:0;width:1080px;display:flex;flex-direction:column;align-items:center}
.line{font-family:Head;color:#fff;line-height:.9;white-space:nowrap;letter-spacing:-.005em;text-shadow:0 4px 0 rgba(0,0,0,.18),0 14px 36px rgba(0,0,0,.55)}
.ml{font-family:Mal;font-weight:900;font-stretch:62.5%;letter-spacing:-.01em;font-size:1.18em;line-height:.8;display:inline-block;transform:translateY(.04em)}
${{
  block: '.hi{color:#0B0B0C;background:#fff;text-shadow:none;display:inline-block;line-height:1;padding:.06em .14em .02em;border-radius:.06em;box-shadow:0 14px 36px rgba(0,0,0,.55)} .line+.line{margin-top:.16em}',
  tilt: `#head{transform:rotate(-3deg)} .line{background:#fff;color:#0B0B0C;line-height:1;padding:.07em .16em .02em;border-radius:.05em;text-shadow:none;box-shadow:0 14px 36px rgba(0,0,0,.6)} .line+.line{margin-top:.12em} .line:nth-of-type(even){transform:rotate(2deg) translateX(.2em)} .hi{color:${tiltKey}}`,
  yellow: '.hi{color:#FFD60A;text-shadow:0 4px 0 rgba(0,0,0,.22),0 14px 36px rgba(0,0,0,.6)} .line+.line{margin-top:.06em}',
  blue: '.hi{color:#3B7BFF;text-shadow:0 4px 0 rgba(0,0,0,.18),0 14px 36px rgba(0,0,0,.55),0 0 34px rgba(59,123,255,.35)}',
}[look]}
.fill{filter:blur(32px) brightness(.85);transform:scale(1.25);transform-origin:50% 0}
.down{-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 180px);mask-image:linear-gradient(180deg,transparent 0,#000 180px)}
.person{filter:drop-shadow(0 -4px 18px rgba(0,0,0,.45))}
.ic{position:absolute;width:190px;height:190px;border-radius:44px;background:#fff;box-shadow:0 18px 40px rgba(0,0,0,.55),0 0 0 6px rgba(255,255,255,.18)}
.ic img{position:absolute;inset:10px;width:170px;height:170px;border-radius:36px;object-fit:contain}
.ic small{position:absolute;top:206px;left:50%;transform:translateX(-50%);font-family:Head,Mal;font-size:40px;line-height:1;letter-spacing:.04em;color:#fff;white-space:nowrap;text-shadow:0 4px 14px rgba(0,0,0,.85),0 0 4px rgba(0,0,0,.6)}
.badge{align-self:center;margin-bottom:26px;font-family:Head;font-size:58px;line-height:1;letter-spacing:.06em;color:#fff;padding:14px 30px 12px;border:3px solid rgba(255,255,255,.9);border-radius:999px;background:rgba(6,10,14,.55);white-space:nowrap}
</style></head><body>
${shift ? `<img class="l bg fill" src="${url(options.scene)}">` : ''}<img class="l bg${shift ? ' down' : ''}"${down} src="${url(options.scene)}">
<div class="l shade"></div>
<div id="head">${options.text.badge ? `<div class="badge">${escapeHtml(options.text.badge)}</div>` : ''}${lines.map((line) => `<div class="line">${headlineLineHtml(line, options.text.highlight)}</div>`).join('')}</div>
${iconsHtml(options.text.icons, options.iconTops, shift, url)}${options.person ? `<img class="l person"${down} src="${url(options.person)}">` : ''}
<script>
document.fonts.ready.then(() => {
  const lines = [...document.querySelectorAll('.line')];
  const fit = lines.map((el) => { el.style.fontSize = '100px'; return Math.min(230, 100 * 900 / el.scrollWidth); });
  const smallest = Math.min(...fit); // no line more than 1.45x another, so a short word does not dwarf the hook
  lines.forEach((el, i) => { el.style.fontSize = Math.min(fit[i], smallest * 1.45) + 'px'; });
  const head = document.getElementById('head'); const last = lines[lines.length - 1];
  // The block ends just behind his head; if it would rise into the top 250 px (cropped in the profile grid), the
  // letters get smaller rather than the block sliding down over his face.
  const place = () => ${headTop} + last.offsetHeight * ${overlap} - head.offsetHeight;
  for (let i = 0; i < 4 && place() < 250; i++) {
    const shrink = Math.max(0.6, (${headTop} - 250) / (head.offsetHeight - last.offsetHeight * ${overlap}));
    lines.forEach((el) => { el.style.fontSize = parseFloat(el.style.fontSize) * shrink + 'px'; });
    // The label shrinks with the headline, so it never ends up bigger than the words under it.
    const badge = document.querySelector('.badge');
    if (badge) { const size = Math.max(40, parseFloat(getComputedStyle(badge).fontSize) * Math.sqrt(shrink)); badge.style.fontSize = size + 'px'; badge.style.marginBottom = (size * 0.45) + 'px'; }
  }
  head.style.top = Math.max(250, place()) + 'px';
});
</script></body></html>`;
}

const exec = promisify(execFile);

/** Icon tiles: 190 px squares 46 px in from each side; the label under one takes about 70 px more. */
const ICON_X = 46; const ICON_BOX = 190; const ICON_TALL = 270;
/**
 * Where the 2 tiles go (top, in photo pixels): beside his head, where the cut-out person covers them least.
 * alpha: the cut-out's alpha at 1/10 size (108x192, row by row). Searches from just under the headline down to the
 * desk; a little below the top of his head is preferred when spots are equally clear.
 */
export function iconSpots(alpha: Uint8Array, headTop: number, width = 108, height = 192): [number, number] {
  const scale = 1080 / width;
  const spot = (left: boolean) => {
    const x0 = Math.floor((left ? ICON_X : 1080 - ICON_X - ICON_BOX) / scale); const x1 = Math.ceil((left ? ICON_X + ICON_BOX : 1080 - ICON_X) / scale);
    const want = headTop + 280; let best = { top: want, cost: Infinity };
    for (let top = Math.max(headTop + 80, 300); top + ICON_TALL <= 1640; top += 10) {
      let covered = 0; let cells = 0;
      for (let y = Math.floor(top / scale); y < Math.min(height, Math.ceil((top + ICON_TALL) / scale)); y++) for (let x = x0; x < x1; x++) { cells++; if (alpha[y * width + x] > 100) covered++; }
      const cost = covered / Math.max(1, cells) + Math.abs(top - want) / 4000;
      if (cost < best.cost) best = { top, cost };
    }
    return best.top;
  };
  return [spot(true), spot(false)];
}

/** The cut-out person's alpha at 1/10 size (108x192 bytes), for iconSpots. */
export async function personAlpha(ffmpegBin: string, cutout: string) {
  const { stdout } = await exec(ffmpegBin, ['-v', 'error', '-i', cutout, '-vf', 'scale=108:192,format=rgba,alphaextract,format=gray', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { encoding: 'buffer', maxBuffer: 1 << 20, timeout: 30_000 });
  if ((stdout as Buffer).length !== 108 * 192) throw new Error('Could not read the cut-out photo.');
  return new Uint8Array(stdout as Buffer);
}

/** One Codex picture with both icons side by side on white (owner: "codex image gen only, one sheet"). */
export function thumbIconSheetPrompt(icons: ThumbIcon[]) {
  return [
    'ONE wide horizontal 3:2 image on a plain, pure white (#FFFFFF) background, with exactly 2 separate icons side by side and nothing else:',
    `- LEFT icon, centred in the left half: ${icons[0].picture}`,
    `- RIGHT icon, centred in the right half: ${icons[1].picture}`,
    'Each icon fills about 60% of the image height, with a wide band of empty white between the two and white all around them, so the image can be cut down the middle.',
    'Style for both, identical: a glossy 3D icon like a premium iOS emoji or 3D app-icon render: bold simple shapes, rich saturated colours, soft studio light, a soft shadow under it. Clear and readable even when shown very small.',
    'No text, no letters, no numbers, no words, no people, no faces, no frame, no scene or background objects. Pure white everywhere except the 2 icons.',
  ].join('\n');
}

/**
 * Cut the sheet into 2 square icons on white: each half is trimmed to its icon (pixels darker than near-white) and
 * squared around it with a margin, then saved at 400x400.
 */
export async function cutIconSheet(options: { ffmpegBin: string; sheet: string; outDir: string; prefix: string }) {
  const W = 1200;
  const gray = (await exec(options.ffmpegBin, ['-v', 'error', '-i', options.sheet, '-vf', `scale=${W}:-2`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { encoding: 'buffer', maxBuffer: 64 << 20, timeout: 60_000 })).stdout as Buffer;
  const H = Math.floor(gray.length / W);
  if (H < 200) throw new Error('The icon sheet came back empty.');
  await fs.mkdir(options.outDir, { recursive: true });
  const files: string[] = [];
  for (const half of [0, 1]) {
    const xa = half * (W / 2); const xb = xa + W / 2;
    let x0 = xb, x1 = xa, y0 = H, y1 = 0;
    for (let y = 0; y < H; y += 2) for (let x = xa + 4; x < xb - 4; x += 2) if (gray[y * W + x] < 232) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 <= x0 || y1 <= y0) throw new Error(`The icon sheet has no ${half ? 'right' : 'left'} icon.`);
    const size = Math.min(H, W / 2, Math.round(Math.max(x1 - x0, y1 - y0) * 1.14));
    const cx = Math.min(xb - size / 2, Math.max(xa + size / 2, (x0 + x1) / 2)); const cy = Math.min(H - size / 2, Math.max(size / 2, (y0 + y1) / 2));
    const file = path.join(options.outDir, `${options.prefix}-${half + 1}.jpg`);
    await exec(options.ffmpegBin, ['-v', 'error', '-y', '-i', options.sheet, '-vf', `scale=${W}:-2,crop=${Math.round(size)}:${Math.round(size)}:${Math.round(cx - size / 2)}:${Math.round(cy - size / 2)},scale=400:400:flags=lanczos`, '-q:v', '2', file], { timeout: 60_000 });
    files.push(file);
  }
  return files;
}

/** Codex draws the sheet (draw: writes a PNG at the path), then it is cut into the 2 icon files with their labels. */
export async function makeThumbIcons(options: { icons: ThumbIcon[]; draw: (prompt: string, outPng: string) => Promise<unknown>; ffmpegBin: string; outDir: string }): Promise<ThumbIconFile[]> {
  const prefix = `icons-${Date.now().toString(36)}`;
  const sheet = path.join(options.outDir, `${prefix}-sheet.png`);
  await fs.mkdir(options.outDir, { recursive: true });
  await options.draw(thumbIconSheetPrompt(options.icons), sheet);
  const files = await cutIconSheet({ ffmpegBin: options.ffmpegBin, sheet, outDir: options.outDir, prefix });
  return files.map((file, i) => ({ file, label: options.icons[i].label }));
}

/** The Python with rembg for the cutout (own venv), or undefined when it is not set up on this computer. */
export async function cutoutPython() {
  const bin = process.env.THUMB_CUTOUT_PYTHON || path.join(os.homedir(), '.video-cleaner', 'rembg-venv', 'bin', 'python');
  return (await fs.stat(bin).catch(() => null)) ? bin : undefined;
}

/**
 * A pose ready for the layout, made once and kept beside the photo: bg-<id>.jpg (9:16, 1080x1920), cut-<id>.png (Jithu
 * cut out) and head-<id>.json (where his hair starts). Without rembg it fails rather than guess where his head is.
 */
const preparing = new Map<string, Promise<{ scene: string; person?: string; headTop: number }>>();
/** again: its photo was changed, so what was prepared before is not used. */
export function preparePose(id: string, ffmpegBin: string, dir = jithuPoseDir(), again = false) {
  const key = `${dir}/${id}`; if (again) preparing.delete(key);
  if (!preparing.has(key)) {
    preparing.set(key, (async () => {
      const scene = path.join(dir, `bg-${id}.jpg`); const person = path.join(dir, `cut-${id}.png`); const head = path.join(dir, `head-${id}.json`);
      const exists = async (file: string) => Boolean(await fs.stat(file).catch(() => null));
      if (!await exists(scene)) await exec(ffmpegBin, ['-v', 'error', '-y', '-i', path.join(dir, `pose-${id}.png`), '-vf', "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=1080:1920:flags=lanczos", '-q:v', '2', scene], { timeout: 60_000 });
      if (!await exists(person) || !await exists(head)) {
        // Without the cutout the headline would be placed for a guessed head height and could land on his face
        // (owner, 2026-12-09: a walking pose made before rembg was installed), so stop and say what is missing.
        const python = await cutoutPython();
        if (!python) throw new Error('The thumbnail cut-out tool (rembg) is not set up on this computer: python3 -m venv ~/.video-cleaner/rembg-venv && ~/.video-cleaner/rembg-venv/bin/pip install "rembg[cpu]"');
        const { stdout } = await exec(python, ['-I', path.join(REPO_DIR, 'server', 'thumb_cutout.py'), scene, person], { timeout: 300_000, maxBuffer: 4 << 20 });
        await fs.writeFile(head, stdout.trim().split('\n').pop() || '{}');
      }
      const headTop = Number((JSON.parse(await fs.readFile(head, 'utf8')) as { headTop?: number }).headTop);
      if (!(headTop > 150 && headTop < 1500)) throw new Error(`The cut-out of pose "${id}" found no head (${headTop}). Pick another pose.`);
      return { scene, person, headTop };
    })().catch((error) => { preparing.delete(key); throw error; }));
  }
  return preparing.get(key)!;
}

/** Set the headline on the pose and save a 1080x1920 JPEG at `output` (a few seconds; no AI). */
export async function composeStickThumbnail(options: { chromeBin: string; ffmpegBin: string; text: StickThumbText; output: string; workDir: string; poseDir?: string; fontsDir?: string; persona?: ThumbPersona }) {
  const persona = options.persona ?? JITHU;
  const pose = await preparePose(options.text.pose, options.ffmpegBin, options.poseDir ?? personaPoseDir(persona));
  const work = await fs.mkdtemp(path.join(options.workDir, 'thumb-'));
  try {
    const page = path.join(work, 'thumbnail.html'); const png = path.join(work, 'thumbnail.png');
    const icons = options.text.icons?.length === 2 && pose.person && (await Promise.all(options.text.icons.map((icon) => fs.stat(icon.file).catch(() => null)))).every(Boolean) ? options.text.icons : undefined;
    const iconTops = icons ? iconSpots(await personAlpha(options.ffmpegBin, pose.person!), pose.headTop) : undefined;
    await fs.writeFile(page, thumbnailHtml({ ...pose, text: { ...options.text, icons }, fontsDir: options.fontsDir ?? FONTS_DIR, hi: persona.hi, iconTops }));
    // DevTools screenshot, not `--screenshot` (hangs since Chrome 158).
    await screenshotHtml(options.chromeBin, page, png, { width: 1080, height: 1920, settleMs: 500, timeoutMs: 120_000 });
    await exec(options.ffmpegBin, ['-v', 'error', '-y', '-i', png, '-q:v', '2', options.output], { timeout: 60_000 });
  } finally { await fs.rm(work, { recursive: true, force: true }); }
}

/** The reel's words as a script: "JITHU: …" / "VACKACHAN: …" rows for the duo, plain words for a solo reel. */
export function stickScriptText(draft: { style?: string; scenes: Array<{ at: number; speaker?: string }>; words: Array<{ start: number; text: string }> }) {
  if (draft.style !== 'vackachan-jithu') return draft.words.map((word) => word.text).join(' ');
  return draft.scenes.map((scene, i) => {
    const end = draft.scenes[i + 1]?.at ?? Infinity;
    return `${scene.speaker === 'vackachan' ? 'VACKACHAN' : 'JITHU'}: ${draft.words.filter((w) => w.start >= scene.at - 0.001 && w.start < end - 0.001).map((w) => w.text).join(' ')}`;
  }).join('\n');
}
