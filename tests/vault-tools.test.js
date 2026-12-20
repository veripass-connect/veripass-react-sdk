import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  CHARACTER_LIMITS,
  IMPORT_ERRORS,
  IMPORT_SOURCES,
  ITEM_KINDS,
  RECOVERY_ALPHABET,
  STRENGTH_LEVELS,
  base32ToBytes,
  bytesToBase32,
  characterSetsOf,
  domainOf,
  estimateStrength,
  formatRecoveryKey,
  generatePassword,
  generatePhrase,
  hotpOf,
  initialsOfItem,
  isOnDomain,
  isPhraseAccepted,
  lastGroupOf,
  maskedRecoveryKeyOf,
  newItemContent,
  newRecoveryKey,
  parseCsv,
  passwordReportOf,
  readExport,
  readRecoveryQr,
  readTotpSeed,
  recoveryKitPdfOf,
  recoveryQrTextOf,
  suggestPhrase,
  summarizeImport,
  totpOf,
  writeCsv,
} from '../src/utils/vault-crypto/index.js';
import { VAULT_WORDS } from '../src/utils/vault-crypto/wordlist.js';

const RFC_SEEDS = {
  SHA1: new TextEncoder().encode('12345678901234567890'),
  SHA256: new TextEncoder().encode('12345678901234567890123456789012'),
  SHA512: new TextEncoder().encode('1234567890123456789012345678901234567890123456789012345678901234'),
};

const RFC_6238 = [
  [59, '94287082', '46119246', '90693936'],
  [1111111109, '07081804', '68084774', '25091201'],
  [1111111111, '14050471', '67062674', '99943326'],
  [1234567890, '89005924', '91819424', '93441116'],
  [2000000000, '69279037', '90698825', '38618901'],
  [20000000000, '65353130', '77737706', '47863826'],
];

test('TOTP matches every test vector of RFC 6238 for SHA-1, SHA-256 and SHA-512', async () => {
  for (const [seconds, sha1, sha256, sha512] of RFC_6238) {
    for (const [algorithm, expected] of [
      ['SHA1', sha1],
      ['SHA256', sha256],
      ['SHA512', sha512],
    ]) {
      const { code } = await totpOf({ secret: bytesToBase32(RFC_SEEDS[algorithm]), at: seconds * 1000, digits: 8, algorithm });

      assert.equal(code, expected, `${algorithm} at ${seconds}`);
    }
  }
});

test('HOTP matches RFC 4226 and a code says how long it has left', async () => {
  const secret = RFC_SEEDS.SHA1;
  const expected = ['755224', '287082', '359152', '969429', '338314', '254676', '287922', '162583', '399871', '520489'];

  for (const [counter, code] of expected.entries()) {
    assert.equal(await hotpOf({ secret, counter }), code);
  }

  assert.equal((await totpOf({ secret: bytesToBase32(secret), at: 59000 })).remaining, 1);
  assert.equal((await totpOf({ secret: bytesToBase32(secret), at: 60000 })).remaining, 30);
});

test('a seed is read from a base32 key or from an otpauth address, and refused otherwise', () => {
  assert.equal(bytesToBase32(base32ToBytes('jbsw y3dp ehpk 3pxp')), 'JBSWY3DPEHPK3PXP');
  assert.deepEqual(readTotpSeed('JBSW Y3DP EHPK 3PXP'), {
    secret: 'JBSWY3DPEHPK3PXP',
    digits: 6,
    period: 30,
    algorithm: 'SHA1',
    issuer: '',
    account: '',
  });

  const seed = readTotpSeed(
    'otpauth://totp/GitHub:laura%40acme.co?secret=JBSWY3DPEHPK3PXP&issuer=GitHub&algorithm=SHA256&digits=8&period=60',
  );

  assert.deepEqual(seed, {
    secret: 'JBSWY3DPEHPK3PXP',
    digits: 8,
    period: 60,
    algorithm: 'SHA256',
    issuer: 'GitHub',
    account: 'laura@acme.co',
  });
  assert.equal(readTotpSeed('otpauth://hotp/x?secret=JBSWY3DPEHPK3PXP'), null);
  assert.equal(readTotpSeed('not a seed!'), null);
  assert.equal(readTotpSeed('JBSW'), null);
});

