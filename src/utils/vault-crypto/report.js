/**
 * The report of passwords to change, computed on the device over the opened items. No password and
 * no hash of one leaves the device, and no breach service is asked.
 */
import { isWeakPassword } from './strength.js';
import { ITEM_KINDS } from './vault-items.js';

/**
 * @param {Array<{ id: string, content: Object }>} entries The opened items of the vault.
 * @returns {{ reused: Array<{ ids: string[], count: number }>, weak: string[], flagged: Set<string>, okCount: number,
 *   reasonOf: function(string): ('reused'|'weak'|null), reusedCountOf: function(string): number }}
 */
export function passwordReportOf(entries = []) {
  const passwords = entries.filter(
    ({ content }) => content?.kind === ITEM_KINDS.password && content.password && !content.report_dismissed,
  );
  const byPassword = new Map();

  passwords.forEach(({ id, content }) => {
    byPassword.set(content.password, [...(byPassword.get(content.password) || []), id]);
  });

  const reused = [...byPassword.values()].filter((ids) => ids.length > 1).map((ids) => ({ ids, count: ids.length }));
  const reusedIds = new Set(reused.flatMap((group) => group.ids));
  const weak = passwords.filter(({ id, content }) => !reusedIds.has(id) && isWeakPassword(content.password)).map(({ id }) => id);
  const flagged = new Set([...reusedIds, ...weak]);
  const countById = new Map(reused.flatMap((group) => group.ids.map((id) => [id, group.count])));

  return {
    reused,
    weak,
    flagged,
    okCount: passwords.length - flagged.size,
    reasonOf: (id) => (reusedIds.has(id) ? 'reused' : weak.includes(id) ? 'weak' : null),
    reusedCountOf: (id) => countById.get(id) || 0,
  };
}
