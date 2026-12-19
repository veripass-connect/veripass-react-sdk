import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';

import { useSecurityProof } from '../proof/useSecurityProof.hook';
import { LIST_STATES, readList } from './security-flow';
import { securityCopyOf } from './security.copy';
import { useSecurityServices } from './useSecurityServices.hook';

/**
 * What every hook of the family starts from: the services and the guard that asks the person to
 * prove who they are. A panel hands its own `proof` so the whole panel shares one dialog; a
 * section that stands alone gets one of its own, answered as `proofDialog`.
 */
export function useSecurityBase({ services = null, apiKey = '', environment = undefined, proof = null } = {}) {
  const resolved = useSecurityServices({ services, apiKey, environment });
  const own = useSecurityProof({ services: resolved });

  return { services: resolved, guard: proof?.guard || own.guard, proofDialog: proof ? null : own.dialog };
}

/** The texts and the colours of a screen of the family, from the `ui` and `locale` props of a host. */
export function useSecurityLook({ ui = null, locale = 'en' } = {}) {
  const copy = useMemo(() => securityCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);

  return { copy, colors, locale };
}

/**
 * A list of the signed-in person. `load` answers the envelope of the service; it must keep its
 * identity between renders. Answers `{ state, items, extra, reload }`.
 */
export function useSecurityList(load) {
  const [list, setList] = useState({ state: LIST_STATES.loading, items: [], extra: {} });
  const isAlive = useRef(true);
  const asked = useRef(0);

  const reload = useCallback(async () => {
    const ticket = (asked.current += 1);
    const read = readList(await load());

    if (!isAlive.current || ticket !== asked.current) {
      return;
    }

    setList((current) =>
      read.ok ? { state: LIST_STATES.ready, items: read.items, extra: read.extra } : { ...current, state: LIST_STATES.failed },
    );
  }, [load]);

  useEffect(() => {
    isAlive.current = true;
    reload();

    return () => {
      isAlive.current = false;
    };
  }, [reload]);

  return { ...list, reload };
}

/** A sentence that says what just changed, until the next change replaces it. */
export function useSecurityNotice() {
  const [notice, setNotice] = useState('');

  return { notice, announce: setNotice };
}

/** A row that opens in its place. `defaultOpen` is for a section that stands alone already opened. */
export function useSecurityOpen(defaultOpen = false) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const toggle = useCallback(() => setIsOpen((open) => !open), []);

  return { isOpen, toggle, setIsOpen };
}
