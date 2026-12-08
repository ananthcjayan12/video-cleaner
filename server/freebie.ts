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

/**
 * Every comment ask says the one word (owner, 2026-12-07: "all videos comment PDF only", after a CRM reel asked for
 * "CRM"): `CRM എന്ന് comment`, `"WA" എന്ന് comment`, `CRM-ന് comment`, `comment FOLLOW` → the freebie word. Lower-case
 * English ("comment below") and asks without a word are left alone.
 */
export function pdfCommentAsk(text: string) {
  const k = FREEBIE_KEYWORD;
  return text
    .replace(/["“'‘]?([A-Za-z][A-Za-z0-9]{0,15})["”'’]?(\s+എന്ന്\s+comment)/gi, (_m, _w, rest: string) => `${k}${rest}`)
    .replace(/\b([A-Za-z][A-Za-z0-9]{0,15})-ന്(\s+comment)/gi, (_m, _w, rest: string) => `${k} എന്ന്${rest}`)
    .replace(/\b([Cc]omment|COMMENT)(\s+)["“'‘]?([A-Z][A-Z0-9]{1,15})["”'’]?(?=[\s.,!?👇)]|$)/g, (_m, c: string, sp: string) => `${c}${sp}${k}`);
}
/** A script with every comment ask on the freebie word (lines and duo lines). */
export function pdfCommentScript<T extends { lines: string[]; duo?: Array<{ text: string }> }>(script: T): T {
  return { ...script, lines: script.lines.map(pdfCommentAsk), ...(script.duo ? { duo: script.duo.map((line) => ({ ...line, text: pdfCommentAsk(line.text) })) } : {}) };
}
