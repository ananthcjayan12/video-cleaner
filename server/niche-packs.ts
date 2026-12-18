import type { Niche } from './ideas.js';

/**
 * A niche pack is everything that makes a reel look and sound right for one kind of practice:
 * caption and cover font and colours, the picture style for B-roll, and wording rules for the caption writer
 * and the claims check. One pack per field; an account picks its field and every reel uses that pack.
 */
export type NicheCategory = 'healthcare' | 'business';

export type NichePack = {
  id: Niche;
  category: NicheCategory;
  label: string;
  /** Font family name as registered in the caption renderer (remotion/captions/src/fonts.ts). */
  font: string;
  /** The same font's web name, for the look preview in the phone app. */
  webFont: string;
  /** Brand colour (cover highlight block, app preview). */
  accent: string;
  /** Text colour on the accent block. */
  onAccent: string;
  /** Light tint of the accent that reads on the dark glass caption card and dark cover strip. */
  highlight: string;
  /** Cover label strip and badge rims, when different from highlight (dental keeps its lime cover). */
  coverHighlight?: string;
  /** Picture style added to every B-roll plan and image prompt. */
  artDirection: string;
  /** What the caption writer should know about this field's audience. */
  writer: string;
  /** Extra hashtags that usually fit (the AI picks from them, it does not paste them all). */
  hashtagHints: string[];
  /** Field-specific promises the claims check flags on the review screen. */
  risky?: RegExp;
};