test('the generator honours the length and the chosen sets, and never repeats itself', () => {
  for (const options of [
    {},
    { symbols: false },
    { uppercase: false, digits: false, symbols: false },
    { avoidLookalikes: true },
  ]) {
    const sets = characterSetsOf(options);

    for (const length of [CHARACTER_LIMITS.min, 20, CHARACTER_LIMITS.max]) {
      const password = generatePassword({ length, ...options });

      assert.equal(password.length, length);
      assert.ok([...password].every((character) => sets.join('').includes(character)));
      assert.ok(sets.every((set) => [...password].some((character) => set.includes(character))));
    }
  }

  assert.ok(!/[l1IO0o|]/.test(Array.from({ length: 50 }, () => generatePassword({ avoidLookalikes: true })).join('')));
  assert.equal(generatePassword({ length: 3 }).length, CHARACTER_LIMITS.min);
  assert.equal(new Set(Array.from({ length: 200 }, () => generatePassword())).size, 200);
});

test('phrases are made of words of the list of the locale', () => {
  const phrase = suggestPhrase({ locale: 'es' });

  assert.equal(phrase.split(' ').length, 4);
  assert.ok(phrase.split(' ').every((word) => VAULT_WORDS.es.includes(word)));
  assert.ok(VAULT_WORDS.es.length >= 512 && VAULT_WORDS.en.length >= 512);

  const shaped = generatePhrase({ count: 6, locale: 'en', uppercase: true, digits: true });

  assert.equal(shaped.split('-').length, 6);
  assert.equal((shaped.match(/\d/g) || []).length, 1);
  assert.ok(shaped.split('-').every((word) => /^[A-Z]/.test(word)));
});

test('the strength estimate rates common, personal and short phrases low and four words as strong', () => {
  const personal = ['laura.gomez@acme.co', 'Laura Gómez'];

  assert.equal(estimateStrength('').level, STRENGTH_LEVELS.empty);
  assert.equal(estimateStrength('password1').level, STRENGTH_LEVELS.weak);
  assert.equal(estimateStrength('qwertyuiop').rules.common, false);
  assert.equal(estimateStrength('correct horse battery staple').rules.common, false);
  assert.equal(estimateStrength('Cóndor2019').level <= STRENGTH_LEVELS.fair, true);
  assert.equal(estimateStrength('aaaaaaaaaaaaaaaaaaaa').level, STRENGTH_LEVELS.weak);
  assert.equal(estimateStrength('laura gomez acme clave', { personal }).rules.personal, false);

  const fourWords = estimateStrength('picaflor faro claridad telar', { personal });

  assert.equal(fourWords.words, 4);
  assert.equal(fourWords.length, 28);
  assert.ok(fourWords.level >= STRENGTH_LEVELS.strong);
  assert.ok(isPhraseAccepted(fourWords));
  assert.ok(!isPhraseAccepted(estimateStrength('Tr0ub4dor&3')));
  assert.equal(estimateStrength(generatePassword()).level, STRENGTH_LEVELS.veryStrong);
});

test('the recovery key has 120 bits in six groups and reads back however it is typed', () => {
  const key = newRecoveryKey();

  assert.match(key, /^([2-9A-HJ-NP-Z]{4}-){5}[2-9A-HJ-NP-Z]{4}$/);
  assert.equal(RECOVERY_ALPHABET.length, 32);
  assert.equal(formatRecoveryKey(key.toLowerCase().replace(/-/g, ' ')), key);
  assert.equal(formatRecoveryKey('K7QM-2XRT-9FHD-W4PN-T6ZB-3LC0'), '');
  assert.equal(lastGroupOf('K7QM-2XRT-9FHD-W4PN-T6ZB-3LCE'), '3LCE');
  assert.equal(maskedRecoveryKeyOf('K7QM-2XRT-9FHD-W4PN-T6ZB-3LCE'), 'K7QM-2XRT-9FHD-W4PN-T6ZB-●●●●');
  assert.equal(readRecoveryQr(recoveryQrTextOf(key)), key);
  assert.equal(new Set(Array.from({ length: 100 }, newRecoveryKey)).size, 100);
});

test('the kit is a one-page PDF with the key and its QR code', () => {
  const key = 'K7QM-2XRT-9FHD-W4PN-T6ZB-3LCE';
  const bytes = recoveryKitPdfOf({
    recoveryKey: key,
    texts: {
      title: 'Kit de recuperación',
      created: 'Creado el 19 dic 2026',
      intro: 'Ábrela con esta clave.',
      keyLabel: 'Clave',
      qrLabel: 'QR',
      steps: ['Uno', 'Dos'],
      warning: 'Guárdalo',
      footer: 'Veripass',
    },
  });
  const text = Buffer.from(bytes).toString('latin1');

  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
  assert.ok(text.includes(`(${key}) Tj`));
  assert.ok(text.includes('/Count 1'));
  assert.ok(text.includes(' re f'));
  assert.ok(text.includes('Kit de recuperaci\xf3n'));
});

