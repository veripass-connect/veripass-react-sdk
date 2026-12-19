import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  METADATA_BAGS,
  METADATA_ERRORS,
  bagOfRows,
  emptyRow,
  entriesOfBag,
  isExpressible,
  parseValue,
  patchOfRows,
  rowsOfBag,
  textOfValue,
  validateRows,
} from '../src/components/user/user-management/manager/user-metadata-values.js';

const typed = (row, changes) => ({ ...row, ...changes });

test('a typed value is stored with the type it was written as', () => {
  assert.equal(parseValue('empresa'), 'empresa');
  assert.equal(parseValue('2500'), 2500);
  assert.equal(parseValue('-3.5'), -3.5);
  assert.equal(parseValue(' 42 '), 42);
  assert.equal(parseValue('true'), true);
  assert.equal(parseValue('Verdadero'), true);
  assert.equal(parseValue('false'), false);
  assert.equal(parseValue('FALSO'), false);
  assert.deepEqual(parseValue('[a, 2, true, "b c"]'), ['a', 2, true, 'b c']);
  assert.deepEqual(parseValue('[]'), []);
  assert.deepEqual(parseValue('[ ]'), []);
});

test('what only looks like a number or a list stays a text', () => {
  assert.equal(parseValue('00417'), '00417');
  assert.equal(parseValue('1e3'), '1e3');
  assert.equal(parseValue('+57 300'), '+57 300');
  assert.equal(parseValue('1,5'), '1,5');
  assert.equal(parseValue('[abierto'), '[abierto');
  assert.equal(parseValue(' con espacios '), ' con espacios ');
  assert.equal(parseValue(''), '');
  assert.equal(parseValue(null), '');
  assert.equal(parseValue('America/Bogota'), 'America/Bogota');
});

test('a row shows a text, a number, a boolean or a flat list; anything else is read only', () => {
  assert.equal(isExpressible('a'), true);
  assert.equal(isExpressible(0), true);
  assert.equal(isExpressible(false), true);
  assert.equal(isExpressible(['a', 1, true]), true);
  assert.equal(isExpressible({ a: 1 }), false);
  assert.equal(isExpressible([['a']]), false);
  assert.equal(isExpressible([{ a: 1 }]), false);
  assert.equal(textOfValue(['a', 1, true]), '[a, 1, true]');
  assert.equal(textOfValue(false), 'false');
  assert.equal(textOfValue({ nomina: true }), '{"nomina":true}');
});

test('every expressible value goes to its text and comes back the same', () => {
  ['empresa', 'America/Bogota', 2500, -3.5, 0, true, false, ['a', 'b'], [1, 2, 3], [true, 'x', 4], []].forEach((value) => {
    assert.deepEqual(parseValue(textOfValue(value)), value);
  });
});

test('a datum removed in the service is not shown', () => {
  assert.deepEqual(entriesOfBag({ plan: 'empresa', viejo: null, vacio: undefined, cero: 0, no: false }), [
    ['plan', 'empresa'],
    ['cero', 0],
    ['no', false],
  ]);
  assert.deepEqual(entriesOfBag(null), []);
  assert.deepEqual(entriesOfBag(['a']), []);
});

test('a bag nobody touched is saved exactly as it was', () => {
  const bag = {
    plan: 'empresa',
    codigo_nomina: '00417',
    limite: '2500',
    activo: 'true',
    permisos: { nomina: true },
    zonas: [['a'], ['b']],
  };
  const rows = rowsOfBag(bag);

  assert.deepEqual(bagOfRows(rows), bag);
  assert.deepEqual(patchOfRows(rows, bag), bag);
  assert.deepEqual(
    rows.filter((row) => row.isLocked).map((row) => row.name),
    ['permisos', 'zonas'],
  );
});

test('a changed row is stored with the type it was written as, the others stay as they were', () => {
  const bag = { limite: '2500', plan: 'empresa', permisos: { nomina: true } };
  const rows = rowsOfBag(bag);
  const changed = [
    typed(rows[0], { text: '3000' }),
    rows[1],
    rows[2],
    typed(emptyRow('row-new'), { name: ' activo ', text: 'verdadero' }),
  ];

  assert.deepEqual(bagOfRows(changed), { limite: 3000, plan: 'empresa', permisos: { nomina: true }, activo: true });
});

test('a removed or renamed datum is sent as null, because the service never drops a key', () => {
  const bag = { plan: 'empresa', zona_horaria: 'America/Bogota', viejo: null };
  const rows = rowsOfBag(bag);

  assert.deepEqual(patchOfRows([rows[0]], bag), { plan: 'empresa', zona_horaria: null });
  assert.deepEqual(patchOfRows([rows[0], typed(rows[1], { name: 'zona' })], bag), {
    plan: 'empresa',
    zona: 'America/Bogota',
    zona_horaria: null,
  });
  assert.deepEqual(patchOfRows([], bag), { plan: null, zona_horaria: null });
});

test('a row left empty is ignored; one without a name or with a repeated one is an error', () => {
  const rows = [
    typed(emptyRow('a'), { name: 'plan', text: 'empresa' }),
    emptyRow('b'),
    typed(emptyRow('c'), { text: 'sin nombre' }),
    typed(emptyRow('d'), { name: ' plan ', text: 'otro' }),
  ];

  assert.deepEqual(validateRows(rows), {
    a: METADATA_ERRORS.nameRepeated,
    c: METADATA_ERRORS.nameRequired,
    d: METADATA_ERRORS.nameRepeated,
  });
  assert.deepEqual(validateRows([rows[0], rows[1]]), {});
  assert.deepEqual(bagOfRows([rows[0], rows[1]]), { plan: 'empresa' });
});

test('the three bags are the ones the service keeps', () => {
  assert.deepEqual(METADATA_BAGS, { public: 'public_metadata', private: 'private_metadata', unsafe: 'unsafe_metadata' });
});
