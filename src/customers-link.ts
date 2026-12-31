/**
 * Links between Customers and PractiReel (owner, 2026-12-31). Customers opens a reel here with
 * /?phone=1&back=<its own page>#reel-<id>; a bar then leads back to exactly that review. ?account=<id> picks the clinic
 * (with ?film=<script id>, for a reel that waits for the doctor's video).
 */
export const CUSTOMERS_URL = 'https://customers.srshti.co.in';
/** Only a page of Customers itself: letters, digits and a few signs, never an address. */
const PAGE = /^(video|reel|idea|approve|client|calendar|home)(\/[\w.~-]{1,120}){0,3}$/;
export function backToCustomers(search: string): { href: string; label: string } | null {
  const page = new URLSearchParams(search).get('back') ?? '';
  if (!PAGE.test(page)) return null;
  return { href: `${CUSTOMERS_URL}/#${page}`, label: page.startsWith('video/') ? 'Back to the review in Customers' : 'Back to Customers' };
}
export function askedAccount(search: string): string { const id = new URLSearchParams(search).get('account') ?? ''; return /^[a-z0-9-]{1,64}$/.test(id) ? id : ''; }
/** A link to a reel opens that reel on every screen size; the owner's console has no page for one. */
export const isReelLink = (hash: string) => /^#reel-[^/]+/.test(hash);