test('CSV handles quotes, commas and line breaks inside fields and writes back the same rows', () => {
  const rows = [
    ['name', 'notes'],
    ['Wifi, oficina', 'línea 1\nlínea "2"'],
    ['Router', ''],
  ];

  assert.deepEqual(
    parseCsv(writeCsv(rows)),
    rows.filter((row) => row.some(Boolean)),
  );
  assert.deepEqual(parseCsv('﻿a,b\r\n1,2\r\n'), [
    ['a', 'b'],
    ['1', '2'],
  ]);
});

const BITWARDEN_JSON = JSON.stringify({
  encrypted: false,
  items: [
    {
      type: 1,
      name: 'GitHub',
      notes: null,
      login: { username: 'laura', password: 'gh-pass', uris: [{ uri: 'https://github.com' }], totp: 'JBSWY3DPEHPK3PXP' },
    },
    { type: 2, name: 'Wifi de la oficina', notes: 'Red Acme-5G', secureNote: { type: 0 } },
    { type: 3, name: 'Tarjeta', card: {} },
  ],
});

const BITWARDEN_CSV = [
  'folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp',
  ',,login,Correo de Acme,,,0,https://mail.acme.co,laura@acme.co,Acme2023!,',
  ',,note,Router de la casa,"Clave: 1234",,0,,,,',
].join('\n');

const KEEPASS_XML = `<?xml version="1.0" encoding="utf-8"?>
<KeePassFile><Meta><RecycleBinUUID>BIN==</RecycleBinUUID></Meta><Root><Group><UUID>ROOT==</UUID>
<Entry><String><Key>Title</Key><Value>Banco Andino &amp; empresas</Value></String><String><Key>UserName</Key><Value>laura</Value></String>
<String><Key>Password</Key><Value ProtectMemory="True">b4nc0</Value></String><String><Key>URL</Key><Value>https://bancoandino.com</Value></String>
<String><Key>Notes</Key><Value/></String><History><Entry><String><Key>Title</Key><Value>Old</Value></String></Entry></History></Entry>
<Group><UUID>BIN==</UUID><Entry><String><Key>Title</Key><Value>Borrado</Value></String><String><Key>Password</Key><Value>x</Value></String></Entry></Group>
</Group></Root></KeePassFile>`;

const KEEPASS_CSV =
  '"Group","Title","Username","Password","URL","Notes","TOTP"\n"Root","Nómina Plus","laura","Acme2023!","https://nominaplus.co","",""\n';

const LASTPASS_CSV = [
  'url,username,password,totp,extra,name,grouping,fav',
  'https://condor.air,laura,condor1,,,Aerolínea Cóndor,Viajes,0',
  'http://sn,,,,"NoteType:Wifi\nSSID:Acme",Wifi de la oficina,,0',
].join('\n');

const GENERIC_CSV =
  'nombre,sitio,usuario,contraseña,notas\nMercado en línea,mercado.co,laura,m3rc4d0-largo-y-seguro,\nSin sitio,,laura,otra-clave-larga-segura,\n';

test('importers read Bitwarden JSON and CSV, KeePass XML and CSV, LastPass and a generic CSV', () => {
  const bitwarden = readExport({ source: IMPORT_SOURCES.bitwarden, content: BITWARDEN_JSON });

  assert.deepEqual(
    bitwarden.map((item) => [item.kind, item.name]),
    [
      [ITEM_KINDS.password, 'GitHub'],
      [ITEM_KINDS.note, 'Wifi de la oficina'],
    ],
  );
  assert.equal(bitwarden[0].totp.secret, 'JBSWY3DPEHPK3PXP');
  assert.equal(bitwarden[1].text, 'Red Acme-5G');

  const bitwardenCsv = readExport({ source: IMPORT_SOURCES.bitwarden, content: BITWARDEN_CSV });

  assert.deepEqual(
    bitwardenCsv.map((item) => item.kind),
    [ITEM_KINDS.password, ITEM_KINDS.note],
  );
  assert.equal(bitwardenCsv[1].text, 'Clave: 1234');

  const keepass = readExport({ source: IMPORT_SOURCES.keepass, content: KEEPASS_XML });

  assert.deepEqual(
    keepass.map((item) => item.name),
    ['Banco Andino & empresas'],
  );
  assert.equal(keepass[0].password, 'b4nc0');
  assert.deepEqual(keepass[0].sites, ['https://bancoandino.com']);

  assert.equal(readExport({ source: IMPORT_SOURCES.keepass, content: KEEPASS_CSV })[0].name, 'Nómina Plus');

  const lastpass = readExport({ source: IMPORT_SOURCES.lastpass, content: LASTPASS_CSV });

  assert.deepEqual(
    lastpass.map((item) => item.kind),
    [ITEM_KINDS.password, ITEM_KINDS.note],
  );
  assert.equal(lastpass[1].text, 'NoteType:Wifi\nSSID:Acme');

  const generic = readExport({ source: IMPORT_SOURCES.csv, content: GENERIC_CSV });

  assert.deepEqual(
    generic.map((item) => item.sites),
    [['mercado.co'], []],
  );
});

