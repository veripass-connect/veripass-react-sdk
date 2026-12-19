import React from 'react';
import { Box } from '@mui/material';
import veripassLogo from '@assets/logos/veripass-logo-dark.svg';
import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

import { accessThemeOf } from '../access-theme';

const FONT_FAMILY = 'Karla, system-ui, sans-serif';
const HERO_SHADE = 'linear-gradient(to top, rgba(0,0,0,0.78), rgba(0,0,0,0))';
const LOGO_HEIGHT = 32;

/** The logo as an image: an address, the `{ src, height }` of `ui.logo`, or a node the host drew. */
const logoNodeOf = (logo) => {
  if (React.isValidElement(logo)) {
    return logo;
  }

  const source = typeof logo === 'string' ? logo : logo?.src;

  return <img src={source || veripassLogo} alt="" height={logo?.height || LOGO_HEIGHT} />;
};

/**
 * Frame of every access screen: the cover of the host on one side and the form on the other. On a
 * narrow screen the cover is left out and the logo sits above the form.
 *
 * @component
 * @param {Object} props
 * @param {{ src: string, alt?: string, title?: string, subtitle?: string }} [props.heroImage] Cover of the host.
 * @param {string|{ src: string, height?: number }|React.ReactNode} [props.logo] Logo of the host; the one of Veripass when there is none.
 * @param {Object} [props.theme] `ui.theme` of the host.
 * @param {React.ReactNode} props.children The screen.
 */
export const VeripassAccessShell = ({ heroImage = null, logo = null, theme = null, children }) => {
  const colors = accessThemeOf(theme);
  const hasHero = Boolean(heroImage?.src);
  const logoNode = logoNodeOf(logo);

  return (
    <Box
      component="section"
      className="veripass-d-flex veripass-w-100 veripass-overflow-hidden"
      sx={{
        boxSizing: 'border-box',
        maxWidth: hasHero ? 960 : 520,
        // A host that centres its page shrinks it to its content: the frame keeps the width of a page.
        minWidth: `min(${hasHero ? 960 : 520}px, calc(100vw - 32px))`,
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
          sx={{ display: { xs: 'none', md: 'block' }, flex: 1, minWidth: 0, backgroundColor: '#f0f0f0', borderRadius: '20px' }}
        >
          <img
            src={heroImage.src}
            alt={heroImage.alt || ''}
            className="veripass-w-100 veripass-h-100 veripass-d-block"
            style={{ objectFit: 'cover', position: 'absolute', inset: 0 }}
          />
          <Box className="veripass-position-absolute" sx={{ top: 24, left: 24 }}>
            {logoNode}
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
        <Box sx={{ display: { xs: 'block', md: hasHero ? 'none' : 'block' }, padding: '28px 24px 0' }}>{logoNode}</Box>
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
          Powered by <img src={veripassLogo} alt="Veripass" height="15" />
        </Box>
      </Box>
    </Box>
  );
};