export const NICHE_PACKS: Record<Niche, NichePack> = {
  dental: {
    id: 'dental', category: 'healthcare', label: 'Dental', font: 'VC Jakarta', webFont: 'Plus Jakarta Sans', accent: '#D7F25B', onAccent: '#0B0D0C', highlight: '#7FE3D6', coverHighlight: '#D7F25B',
    artDirection: 'FIELD: dentistry. Prefer clean educational 3D of teeth, gums, roots and bone in cutaway, macro close-ups of brushing, flossing and dental tools, and calm modern Indian dental clinic moments. Palette: clinical whites, soft mint and teal, warm skin tones; bright, hygienic, reassuring. Teeth must look anatomically correct (right count, shape and roots). Never show blood, extraction gore, or before/after comparisons.',
    writer: 'The speaker is a dentist talking to patients and families in Kerala/India. Keep advice practical (brushing, gums, checkups, treatments explained simply). Calm and reassuring; never fear-mongering.',
    hashtagHints: ['#dentist', '#dentalcare', '#oralhealth', '#teeth', '#smile', '#dentaltips', '#kerala'],
    risky: /\b(painless|pain[- ]free|perfect smile|whiter in (one|1) (day|visit))\b/i,
  },
  physio: {
    id: 'physio', category: 'healthcare', label: 'Physiotherapy', font: 'VC Montserrat', webFont: 'Montserrat', accent: '#3F5BD8', onAccent: '#FFFFFF', highlight: '#A9B8FF',
    artDirection: 'FIELD: physiotherapy. Prefer clear 3D of muscles, joints, spine and posture (anatomically correct, highlighted area glowing softly), real Indian people doing simple exercises, stretches and desk/phone posture at home or work, and a bright modern physio clinic. Palette: fresh whites, cool blue accents, natural daylight; energetic but calm. Show correct, safe exercise form only. No injuries, x-ray gore or extreme flexibility.',
    writer: 'The speaker is a physiotherapist talking to people with back, neck, knee or sports pain and desk workers in India. Give simple, safe movements and when to see a professional; never promise instant relief.',
    hashtagHints: ['#physiotherapy', '#physio', '#backpain', '#posture', '#neckpain', '#exercise', '#rehab'],
    risky: /\b(instant relief|fix(es|ed)? (it|your \w+) forever|never (hurt|have pain) again|no more pain|cure (back|neck|knee) pain)\b/i,
  },
  nutrition: {
    id: 'nutrition', category: 'healthcare', label: 'Nutrition', font: 'VC Poppins', webFont: 'Poppins', accent: '#F4A93B', onAccent: '#1A1205', highlight: '#F4A93B',
    artDirection: 'FIELD: nutrition and diet. Prefer appetising, honest close-ups of everyday Indian/Kerala food (rice, dal, fish curry, idli, fruit, vegetables, nuts), plates showing balanced portions, simple 3D of digestion, blood sugar or nutrients when explaining a mechanism, and real people cooking or eating at home. Palette: warm saffron, fresh greens, natural daylight. No diet-pill or supplement packshots, no body-shaming, no before/after bodies, no measuring-tape-on-waist clichés.',
    writer: 'The speaker is a nutritionist/dietitian talking to Indian families about everyday meals, weight, diabetes and energy. Practical food swaps, portions and habits; respectful of local food. Never shame bodies.',
    hashtagHints: ['#nutrition', '#healthyeating', '#dietitian', '#indianfood', '#keralafood', '#diabetes', '#healthylifestyle'],
    risky: /\b(detox(es|ing)?|fat[- ]burn(ing|er)?|melts? (belly )?fat|lose \d+\s?(kg|kilos?) in|reverses? diabetes|cures? (diabetes|pcos|thyroid)|superfood cures?)\b/i,
  },
  optometry: {
    id: 'optometry', category: 'healthcare', label: 'Optometry', font: 'VC Sora', webFont: 'Sora', accent: '#9A4FD0', onAccent: '#FFFFFF', highlight: '#D2A8F5',
    artDirection: 'FIELD: optometry and eye care. Prefer precise 3D cutaways of the eye (cornea, lens, retina, focus of light), macro shots of lenses, frames and eye-test equipment, real Indian people (children and adults) using screens, reading or outdoors in daylight, and a clean modern optometry practice. Palette: cool whites, soft violet accents, crisp light. Eyes must look natural and correct. No surgery close-ups, no red/injured eyes.',
    writer: 'The speaker is an optometrist talking to parents, students and screen workers in India about eye tests, screen time, glasses, contact lenses and children’s eyes. Practical habits and when to get checked.',
    hashtagHints: ['#optometrist', '#eyecare', '#eyetest', '#screentime', '#kidsvision', '#glasses', '#eyehealth'],
    risky: /\b(throw away (your )?glasses|never need glasses|cures? (myopia|short[- ]sight(edness)?)|reverses? (myopia|eyesight)|perfect (vision|eyesight))\b/i,
  },
  ayurveda: {
    id: 'ayurveda', category: 'healthcare', label: 'Ayurveda eye & ENT', font: 'VC Sora', webFont: 'Sora', accent: '#F5C518', onAccent: '#0B0D0C', highlight: '#8FE0D6', coverHighlight: '#F5C518',
    artDirection: 'FIELD: Ayurveda eye, ear-nose-throat and Panchakarma care in Kerala. Prefer calm, clean 3D of the eye, tear film, ear canal and sinuses when explaining a mechanism (anatomically correct), real Kerala Ayurveda clinic moments (a patient resting during Netra Tarpanam with a dough ring around the eyes, Nasyam drops, warm herbal oils in brass and copper vessels, fresh herbs, a calm treatment room with wooden furniture), and real Indian families with phones, books and children outdoors in daylight. Palette: deep teal, warm turmeric yellow, natural wood and daylight; traditional but modern and hygienic. No surgery close-ups, no red, infected or injured eyes or ears, no religious imagery, no miracle-cure clichés.',
    writer: 'The speaker is an Ayurveda doctor who treats eye, ear-nose-throat problems and does Panchakarma, talking to families in Kerala about eye strain, dry eyes, screen time, children\'s eyes, sinus, allergies, ear and throat trouble, and treatments like Netra Tarpanam, Nasyam and Panchakarma explained simply. Warm, rooted in tradition but honest: never say Ayurveda replaces surgery, glasses or emergency care, never promise a cure, and say when to get checked.',
    hashtagHints: ['#ayurveda', '#eyecare', '#netratarpanam', '#nasyam', '#panchakarma', '#entcare', '#kerala'],
    risky: /\b((will|can|fully|completely) cure|cures? (cataract|glaucoma|myopia|sinusitis|allergy|deafness|hearing loss|tinnitus)|permanent(ly)? cure[sd]?|100% (cure|natural|safe|results?)|no side effects?|without surgery|throw away (your )?glasses|remove (your )?(glasses|specs|spectacles)|never need glasses|reverses? (cataract|glaucoma|myopia|eyesight|hearing loss)|miracle)\b/i,
  },
  business: {
    id: 'business', category: 'business', label: 'Business coach', font: 'VC Montserrat', webFont: 'Montserrat', accent: '#FF6B4A', onAccent: '#FFFFFF', highlight: '#FFB199',
    artDirection: 'FIELD: small business marketing and growth. Prefer real Indian small business owners and staff at work (clinic front desks, shops, salons, cafes, offices in Kerala), phones showing simple made-up dashboards, chats, reviews and ad screens (invented app names, no real brand logos or real people), whiteboards and notebooks with simple charts, and clean 3D icons of funnels, calls and calendars. Palette: warm whites, coral accents, natural daylight; modern, energetic, trustworthy. No piles of cash, no luxury cars, no fake-guru clichés.',
    writer: 'The speaker is a marketing and business coach talking to small business owners in Kerala/India (clinics, shops, salons, studios) about Instagram, ads, leads, reviews, front desk and growth. Practical, step-by-step, honest; no get-rich promises.',
    hashtagHints: ['#smallbusiness', '#marketingtips', '#businessgrowth', '#instagrammarketing', '#metaads', '#entrepreneur', '#kerala'],
    risky: /\b(guaranteed (results|leads|sales|income)|10x (your )?(sales|revenue|income)|overnight (success|growth)|100% (leads|results)|get rich|passive income|double your (sales|income) in)\b/i,
  },
  'business-ai': {
    id: 'business-ai', category: 'business', label: 'Business & AI', font: 'VC Sora', webFont: 'Sora', accent: '#FFFFFF', onAccent: '#0B0B0C', highlight: '#FFFFFF', coverHighlight: '#FFFFFF', // dark + white theme (owner, 2026-12-02)
    artDirection: 'FIELD: Kerala SME business and practical AI automation. Prefer authentic modern Kerala retail shops, offices, warehouses, billing counters, busy shopkeepers and managers using phones or POS systems, macro shots of smartphones, QR stands, receipts, inventory shelves, and crisp dark-slate 3D workflow metaphors (clean glowing white data nodes, phone-to-dashboard pipelines). Palette: deep charcoal/black tech tones paired with warm natural Kerala daylight and clean white accents. No generic stock-photo handshakes, no cheesy glowing sci-fi brains, no unreadable UI text.',
    writer: 'The speaker is a Kerala AI engineer and systems builder talking to local business owners, shopkeepers, and founders in natural Manglish/English. Practical, grounded, zero-hype tone focused on real bottlenecks (missed calls, hiring, dead stock, cashflow, SOPs, reviews, margins) and working AI workflows.',
    hashtagHints: ['#keralabusiness', '#aiforbiz', '#keralaentrepreneurs', '#smallbusinessindia', '#aiagents', '#businessautomation', '#malayalamtech'],
    risky: /\b(guaranteed (profit|revenue|income|sales|roi)|get rich quick|instant (crores|lakhs|millions)|zero risk)\b/i,
  },
  // Owner, 2026-12-18 (Roniya): her face up front, and on the lines about a place, design renders and site layouts like
  // the references she was sent, never shops or offices.
  landscape: {
    // Pooja's fonts (owner, 2026-12-18: "the same fonts … of Pooja"), with a garden-green accent.
    id: 'landscape', category: 'business', label: 'Landscape architecture', font: 'VC Jakarta', webFont: 'Plus Jakarta Sans', accent: '#A8D672', onAccent: '#0F1A0C', highlight: '#CDE8A8',
    artDirection: 'FIELD: landscape architecture for Kerala homes and public spaces, shown like a professional architecture channel. Two kinds of pictures, mixed through the reel: (1) photoreal design renders and real photos: Kerala homes with their front yards, gardens, courtyards (nadumuttam), sit-outs, paths, lawns, water features and terrace gardens, often from a high three-quarter or aerial angle so the whole design reads; (2) clean architectural drawings: top-down site and garden plans on a warm off-white board (soft flat colours, trees as round canopies with shadows, paving joints, simple furniture), sections through the ground showing levels, soil, roots and rain water, and simple axonometrics. A design that changes line by line (a bare plot that gets its paving, then planting, then trees, then people; a problem stripped back and rebuilt) is shown as a build-up: the same picture with one change each time. Real Kerala context: monsoon rain, laterite, red oxide floors, coconut and areca palms, tiled roofs, small town plots. Palette: lush natural greens, warm earth and stone, soft daylight; calm, premium, architectural. No shops, offices, clinics, screens or dashboards; on drawings at most a few short dimension tags such as "5.0 m", no other words.',
    writer: 'The speaker is Roniya, a landscape architect in Kerala, talking in English to home owners, people building or renovating a house and garden lovers about gardens, yards, courtyards, rain water, shade, heat, plants that suit Kerala and outdoor spaces. Warm, clear and practical, like an expert friend; never invents prices, projects or clients.',
    hashtagHints: ['#landscapearchitecture', '#landscapedesign', '#keralahomes', '#gardendesign', '#keralahomedesign', '#sustainabledesign', '#homegarden'],
    risky: /\b(guaranteed|100% (waterproof|leak[- ]?proof)|never (floods?|leaks?) again|zero maintenance)\b/i,
  },
};

export function nichePack(niche: Niche | undefined) { return NICHE_PACKS[niche ?? 'dental'] ?? NICHE_PACKS.dental; }

/** What the caption renderer and cover need (sent as Remotion input props). */
export function packLook(pack: NichePack) {
  return { font: pack.font, accent: pack.accent, onAccent: pack.onAccent, highlight: pack.highlight, coverHighlight: pack.coverHighlight ?? pack.highlight };
}
export type PackLook = ReturnType<typeof packLook>;

/** What the phone app shows as the account's reel look. */
export function packPreview(pack: NichePack) {
  return { label: pack.label, font: pack.webFont, accent: pack.accent, onAccent: pack.onAccent, highlight: pack.highlight, coverHighlight: pack.coverHighlight ?? pack.highlight };
}

/** Field notes for the reel caption writer. */
export function packWriterNotes(pack: NichePack) {
  return `FIELD: ${pack.label}. ${pack.writer} Hashtags that often fit (choose, don't paste all): ${pack.hashtagHints.join(' ')}.`;
}