test('an import refuses files without the columns of its source, encrypted exports and empty files', () => {
  assert.throws(
    () => readExport({ source: IMPORT_SOURCES.lastpass, content: GENERIC_CSV }),
    (error) => error.code === IMPORT_ERRORS.missingColumns && error.columns.join(',') === 'url,username,password,name',
  );
  assert.throws(
    () => readExport({ source: IMPORT_SOURCES.bitwarden, content: '{"encrypted":true,"data":"x"}' }),
    (error) => error.code === IMPORT_ERRORS.encrypted,
  );
  assert.throws(
    () => readExport({ source: IMPORT_SOURCES.keepass, content: '<html></html>' }),
    (error) => error.code === IMPORT_ERRORS.unreadable,
  );
  assert.throws(
    () => readExport({ source: IMPORT_SOURCES.csv, content: '  ' }),
    (error) => error.code === IMPORT_ERRORS.empty,
  );
});

test('the import summary counts kinds, skips what the vault already has and items without a site', () => {
  const items = readExport({ source: IMPORT_SOURCES.csv, content: GENERIC_CSV });
  const summary = summarizeImport({ items: [...items, ...items], existing: [items[0]] });

  assert.equal(summary.total, 4);
  assert.equal(summary.items.length, 1);
  assert.equal(summary.duplicates, 3);
  assert.equal(summary.passwords, 1);
  assert.equal(summary.withoutSite, 1);
});

test('the report finds reused and weak passwords on the device and counts the rest as fine', () => {
  const entry = (id, password, extra = {}) => ({
    id,
    content: newItemContent(ITEM_KINDS.password, { name: id, password, ...extra }),
  });
  const report = passwordReportOf([
    entry('acme-mail', 'Acme2023!'),
    entry('nomina', 'Acme2023!'),
    entry('condor', 'condor1'),
    entry('github', generatePassword()),
    entry('dismissed', '1234', { report_dismissed: true }),
    { id: 'note', content: newItemContent(ITEM_KINDS.note, { text: '1234' }) },
  ]);

  assert.deepEqual(report.reused, [{ ids: ['acme-mail', 'nomina'], count: 2 }]);
  assert.deepEqual(report.weak, ['condor']);
  assert.equal(report.okCount, 1);
  assert.equal(report.reasonOf('nomina'), 'reused');
  assert.equal(report.reasonOf('condor'), 'weak');
  assert.equal(report.reasonOf('github'), null);
  assert.equal(report.reusedCountOf('acme-mail'), 2);
});

test('sites are kept as domains and fill only on them and their subdomains', () => {
  assert.equal(domainOf('https://www.bancoandino.com/empresas'), 'bancoandino.com');
  assert.equal(domainOf('bancoandino.com'), 'bancoandino.com');
  assert.ok(isOnDomain('https://empresas.bancoandino.com/login', 'bancoandino.com'));
  assert.ok(!isOnDomain('https://bancoandino.com.evil.co', 'bancoandino.com'));
});

test('the tile of an item takes its letters as the boards draw them', () => {
  const tiles = {
    'Banco del Laboratorio': 'BL',
    'Portal de la DIAN': 'DI',
    'Pasarela Pagos Ya': 'PY',
    'Banco Andino, token': 'BT',
    'Banco Andino, personas': 'BP',
    'Consola de la nube': 'CN',
    'Correo de Acme': 'CA',
    'Aerolínea Cóndor': 'AC',
    'Nómina Plus': 'NP',
    GitHub: 'GH',
    Netflix: 'NE',
    'de la': 'DL',
    '': '?',
  };

  Object.entries(tiles).forEach(([name, tile]) => assert.equal(initialsOfItem(name), tile, name));
});
