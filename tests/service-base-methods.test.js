import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { register } from 'node:module';
import { join } from 'node:path';

register('./support/source-resolver.js', import.meta.url);

const { default: axios } = await import('axios');
const { default: BaseApi } = await import('../src/services/base/api.service.js');
const { default: SignInApprovalService } = await import('../src/services/security/sign-in-approval/sign-in-approval.service.js');

const BASE_URL = 'https://veripass.example';

/** An axios-like client that records what reached it, standing in for `axios.create`. */
const fakeClientOf = (calls) => {
  const answer = (method) => async (url, payload) => {
    calls.push({ method, url, payload });
    return { data: { success: true, status: 200, result: { id: 'sap-1', number: '47' } }, headers: {} };
  };

  return {
    defaults: { headers: { Accept: 'application/json', 'api-key': 'key-1' } },
    interceptors: { request: { use: () => {} }, response: { use: () => {} } },
    get: answer('get'),
    post: answer('post'),
    patch: answer('patch'),
    put: answer('put'),
    delete: answer('delete'),
  };
};

const withFakeAxios = async (run) => {
  const calls = [];
  const original = axios.create;

  axios.create = () => fakeClientOf(calls);

  try {
    await run(calls);
  } finally {
    axios.create = original;
  }

  return calls;
};

const serviceOf = () => new SignInApprovalService({ apiKey: 'key-1', settings: { baseUrl: BASE_URL } });

test('asking for an approval reaches the client through BaseApi', async () => {
  const calls = await withFakeAxios(async () => {
    const answer = await serviceOf().requestApproval({ ticket: 'vat-1' });

    assert.equal(answer.success, true);
    assert.equal(answer.result.id, 'sap-1');
  });

  assert.deepEqual(calls, [
    { method: 'post', url: `${BASE_URL}/security/signin/second-factor/approval`, payload: { ticket: 'vat-1' } },
  ]);
});

test('reading and deciding a request reach the client through BaseApi', async () => {
  const calls = await withFakeAxios(async () => {
    await serviceOf().get({ queryselector: 'id', search: 'sap-1' });
    await serviceOf().decide({ id: 'sap-1', decision: 'approve', number: 47 });
  });

  assert.deepEqual(
    calls.map(({ method, url }) => `${method} ${url}`),
    [
      `get ${BASE_URL}/security/sign-in-approval/id?queryselector=id&search=sap-1`,
      `post ${BASE_URL}/security/sign-in-approval/decision`,
    ],
  );
  assert.deepEqual(calls[1].payload, { id: 'sap-1', decision: 'approve', number: 47 });
});

test('the headers of a stream come from the client BaseApi builds', async () => {
  await withFakeAxios(async () => {
    const { streamHeadersOf } = await import('../src/services/base/event-stream.js');
    const headers = await streamHeadersOf({ service: serviceOf(), settings: {}, url: `${BASE_URL}/stream` });

    assert.equal(headers['api-key'], 'key-1');
    assert.equal(headers.Accept, 'text/event-stream');
  });
});

/** Every `.js` file under a folder. */
const filesOf = (folder) =>
  readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);

    return statSync(path).isDirectory() ? filesOf(path) : path.endsWith('.js') ? [path] : [];
  });

test('no service redefines a method BaseApi calls on itself', () => {
  const baseSource = readFileSync(new URL('../src/services/base/api.service.js', import.meta.url), 'utf8');
  const internal = [...new Set([...baseSource.matchAll(/this\.([a-zA-Z]+)\(/g)].map((match) => match[1]))].filter(
    (name) => typeof BaseApi.prototype[name] === 'function',
  );
  const servicesFolder = new URL('../src/services', import.meta.url).pathname;
  const redefined = filesOf(servicesFolder)
    .filter((path) => !path.endsWith('api.service.js'))
    .flatMap((path) => {
      const source = readFileSync(path, 'utf8');

      if (!source.includes('extends BaseApi')) {
        return [];
      }

      return internal
        .filter((name) => new RegExp(`^\\s+(async\\s+)?${name}\\s*\\(`, 'm').test(source))
        .map((name) => `${path.slice(servicesFolder.length)}: ${name}`);
    });

  assert.ok(internal.includes('request'));
  assert.deepEqual(redefined, []);
});

test('a session handed to one call travels in that call only', async () => {
  const { default: OauthSignInRequestService } =
    await import('../src/services/oauth/sign-in-request/oauth-sign-in-request.service.js');
  const service = new OauthSignInRequestService({ apiKey: 'pk-story', settings: { baseUrl: BASE_URL } });

  assert.equal(service.request({ bearer: 'fresh-session' }).defaults.headers.Authorization, 'Bearer fresh-session');
  assert.equal(service.request({ session: false }).defaults.headers.Authorization, undefined);
});
