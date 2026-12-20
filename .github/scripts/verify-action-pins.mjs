#!/usr/bin/env node
/**
 * Checks that every third-party action in .github/workflows is pinned to the full commit SHA of the
 * tag named in its comment (`uses: owner/repo@<sha> # v1.2.3`).
 *
 *   node .github/scripts/verify-action-pins.mjs           report, exit 1 on any mismatch
 *   node .github/scripts/verify-action-pins.mjs --write   also rewrite each SHA to the one of its tag
 *
 * It asks GitHub with `git ls-remote` (no token, no dependency). Run it before enabling the
 * workflows and after changing a version comment by hand; Dependabot keeps the pins afterwards.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const WORKFLOWS = join(process.cwd(), '.github', 'workflows');
const USES = /^(\s*-?\s*uses:\s*)([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)(\/[A-Za-z0-9_./-]+)?@([0-9a-f]{40}|[^\s#]+)(\s*#\s*(\S+))?\s*$/;
const shouldWrite = process.argv.includes('--write');
const tagCache = new Map();

const resolveTag = (repository, tag) => {
  const key = `${repository}@${tag}`;
  if (tagCache.has(key)) {
    return tagCache.get(key);
  }

  const output = execFileSync('git', ['ls-remote', `https://github.com/${repository}.git`, `refs/tags/${tag}`, `refs/tags/${tag}^{}`], {
    encoding: 'utf8',
  });
  const lines = output.trim().split('\n').filter(Boolean);
  const peeled = lines.find((line) => line.endsWith('^{}'));
  const direct = lines.find((line) => !line.endsWith('^{}'));
  const sha = (peeled || direct || '').split('\t')[0] || null;
  tagCache.set(key, sha);
  return sha;
};

let problems = 0;
let rewritten = 0;

for (const file of readdirSync(WORKFLOWS).filter((name) => /\.ya?ml$/.test(name))) {
  const path = join(WORKFLOWS, file);
  const lines = readFileSync(path, 'utf8').split('\n');
  let changed = false;

  lines.forEach((line, index) => {
    const match = line.match(USES);
    if (!match) {
      return;
    }

    const [, prefix, repository, subpath = '', ref, comment = '', tag] = match;
    const where = `${file}:${index + 1} ${repository}${subpath}`;

    if (!tag) {
      problems += 1;
      console.log(`MISSING VERSION COMMENT  ${where}`);
      return;
    }

    const expected = resolveTag(repository, tag);
    if (!expected) {
      problems += 1;
      console.log(`UNKNOWN TAG ${tag}  ${where}`);
      return;
    }

    if (ref === expected) {
      console.log(`ok  ${where} ${tag}`);
      return;
    }

    if (!shouldWrite) {
      problems += 1;
      console.log(`MISMATCH  ${where} ${tag}: pinned ${ref}, tag is ${expected}`);
      return;
    }

    lines[index] = `${prefix}${repository}${subpath}@${expected}${comment}`;
    changed = true;
    rewritten += 1;
    console.log(`rewritten  ${where} ${tag} -> ${expected}`);
  });

  if (changed) {
    writeFileSync(path, lines.join('\n'));
  }
}

console.log(shouldWrite ? `${rewritten} pin(s) rewritten, ${problems} problem(s)` : `${problems} problem(s)`);
process.exit(problems ? 1 : 0);
