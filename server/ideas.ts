/**
 * "What to say this week": short reel ideas per field (niche), each with a hook and three talking points for the
 * teleprompter. Kept health-safe: no promises, no "painless/best/guaranteed", general statements only.
 * Three ideas rotate in every week; the full list is in the Ideas tab.
 */
export type Niche = 'dental' | 'physio' | 'nutrition' | 'optometry' | 'ayurveda' | 'business' | 'business-ai' | 'landscape';
export const NICHES: Array<{ id: Niche; label: string }> = [
  { id: 'dental', label: 'Dental' }, { id: 'physio', label: 'Physiotherapy' }, { id: 'nutrition', label: 'Nutrition' }, { id: 'optometry', label: 'Optometry' },
  { id: 'ayurveda', label: 'Ayurveda eye & ENT' },
  { id: 'business', label: 'Business coach' },
  { id: 'business-ai', label: 'Business & AI' },
  { id: 'landscape', label: 'Landscape architecture' },
];
/**
 * Fields where the creator is an expert talking to the public, neither a clinic (health rules, the doctor's voice) nor
 * Ananthu's business-AI story method (owner, 2026-12-18: Roniya, a landscape architect, speaking English to home owners).
 */
export const isExpertNiche = (niche: Niche | undefined) => niche === 'landscape';
export const nicheValue = (value: unknown): Niche => NICHES.some((n) => n.id === value) ? value as Niche : 'dental';

export type IdeaKind = 'Myth' | 'Patient question' | 'Quick tip' | 'Habit' | 'AI build' | 'Case study' | 'Playbook' | 'Owner question' | 'Mistake';
export type Idea = { id: string; kind: IdeaKind; title: string; hook: string; points: string[]; seconds: number };

const idea = (id: string, kind: IdeaKind, title: string, hook: string, points: string[], seconds = 45): Idea => ({ id, kind, title, hook, points, seconds });

