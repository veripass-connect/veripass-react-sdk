import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { SUPPORTED_LOCALES, languageOf, intlLocaleOf } from '../src/i18n/locale.js';

const SOURCE = fileURLToPath(new URL('../src', import.meta.url));

const copyFilesUnder = (folder) =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      return copyFilesUnder(path);
    }
    return entry.name.endsWith('.copy.js') ? [path] : [];
  });

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const isLocaleTree = (value) => isPlainObject(value) && SUPPORTED_LOCALES.some((locale) => isPlainObject(value[locale]));

const placeholdersOf = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

// Every string's path with its placeholders; arrays keep their positions so a list keeps its length.
const shapeOf = (value, path = '') => {
  if (typeof value === 'string') {
    return [`${path} ${placeholdersOf(value).join(',')}`];
  }
  if (Array.isArray(value)) {
    return [`${path} [${value.length}]`, ...value.flatMap((item, index) => shapeOf(item, `${path}[${index}]`))];
  }
  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .flatMap((key) => shapeOf(value[key], path ? `${path}.${key}` : key));
  }
  return [`${path} ${typeof value}`];
};

const copyFiles = copyFilesUnder(SOURCE);

test('the SDK has text files to check', () => {
  assert.ok(copyFiles.length >= 18);
});

for (const file of copyFiles) {
  test(`${relative(SOURCE, file)} has the same texts in en, es and zh`, async () => {
    const exports = await import(pathToFileURL(file).href);
    const trees = Object.entries(exports).filter(([, value]) => isLocaleTree(value));

    assert.ok(trees.length > 0, 'exports a copy object keyed by locale');

    for (const [name, tree] of trees) {
      const english = shapeOf(tree.en);
      for (const locale of SUPPORTED_LOCALES) {
        assert.ok(isPlainObject(tree[locale]), `${name}.${locale} exists`);
        assert.deepEqual(shapeOf(tree[locale]), english, `${name}.${locale} matches ${name}.en`);
      }
    }
  });
}

test('a locale tag reads its language, and an unknown one reads English', () => {
  assert.equal(languageOf('es-CO'), 'es');
  assert.equal(languageOf('ZH_cn'), 'zh');
  assert.equal(languageOf('zh-Hans'), 'zh');
  assert.equal(languageOf('fr'), 'en');
  assert.equal(languageOf(undefined), 'en');
  assert.equal(intlLocaleOf('zh'), 'zh-CN');
  assert.equal(intlLocaleOf('es-CO'), 'es');
  assert.equal(intlLocaleOf('de'), 'en-US');
});
