import test from 'node:test';
import assert from 'node:assert/strict';
import { askedAccount, backToCustomers, isReelLink } from './customers-link.js';

test('The way back leads to the same review, and never out of Customers', () => {
  assert.deepEqual(backToCustomers('?phone=1&back=video/clinic-a/clinic-a.2027-01-04.1'), { href: 'https://customers.srshti.co.in/#video/clinic-a/clinic-a.2027-01-04.1', label: 'Back to the review in Customers' });
  assert.equal(backToCustomers('?back=client/clinic-a/content/2027-01-04')?.label, 'Back to Customers');
  for (const bad of ['', '?back=', '?back=https://evil.example', '?back=//evil.example', '?back=video/a/%22%3E%3Cscript%3E', '?back=javascript:alert(1)', '?back=login']) assert.equal(backToCustomers(bad), null);
});
test('Reel links and the asked clinic', () => {
  assert.equal(isReelLink('#reel-20261231-abc'), true); assert.equal(isReelLink('#reels'), false); assert.equal(isReelLink(''), false);
  assert.equal(askedAccount('?account=clinic-a&film=mentor-1'), 'clinic-a'); assert.equal(askedAccount('?account=../x'), '');
});