export const IDEAS: Record<Niche, Idea[]> = {
  dental: [
    idea('d-bleeding-gums', 'Myth', 'Bleeding gums are normal when you brush hard?', 'Bleeding when you brush is not normal.', ['What bleeding gums usually mean', 'Why brushing harder can make it worse', 'When to get your gums checked']),
    idea('d-scaling', 'Patient question', 'Is scaling bad for your teeth?', '"Will cleaning make my teeth loose?" I hear this every week.', ['What scaling actually removes', 'Why teeth can feel different for a few days', 'How often most people need it'], 40),
    idea('d-root-canal', 'Myth', 'Root canal: what really happens', 'A root canal is not what most people imagine.', ['Why a tooth needs a root canal', 'What happens in the chair, step by step', 'How it feels afterwards for most patients']),
    idea('d-kids-first-visit', 'Quick tip', "Your child's first dental visit", 'When should a child first see a dentist? Earlier than you think.', ['The age we usually suggest', 'What happens at the first visit', 'How to keep it calm for your child'], 40),
    idea('d-sensitivity', 'Patient question', 'Why do my teeth hurt with cold drinks?', 'That sharp feeling with ice cream has a reason.', ['What tooth sensitivity is', 'Common everyday causes', 'Simple things that often help, and when to see us']),
    idea('d-brushing-time', 'Habit', 'Are you brushing long enough?', 'Most people brush for less than one minute.', ['How long to brush', 'The spots most people miss', 'Soft brush or hard brush?'], 35),
    idea('d-wisdom-teeth', 'Patient question', 'Do wisdom teeth always need to come out?', 'Not every wisdom tooth needs to be removed.', ['When they can stay', 'Signs one may be causing trouble', 'Why an X-ray helps decide']),
    idea('d-mouthwash', 'Myth', 'Mouthwash can replace brushing?', 'Mouthwash is not a shortcut.', ['What mouthwash can and cannot do', 'Why brushing and flossing still matter', 'When a dentist may suggest one'], 35),
  ],
  physio: [
    idea('p-neck-phone', 'Habit', 'Neck pain from your phone', 'Your neck carries more weight when you look down at your phone.', ['Why looking down strains the neck', 'One simple change in how you hold the phone', 'When neck pain needs a check-up']),
    idea('p-back-crack', 'Patient question', 'Is cracking your back safe?', '"I crack my back every day. Is that okay?"', ['What the cracking sound is', 'When it is usually harmless', 'Signs it is time to see a physio'], 40),
    idea('p-heat-ice', 'Quick tip', 'Heat or ice after a sprain?', 'Heat or ice? Many people pick the wrong one.', ['What to use in the first two days', 'When heat can help', 'When to get the sprain assessed'], 40),
    idea('p-desk-stretch', 'Habit', 'Three desk stretches for office workers', 'Sitting all day? Try this between meetings.', ['A gentle neck stretch', 'A shoulder and upper back stretch', 'Why moving every 30 minutes matters']),
    idea('p-knee-stairs', 'Patient question', 'Knee pain when climbing stairs', 'Knee pain on the stairs is common, and often helped by exercise.', ['Common reasons for knee pain on stairs', 'Why strong thigh muscles matter', 'When to get it checked']),
    idea('p-rest-myth', 'Myth', 'Bed rest is best for back pain?', 'Lying in bed for days is usually not the answer for back pain.', ['What the research generally suggests', 'Gentle movement that often helps', 'Warning signs that need a doctor']),
    idea('p-posture', 'Myth', 'There is one perfect posture?', 'There is no single perfect posture.', ['Why changing position matters more', 'Small habits through the day', 'When posture-related pain needs help'], 40),
    idea('p-walking', 'Quick tip', 'Walking after surgery or injury', 'Walking is often part of recovery, done the right way.', ['Why gentle walking can help', 'How to start slowly', 'Signs to stop and call your physio'], 40),
  ],
  nutrition: [
    idea('n-rice-weight', 'Myth', 'Is rice making you gain weight?', 'You do not have to stop eating rice.', ['Portion size matters more than one food', 'What to add to your rice plate', 'An easy everyday swap']),
    idea('n-kerala-breakfast', 'Quick tip', 'A balanced Kerala breakfast', 'Puttu and kadala can be a balanced breakfast.', ['Why protein at breakfast helps', 'Easy additions: egg, sprouts, curd', 'How to keep the oil in check']),
    idea('n-detox-water', 'Myth', 'Does detox water work?', 'Your liver and kidneys already do the detox.', ['What detox drinks actually do', 'What really supports your body', 'Simple hydration tips'], 40),
    idea('n-veg-protein', 'Patient question', 'Enough protein as a vegetarian?', '"I am vegetarian. Am I getting enough protein?"', ['Good vegetarian protein sources', 'How to add protein to each meal', 'When to ask a dietitian']),
    idea('n-fruit-night', 'Myth', 'Fruit after dinner is bad?', 'Fruit at night is a common worry.', ['What matters more than the time', 'Portion and type of fruit', 'An easy evening snack idea'], 35),
    idea('n-sugar-tea', 'Habit', 'The sugar in your tea adds up', 'Three cups of tea a day can add a lot of sugar.', ['How much sugar a cup usually has', 'How to cut down slowly', 'Swaps that keep the taste']),
    idea('n-label', 'Quick tip', 'How to read a food label in 10 seconds', 'Three things to check on any food label.', ['Serving size', 'Sugar and salt', 'The first three ingredients'], 40),
    idea('n-water', 'Patient question', 'How much water do I need?', '"Eight glasses a day" is only a rough guide.', ['What changes how much you need', 'Signs you may need more', 'Easy ways to drink enough'], 35),
  ],
  optometry: [
    idea('o-screen-kids', 'Habit', "Screen time and kids' eyes", 'Kids are spending more time on screens than ever.', ['How long screens are usually fine', 'The 20-20-20 rule', 'Signs a child should get an eye test']),
    idea('o-yearly-test', 'Patient question', 'Do I need an eye test every year?', '"My eyes feel fine. Why test them?"', ['Why some problems have no early signs', 'How often adults and children usually need a test', 'What happens during an eye test'], 40),
    idea('o-blue-light', 'Myth', 'Are blue-light glasses worth it?', 'Blue-light glasses are everywhere. Do you need them?', ['What the evidence generally says', 'What actually helps tired eyes', 'When to see an optometrist']),
    idea('o-dry-eyes-ac', 'Quick tip', 'Why do eyes get dry in AC rooms?', 'Air conditioning can dry your eyes.', ['Why it happens', 'Simple habits that often help', 'When dryness needs a check-up'], 40),
    idea('o-child-board', 'Patient question', 'Can your child see the board?', 'Some children do not know they cannot see clearly.', ['Signs parents can notice', 'Why school eye checks matter', 'What a child eye test is like']),
    idea('o-reading-dark', 'Myth', 'Reading in dim light ruins your eyes?', 'Reading in dim light is a very common worry.', ['What it actually does', 'Good lighting habits', 'When eye strain needs attention'], 35),
    idea('o-sunglasses', 'Quick tip', 'Sunglasses are not just for style', 'Your eyes need sun protection too.', ['Why UV protection matters', 'What to look for when buying', 'Kids need them too'], 35),
    idea('o-contacts', 'Habit', 'Contact lens habits to stop today', 'Three contact lens habits optometrists see every week.', ['Sleeping in lenses', 'Using water to clean them', 'Wearing them longer than advised']),
  ],
  // Ayurveda eye, ENT and Panchakarma (Dr. Athira's Nethra Sanjeevani, owner 2026-12-12): traditional treatments
  // explained simply, never as a replacement for surgery, glasses or emergency care.
  ayurveda: [
    idea('a-screen-eyes', 'Habit', 'Tired, burning eyes after phone use', 'Your eyes burn every night after the phone. There is a reason.', ['Why screens dry and strain the eyes', 'The 20-20-20 habit and blinking', 'When burning eyes need a check-up']),
    idea('a-netra-tarpanam', 'Patient question', 'What is Netra Tarpanam?', '"Is it true you pour ghee into the eyes?"', ['What happens in a Netra Tarpanam session', 'Who it is usually suggested for', 'Why it is done only after the eyes are examined']),
    idea('a-nasyam', 'Patient question', 'Nasyam: medicine through the nose', 'Nasyam is one of the oldest Ayurveda treatments for the head.', ['What Nasyam is and how it is given', 'Sinus, headache and allergy: where it is used', 'Why you should not try it at home without advice'], 40),
    idea('a-sinus-season', 'Quick tip', 'Blocked nose every rainy season?', 'Every monsoon the same blocked nose and headache comes back.', ['Common reasons it keeps returning', 'Simple daily habits that often help', 'When it needs an ENT check-up']),
    idea('a-kids-eyes', 'Quick tip', "Signs your child's eyes need a check", 'Some children never say they cannot see well.', ['Signs parents can notice at home', 'Screen time and outdoor play', 'Why an early eye check matters'], 40),
    idea('a-ear-cleaning', 'Myth', 'Cleaning ears with buds or oil?', 'Putting things in your ear every day can do more harm than good.', ['Why ears usually clean themselves', 'What buds and hairpins can do', 'When ear pain or blockage needs a doctor'], 35),
    idea('a-panchakarma', 'Myth', 'Panchakarma is just a massage?', 'Panchakarma is not a spa day.', ['What Panchakarma actually is', 'Why it is planned for each person', 'What to expect before you begin']),
    idea('a-cataract-myth', 'Myth', 'Can Ayurveda remove a cataract?', 'A ripe cataract needs surgery. Here is where Ayurveda helps.', ['What a cataract is', 'What surgery does that nothing else can', 'How Ayurveda care can support the eyes around surgery'], 40),
  ],
  // Business coach (user, 2026-11-30): marketing and growth advice for small business owners (clinics, shops,
  // salons, studios), like the owner's own clinic-ads stick series. No income or result promises.
  business: [
    idea('b-reels-stop-growing', 'Owner question', 'Why your reels stopped growing', 'Your reels didn\'t get worse. Your first three seconds did.', ['What people decide in the first 3 seconds', 'One hook pattern that works for any business', 'How to check it in your own Insights'], 45),
    idea('b-call-leads-fast', 'Mistake', 'Call every lead back within 15 minutes', 'Most businesses lose the lead before they even call.', ['Why the first 15 minutes matter', 'A simple who-calls-when rule for the front desk', 'What to say in the first call']),
    idea('b-google-listings', 'Quick tip', 'Places your business must be listed', 'If Google can\'t find you, new customers can\'t either.', ['Google Business Profile basics', 'Two or three local listings that matter', 'Keep name, phone and timings the same everywhere'], 40),
    idea('b-reviews', 'Habit', 'Getting reviews without feeling awkward', 'Happy customers forget to review. You have to ask well.', ['The right moment to ask', 'A one-line message that works', 'How to reply to a bad review calmly']),
    idea('b-ads-setup', 'Owner question', 'Meta ads: start small, the right way', 'Boosting a post is not the same as running an ad.', ['Pick one goal: messages or calls', 'A small daily budget for a test week', 'What to check after 7 days']),
    idea('b-ad-creative', 'Mistake', 'Your ad picture is losing you money', 'People scroll past ads that look like ads.', ['Show a real person and a real place', 'One clear offer, one clear action', 'Test two versions, not ten'], 40),
    idea('b-count-real', 'Quick tip', 'Count appointments, not likes', 'Likes don\'t pay rent. Appointments do.', ['Track where each customer came from', 'A simple weekly number to watch', 'Scale slowly when it works'], 40),
    idea('b-face-of-brand', 'Myth', 'Do you have to show your face?', 'People trust people, not logos.', ['Why your face builds trust faster', 'Easy formats if you are camera-shy', 'Posting consistently beats posting perfectly']),
  ],
  'business-ai': [
    idea('b-ai-receptionist', 'AI build', 'Missed calls are costing your business leads', 'Half your evening inquiries go unanswered while your phone rings off the hook.', ['Why missed calls kill warm leads in Kerala SMEs', 'How a Malayalam AI phone receptionist answers 24/7 with Sarvam AI', 'Live call test — comment CALLER to get the setup guide'], 50),
    idea('b-ai-hiring', 'Case study', 'Hiring the wrong staff costs months of training', 'Resumes look great on paper until day three on the shop floor.', ['Why traditional interviews miss real customer-handling skills', 'Building a Malayalam AI role-play interviewer for retail and clinic staff', 'Live stress-test — comment HIRE for the template'], 50),
    idea('b-dead-stock', 'AI build', 'Cash stuck in slow-moving shelf stock', 'Walk your store aisle and your cashflow is sitting right there on the shelves.', ['How dead stock quietly drains working capital in Kerala shops', 'Camera-to-clearance vision app that spots slow items and drafts offers', 'Live shelf scan — comment STOCK to try the workflow'], 50),
    idea('b-cashflow-gst', 'AI build', 'Chasing B2B credit and messy GST bills', 'Your sales look strong, so why is the bank balance tight every Friday?', ['Where paper bills and late B2B receivables leak cash', 'Bill-camera tracker plus polite Malayalam voice payment reminders', 'Live invoice demo — comment MARGIN for the starter kit'], 55),
    idea('b-founder-sops', 'Playbook', 'Your business stops the day you take leave', 'If staff call you ten times a day for basic answers, you own a job, not a system.', ['Why written SOP PDFs sit unread in WhatsApp groups', 'Turning voice notes into an Ask My Business Malayalam assistant', 'Live staff Q&A test — comment BRAIN for the blueprint'], 50),
    idea('b-reviews-warranty', 'Case study', 'One angry Google review hurts twenty new buyers', 'Most unhappy customers never complain to your manager — they post straight to Google.', ['How a counter QR flow catches issues before they go public', 'Automated warranty tracking and follow-up messages in Malayalam', 'Live recovery flow — comment TRUST for the QR system'], 50),
    idea('b-shop-to-ad', 'AI build', 'Spending on reels and influencers with no ROI', 'Boosting random posts without knowing what converts burns ad spend fast.', ['How to audit competitor ads in your Kerala town in two minutes', 'Turning raw shop-floor clips into structured ad scripts automatically', 'Live breakdown — comment XRAY for the ad workflow'], 50),
    idea('b-multi-branch', 'Playbook', 'Running two branches without living in spreadsheets', 'Closing reports arrive at 11 PM and still miss margin leaks.', ['The 10-second evening voice closing app for branch managers', 'Automated daily price-check alerts against local competitors', 'Live owner dashboard — comment BOSS for the setup'], 55),
  ],
  landscape: [
    idea('l-paved-yard', 'Mistake', 'Why water stands in a fully paved yard', 'You paved the whole front yard for the car. That is why the water stays there every monsoon.', ['Where rain water should go', 'Grass strips and gravel drains', 'When the slope needs a professional']),
    idea('l-shade-tree', 'Quick tip', 'One tree in the right place cools your sit-out', 'One tree on the right side of the house can cool your sit-out. Most people plant it on the wrong side.', ['Where the afternoon sun hits', 'Which side to plant on', 'How far from the house']),
    idea('l-roots-walls', 'Mistake', 'Plants that crack compound walls', 'Some plants people love near the house later crack the compound wall.', ['Why roots go for walls and drains', 'Safer choices near the house', 'How far to keep big trees']),
    idea('l-lawn-summer', 'Myth', 'Your lawn dies every summer', 'Your lawn dies every summer. Grass may be the wrong choice for your yard.', ['Why lawns struggle in the heat', 'Low-water ground covers', 'Where a lawn still works']),
    idea('l-roof-water', 'Habit', 'Roof rain water goes to the road', 'The rain water from your roof goes straight to the road. Your well needs it more.', ['What a recharge pit is', 'Distance from the well and septic tank', 'When to ask before digging'], 40),
    idea('l-small-plot', 'Myth', 'Too small for a garden?', 'A small plot can still have a garden.', ['Side yards and walkways', 'Planting up, not out', 'Pots that suit the light you have'], 40),
  ],
};

/** The same three ideas for the whole week (changes every Monday), different per account. */
export function weeklyIdeas(niche: Niche, seed: string, now = new Date()) {
  const list = IDEAS[niche];
  const monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const week = Math.floor(monday.getTime() / (7 * 86400_000));
  let hash = 0; for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const start = (week * 3 + hash) % list.length;
  return [0, 1, 2].map((offset) => list[(start + offset) % list.length]);
}
