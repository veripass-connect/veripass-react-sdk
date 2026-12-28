import React, { useEffect, useMemo, useRef } from 'react';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import { DEFAULT_LOGIN_PATH } from '@hooks/auth-paths';
import { useAuth } from '@hooks/useAuth.hook';

import { accessCopyOf } from '../shared/access.copy';
import { accessThemeOf } from '../shared/access-theme';
import {
  AccessHeading,
  AccessMark,
  AccessPrimaryButton,
  AccessStack,
  leaveTo,
} from '../shared/elements/VeripassAccessElements.component';
import { VeripassAccessShell, hostLogoOf } from '../shared/shell/VeripassAccessShell.component';

/**
 * Closes the session of the person and says so. Mounting it is what signs out.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `logo`, `heroImage`, `theme`, `copy`, `signInUrl`.
 * @param {string} [props.locale='en']
 * @param {{ name?: string, logoSrc?: string, logoOnDarkSrc?: string }} [props.organization]
 * @param {string} [props.signInUrl] Where "sign in again" leads. `/auth/login` by default.
 * @param {function(string, Event): void} [props.onNavigate] Called with `sign-in` instead of following the link.
 */
export const VeripassAccessSignedOut = ({
  ui = null,
  locale = 'en',
  organization = null,
  signInUrl = '',
  heroImage = null,
  onNavigate = null,
}) => {
  const authProvider = useAuth();
  const copy = useMemo(() => accessCopyOf({ locale, copy: ui?.copy }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const headingRef = useRef(null);

  useEffect(() => {
    authProvider?.logout();
    headingRef.current?.focus();
  }, []);

  return (
    <VeripassAccessShell
      heroImage={heroImage || ui?.heroImage}
      logo={hostLogoOf({ organization, ui })}
      theme={ui?.theme}
      locale={locale}
      copy={ui?.copy}
    >
      <AccessStack gap={20}>
        <AccessMark tone="done" glyph={CheckOutlinedIcon} />
        <AccessHeading title={copy.signedOut.title} lead={copy.signedOut.lead} colors={colors} headingRef={headingRef} />
        <AccessPrimaryButton
          colors={colors}
          component="a"
          href={ui?.signInUrl || signInUrl || DEFAULT_LOGIN_PATH}
          onClick={leaveTo({ target: 'sign-in', onNavigate })}
        >
          {copy.signedOut.submit}
        </AccessPrimaryButton>
      </AccessStack>
    </VeripassAccessShell>
  );
};
