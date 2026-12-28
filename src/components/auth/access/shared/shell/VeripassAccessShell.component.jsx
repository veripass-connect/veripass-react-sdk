import React from 'react';
import { Box } from '@mui/material';
import veripassLogo from '@assets/logos/veripass-logo-dark.svg';
import veripassLogoLight from '@assets/logos/veripass-logo-light.svg';
import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

import { accessCopyOf } from '../access.copy';
import { accessThemeOf } from '../access-theme';

const FONT_FAMILY = 'Karla, system-ui, sans-serif';
const HERO_SHADE = 'linear-gradient(to top, rgba(0,0,0,0.78), rgba(0,0,0,0))';
const LOGO_HEIGHT = 32;

/** The logo a host gave through its organization or through `ui.logo`, with the one for a dark ground when there is one. */
export const hostLogoOf = ({ organization = null, ui = null } = {}) => ({
  src: organization?.logoSrc || ui?.logo?.src || '',
  srcOnDark: organization?.logoOnDarkSrc || ui?.logo?.srcOnDark || '',
});

/**
 * The logo as an image: an address, the `{ src, srcOnDark, height }` of `ui.logo`, or a node the host drew. `srcOnDark`
 * replaces it in the host's dark mode; without one the same image is drawn on both grounds. Over the cover, which is the
 * same picture in both modes, the logo does not change either (`isOnCover`).
 */
const logoNodeOf = (logo, { isOnCover = false } = {}) => {
  if (React.isValidElement(logo)) {
    return logo;
  }

  const source = typeof logo === 'string' ? logo : logo?.src;

  if (source && logo?.srcOnDark && !isOnCover) {
    return (
      <>
        <img className="veripass-logo-on-light" src={source} alt="" height={logo.height || LOGO_HEIGHT} />
        <img className="veripass-logo-on-dark" src={logo.srcOnDark} alt="" height={logo.height || LOGO_HEIGHT} />
      </>
    );
  }

  if (source) {
    return <img src={source} alt="" height={logo?.height || LOGO_HEIGHT} />;
  }

  if (isOnCover) {
    return <img src={veripassLogo} alt="" height={logo?.height || LOGO_HEIGHT} />;
  }

  return <VeripassLogo height={logo?.height || LOGO_HEIGHT} alt="" />;
};

// The Veripass logo with dark letters in light and white letters in the host's dark mode (see styles.css).
const VeripassLogo = ({ height, alt }) => (
  <>
    <img className="veripass-logo-on-light" src={veripassLogo} alt={alt} height={height} />
    <img className="veripass-logo-on-dark" src={veripassLogoLight} alt={alt} height={height} />
  </>
);

/**
 * Frame of every access screen: the cover of the host on one side and the form on the other. On a
 * narrow screen the cover is left out and the logo sits above the form.
 *
 * @component
 * @param {Object} props
 * @param {{ src: string, alt?: string, title?: string, subtitle?: string, logo?: string|Object|React.ReactNode }} [props.heroImage] Cover of
 *   the host. `logo` is the one drawn over the cover, which does not change with the theme; `props.logo` when there is none.
 * @param {string|{ src: string, srcOnDark?: string, height?: number }|React.ReactNode} [props.logo] Logo of the host; the one of Veripass when there is none.
 * @param {Object} [props.theme] `ui.theme` of the host.
 * @param {string} [props.locale='en'] Language of the footer (`en`, `es`, `zh`).
 * @param {Object} [props.copy] `ui.copy` of the host: `common.poweredBy` replaces the footer text.
 * @param {React.ReactNode} props.children The screen.
 */
export const VeripassAccessShell = ({ heroImage = null, logo = null, theme = null, locale = 'en', copy = null, children }) => {
  const colors = accessThemeOf(theme);
  const poweredBy = accessCopyOf({ locale, copy }).common.poweredBy;
  const hasHero = Boolean(heroImage?.src);
  const heroLogo = heroImage?.logo || logo;

  return (
    <Box
      component="section"
      className="veripass-d-flex veripass-w-100 veripass-overflow-hidden"
      sx={{
        boxSizing: 'border-box',
        maxWidth: hasHero ? 960 : 520,
        // A host that centres its page shrinks it to its content: the frame keeps the width of a page. Without the cover
        // it only needs the width of the form, so a narrower column of the host does not push it off the window.
        minWidth: {
          xs: 'min(520px, calc(100vw - 32px))',
          md: `min(${hasHero ? 960 : 520}px, calc(100vw - 48px))`,
        },
        minHeight: { xs: '100%', md: 680 },
        margin: '0 auto',
        backgroundColor: colors.surface,
        color: colors.ink,
        '--veripass-font': FONT_FAMILY,
        fontFamily: FONT_FAMILY,
        border: { xs: 0, md: `12px solid ${colors.surface}` },
        borderRadius: { xs: 0, md: '32px' },
        // A button drawn as an anchor keeps the colours of a button.
        '& a:not(.MuiButtonBase-root)': { color: colors.link },
      }}
    >
      {hasHero && (
        <Box
          component="aside"
          className="veripass-position-relative veripass-overflow-hidden"
          sx={{
            display: { xs: 'none', md: 'block' },
            flex: 1,
            minWidth: 0,
            backgroundColor: 'var(--veripass-ui-bg-muted, #f0f0f0)',
            borderRadius: '20px',
          }}
        >
          <img
            src={heroImage.src}
            alt={heroImage.alt || ''}
            className="veripass-w-100 veripass-h-100 veripass-d-block"
            style={{ objectFit: 'cover', position: 'absolute', inset: 0 }}
          />
          <Box className="veripass-position-absolute" sx={{ top: 24, left: 24 }}>
            {logoNodeOf(heroLogo, { isOnCover: true })}
          </Box>
          {(heroImage.title || heroImage.subtitle) && (
            <Box
              component="figcaption"
              className="veripass-position-absolute"
              sx={{ left: 0, right: 0, bottom: 0, padding: '40px 36px', background: HERO_SHADE }}
            >
              {heroImage.subtitle && (
                <Box component="p" sx={{ margin: '0 0 8px', fontSize: 14, lineHeight: '20px', color: 'rgba(255,255,255,0.92)' }}>
                  {heroImage.subtitle}
                </Box>
              )}
              {heroImage.title && (
                <Box component="p" sx={{ margin: 0, fontSize: 30, lineHeight: '36px', fontWeight: 700, color: '#ffffff' }}>
                  {heroImage.title}
                </Box>
              )}
            </Box>
          )}
        </Box>
      )}

      <Box component="main" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: { xs: 'block', md: hasHero ? 'none' : 'block' }, padding: '28px 24px 0' }}>{logoNodeOf(logo)}</Box>
        <Box
          className="veripass-d-flex veripass-justify-content-center"
          sx={{ flex: 1, alignItems: { xs: 'flex-start', md: 'center' }, padding: { xs: '32px 24px 0', md: '16px 40px 0' } }}
        >
          {/* What it holds never sets its width: a name or an email in one line would push the frame off a phone. */}
          <Box
            className="veripass-d-flex veripass-flex-column veripass-w-100"
            sx={{ maxWidth: 380, gap: '20px', contain: 'inline-size' }}
          >
            {children}
          </Box>
        </Box>
        <Box
          component="footer"
          className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
          sx={{ gap: '6px', padding: '8px 0 20px', fontSize: 12, lineHeight: '16px', color: colors.soft }}
        >
          {poweredBy} <VeripassLogo height="15" alt="Veripass" />
        </Box>
      </Box>
    </Box>
  );
};
