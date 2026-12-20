import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  approvalIdOf,
  focusedEntryOf,
  SIGN_IN_APPROVAL_PUSH_TYPE,
} from '../src/components/security/sign-in-approval/sign-in-approval-flow.js';

const ok = (result) => ({ success: true, status: 200, result });
const request = { id: 'sap-1', choices: [12, 47, 85], expires_at: Date.now() + 60000 };

test('a tapped notification names the request it is about, and only a sign-in approval does', () => {
  assert.equal(approvalIdOf({ type: SIGN_IN_APPROVAL_PUSH_TYPE, approval_id: 'sap-1' }), 'sap-1');
  assert.equal(approvalIdOf({ data: { type: 'sign_in_approval', approval_id: 'sap-2' } }), 'sap-2');
  assert.equal(approvalIdOf({ type: 'disclosure_request', approval_id: 'sap-1' }), null);
  assert.equal(approvalIdOf({ type: SIGN_IN_APPROVAL_PUSH_TYPE }), null);
  assert.equal(approvalIdOf(null), null);
});

test('a request read by its id opens to choose while pending, and closed once decided or gone', () => {
  assert.deepEqual(focusedEntryOf(ok({ ...request, status: { name: 'pending' } }), 'sap-1'), {
    ...request,
    status: { name: 'pending' },
  });
  assert.equal(focusedEntryOf(ok(request), 'sap-1').closed, undefined);
  assert.equal(focusedEntryOf(ok({ ...request, status: { name: 'approved' } }), 'sap-1').closed, 'approved');
  assert.equal(focusedEntryOf(ok({ ...request, status: { name: 'expired' } }), 'sap-1').closed, 'expired');
  assert.equal(focusedEntryOf(ok({ items: [{ ...request, status: 'denied' }] }), 'sap-1').closed, 'denied');
  assert.deepEqual(focusedEntryOf({ success: false, status: 404 }, 'sap-9'), { id: 'sap-9', closed: 'answered' });
});

test('a read that failed for another reason opens nothing', () => {
  assert.equal(focusedEntryOf({ success: false, status: 0, message: 'The service could not be reached' }, 'sap-1'), null);
  assert.equal(focusedEntryOf(null, 'sap-1'), null);
  assert.equal(focusedEntryOf(ok(null), 'sap-1'), null);
});
