import { test } from 'node:test';
import assert from 'node:assert/strict';

import { USER_MANAGER_COPY, userManagerCopyOf } from '../src/components/user/user-management/manager/user-manager.copy.js';

const keysOf = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, child]) =>
    child && typeof child === 'object' ? keysOf(child, `${prefix}${key}.`) : [`${prefix}${key}`],
  );

test('resolves the requested locale, its two-letter base, and falls back to English', () => {
  assert.equal(userManagerCopyOf('es'), USER_MANAGER_COPY.es);
  assert.equal(userManagerCopyOf('es-CO'), USER_MANAGER_COPY.es);
  assert.equal(userManagerCopyOf('fr'), USER_MANAGER_COPY.en);
  assert.equal(userManagerCopyOf(), USER_MANAGER_COPY.en);
});

test('Spanish covers every English key', () => {
  assert.deepEqual(keysOf(USER_MANAGER_COPY.es).sort(), keysOf(USER_MANAGER_COPY.en).sort());
});
