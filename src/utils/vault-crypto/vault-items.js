/**
 * What an item holds once it is opened on the device. All of it travels inside the ciphertext: the
 * server never sees the kind, the name, the site or anything else.
 *
 *   { kind, name, username, password, sites: string[], notes, text, totp: { secret, digits, period, algorithm } | null,
 *     report_dismissed, created_at, changed_at, password_changed_at }
 */
export const ITEM_KINDS = Object.freeze({ password: 'password', note: 'note', code: 'code' });

export function newItemContent(kind = ITEM_KINDS.password, values = {}, now = new Date()) {
  const stamp = now.toISOString();

  return {
    kind,
    name: '',
    username: '',
    password: '',
    sites: [],
    notes: '',
    text: '',
    totp: null,
    report_dismissed: false,
    created_at: stamp,
    changed_at: stamp,
    password_changed_at: stamp,
    ...values,
  };
}

/** The domain of an address or of a typed site (`https://www.bancoandino.com/empresas` gives `bancoandino.com`). */
export function domainOf(site) {
  const value = String(site ?? '').trim();

  if (!value) {
    return '';
  }

  try {
    const host = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`).hostname.toLowerCase();

    return host.replace(/^www\./, '');
  } catch (error) {
    return '';
  }
}

/** The domains of a list of sites, without repeats and without what is not an address. */
export const domainsOf = (sites = []) => [...new Set(sites.map(domainOf).filter(Boolean))];

/** Whether an address belongs to a stored domain or to one of its subdomains. */
export const isOnDomain = (address, domain) => {
  const host = domainOf(address);

  return Boolean(host && domain) && (host === domain || host.endsWith(`.${domain}`));
};

/** The kind an item shows under: a password with a seed counts in «Códigos» too. */
export const hasCode = (content) => Boolean(content?.totp?.secret);

/** Two items are the same when they name the same site, user and secret: imports do not duplicate them. */
export const sameItemKeyOf = (content) =>
  [
    content.kind,
    domainOf(content.sites?.[0]),
    String(content.username || '').toLowerCase(),
    content.password || content.text || content.name,
  ]
    .map((part) => String(part ?? ''))
    .join('\u0001');

/** Two letters for the tile of an item: the first letters of its first two words. */
export const initialsOfItem = (name) =>
  String(name || '?')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || '?';

/** Whether an item matches a search, in its name, user, sites or notes. */
export function itemMatches(content, search) {
  const needle = String(search ?? '')
    .trim()
    .toLowerCase();

  if (!needle) {
    return true;
  }

  return [content.name, content.username, ...(content.sites || []), content.notes]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(needle));
}
