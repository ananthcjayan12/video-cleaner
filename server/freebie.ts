/**
 * The one word people comment to get a reel's free PDF, on every reel of every account (owner, 2026-12-05), so a
 * single Instagram/Meta comment automation can listen for it. Change it here (or FREEBIE_KEYWORD) and every script,
 * caption, PDF and reel sticker follows.
 */
export const FREEBIE_KEYWORD = (process.env.FREEBIE_KEYWORD || 'PDF').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'PDF';

/** Caption rules shared by the post-caption writers: the freebie ask, and the words people search for. */
export const CAPTION_GROWTH_RULES = [
  `- If the reel offers a free PDF/guide/template for a comment, the caption's last line says it with the word ${FREEBIE_KEYWORD} exactly (e.g. "Comment ${FREEBIE_KEYWORD} and I'll DM you the free guide 👇", in the reel's language). Never another word.`,
  '- Search: Instagram search reads the caption, not the comments. Put the 2-3 plain words a viewer would type to find this topic (e.g. "clinic marketing", "Google Business Profile", "WhatsApp Business") naturally in the first two lines, in English letters.',
].join('\n');
