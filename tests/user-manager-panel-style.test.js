import assert from 'node:assert/strict';
import { test } from 'node:test';

import { panelStyleOf } from '../src/components/user/user-management/manager/shell/panel-style.js';

test('a panel without a look of its own keeps the look of the family', () => {
  assert.deepEqual(panelStyleOf(), { boxShadow: 'none', borderRadius: '14px' });
  assert.deepEqual(panelStyleOf(null), panelStyleOf({}));
});

test('the elevation is the one of MUI or a CSS shadow', () => {
  assert.equal(panelStyleOf({ elevation: 3 }).boxShadow, 3);
  assert.equal(panelStyleOf({ elevation: 0 }).boxShadow, 'none');
  assert.equal(panelStyleOf({ elevation: '0 1px 4px #0003' }).boxShadow, '0 1px 4px #0003');
});

test('the radius is pixels or a CSS length, and zero is a radius', () => {
  assert.equal(panelStyleOf({ borderRadius: 0 }).borderRadius, '0px');
  assert.equal(panelStyleOf({ borderRadius: '1rem' }).borderRadius, '1rem');
});

test('the colours become the variables of the family, and only the ones given', () => {
  assert.deepEqual(
    panelStyleOf({ backgroundColor: '#fff', borderColor: 'transparent', menuBackgroundColor: 'var(--host-menu)' }),
    {
      boxShadow: 'none',
      borderRadius: '14px',
      '--veripass-ui-bg-surface': '#fff',
      '--veripass-ui-border': 'transparent',
      '--veripass-panel-menu': 'var(--host-menu)',
    },
  );
});

test('what the panel does not know is not written', () => {
  assert.deepEqual(Object.keys(panelStyleOf({ padding: 3 })), ['boxShadow', 'borderRadius']);
});
