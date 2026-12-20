import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  approvalIdOf,
  approvalProofOf,
  approveCopyOf,
  focusedEntryOf,
  requestFactsOf,
  SIGN_IN_APPROVAL_PUSH_TYPE,
} from '../src/components/security/sign-in-approval/sign-in-approval-flow.js';
import {
  SIGN_IN_APPROVAL_COPY,
  signInApprovalCopyOf,
} from '../src/components/security/sign-in-approval/sign-in-approval.copy.js';
import { proofMethodsOf } from '../src/components/security/account/shared/security-flow.js';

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

const CHROME_ON_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const spanish = signInApprovalCopyOf({ locale: 'es' });
const authenticator = { id: 'fac-1', kind: { name: 'authenticator' }, status: { name: 'active' } };

test('approving names the way it will ask: a passkey when the phone can use one, else the authenticator app', () => {
  const withPasskey = approvalProofOf(
    proofMethodsOf({ factors: [authenticator], passkeyCount: 1, recoveryCodesRemaining: 8, canUsePasskey: true }),
  );
  const withoutPasskey = approvalProofOf(
    proofMethodsOf({ factors: [authenticator], passkeyCount: 0, recoveryCodesRemaining: 8, canUsePasskey: true }),
  );

  assert.equal(withPasskey.method, 'passkey');
  assert.equal(withoutPasskey.method, 'authenticator');
  assert.deepEqual(approveCopyOf(spanish, withPasskey), {
    label: 'Aprobar con passkey',
    hint: 'Confirma con tu huella, tu rostro o el PIN de este celular.',
  });
  assert.deepEqual(approveCopyOf(spanish, withoutPasskey), {
    label: 'Aprobar con aplicación autenticadora',
    hint: 'Confirma con el código de 6 dígitos de tu aplicación autenticadora.',
  });
});

test('approving never names a recovery code, and says only «Approve» while the way is not known', () => {
  assert.equal(approvalProofOf([{ method: 'recovery_code' }]), null);
  assert.equal(approvalProofOf([{ method: 'recovery_code' }, { method: 'email_code', factorId: 'fac-2' }]).method, 'email_code');
  assert.deepEqual(approveCopyOf(spanish, null), { label: 'Aprobar', hint: 'Te pediremos confirmar que eres tú.' });
  assert.equal(approveCopyOf(signInApprovalCopyOf({ locale: 'en' }), { method: 'password' }).label, 'Approve with password');
});

test('every way approving can ask has its text in both languages', () => {
  for (const locale of ['en', 'es']) {
    for (const method of ['passkey', 'authenticator', 'email_code', 'phone_code', 'password', 'directory']) {
      const named = SIGN_IN_APPROVAL_COPY[locale].approveWith[method];

      assert.ok(named.label && named.hint, `${locale} ${method}`);
      assert.ok(!/·|vos |tenés|podés/.test(named.label + named.hint), `${locale} ${method}`);
    }
  }
});

test('the card names the product and organization of the sign-in, and leaves out what the server did not send', () => {
  const full = requestFactsOf({
    request: {
      requester: { user_agent: CHROME_ON_WINDOWS, country: 'CO' },
      application_name: 'Portal de Veripass',
      organization_name: 'Acme S.A.S.',
    },
    copy: spanish,
    locale: 'es',
  });
  const bare = requestFactsOf({
    request: {
      requester: { user_agent: CHROME_ON_WINDOWS, country: null },
      application_name: null,
      organization_name: 'Acme S.A.S.',
    },
    copy: spanish,
    locale: 'es',
  });
  const nameless = requestFactsOf({ request: { requester: { country: '' } }, copy: spanish, locale: 'es' });

  assert.deepEqual(
    full.map((fact) => [fact.label, fact.value]),
    [
      ['Dónde', 'Chrome en Windows'],
      ['Desde', 'Colombia'],
      ['Entrando a', 'Portal de Veripass, Acme S.A.S.'],
      ['Cuándo', 'Hace unos segundos'],
    ],
  );
  assert.deepEqual(
    bare.map((fact) => fact.key),
    ['where', 'into', 'when'],
  );
  assert.equal(bare.find((fact) => fact.key === 'into').value, 'Acme S.A.S.');
  assert.deepEqual(
    nameless.map((fact) => fact.key),
    ['where', 'when'],
  );
});
