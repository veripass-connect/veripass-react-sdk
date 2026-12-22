import React, { useState } from 'react';
import { Box, CircularProgress, Skeleton } from '@mui/material';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import ExpandLessOutlinedIcon from '@mui/icons-material/ExpandLessOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

import { ACCESS_TONES } from '@components/auth/access/shared/access-theme';
import { OrganizationAvatar } from '@components/organization/start/shared/elements/VeripassOrganizationElements.component';
import { LIST_MAX_HEIGHT, avatarColorOf, pendingLabelOf } from './switcher-flow';

const AVATAR_SIZE = 28;
const AVATAR_RADIUS = 7;
const ROW_HEIGHT = 44;
const SKELETON_WIDTHS = [150, 110, 170];

const ellipsis = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
const focusRing = (colors, offset = 2) => ({ outline: `2px solid ${colors.accent}`, outlineOffset: offset });

// The letters sit on solid hues that read on a light and on a dark ground, so they are fixed colours
// (the classic light values of the tones), never the theme's variables.
const AVATAR_HUES = Object.freeze(['#0f5f59', '#854d0e', '#9f1239', '#334155', '#3A2E4F']);
const AVATAR_LINK = '#193796';
const AVATAR_LETTERS = '#ffffff';

const solidOf = (color, fallback) => (String(color || '').startsWith('var(') ? fallback : color);

const avatarHuesOf = (colors) => [colors.accent, solidOf(colors.link, AVATAR_LINK), ...AVATAR_HUES];

/**
 * The logo of an organization, or its letters on a colour that is always the same for it. `tint`
 * is the colour a host fixed for every organization (`ui.theme.avatarBackground`, `avatarForeground`).
 */
export const SwitcherAvatar = ({ organization, colors, tint = null, children = null }) => {
  const [failedSrc, setFailedSrc] = useState('');
  const hasLogo = Boolean(organization.logoSrc) && organization.logoSrc !== failedSrc;
  const background = tint?.background || avatarColorOf(organization.id, avatarHuesOf(colors));
  const foreground = tint?.foreground || (background === colors.accent ? colors.accentForeground : AVATAR_LETTERS);

  return (
    <Box component="span" className="veripass-position-relative veripass-d-flex" sx={{ flex: 'none' }}>
      {hasLogo && (
        <Box
          component="img"
          src={organization.logoSrc}
          alt=""
          aria-hidden="true"
          onError={() => setFailedSrc(organization.logoSrc)}
          sx={{
            width: AVATAR_SIZE,
            height: AVATAR_SIZE,
            borderRadius: `${AVATAR_RADIUS}px`,
            objectFit: 'cover',
            display: 'block',
          }}
        />
      )}
      {!hasLogo && (
        <OrganizationAvatar
          name={organization.name}
          size={AVATAR_SIZE}
          radius={AVATAR_RADIUS}
          colors={{ ...colors, accent: background, accentForeground: foreground }}
        />
      )}
      {children}
    </Box>
  );
};

/** Says, on the trigger, that another organization has something pending. */
export const SwitcherPendingDot = ({ background, colors }) => (
  <Box
    component="span"
    aria-hidden="true"
    sx={{
      position: 'absolute',
      top: -3,
      right: -3,
      width: 10,
      height: 10,
      boxSizing: 'border-box',
      borderRadius: '50%',
      backgroundColor: background,
      border: `2px solid ${colors.surface}`,
    }}
  />
);

/**
 * The button that shows where the person is and opens the list. Condensed, it is the avatar alone
 * and the caller gives it its name with `aria-label`.
 */
// The tooltip around the trigger clones it with a className of its own: it is joined to the trigger's, never in its place.
export const SwitcherTrigger = React.forwardRef(
  ({ name, isOpen = false, isCondensed = false, colors, children, className = '', ...props }, ref) => {
    const Chevron = isOpen ? ExpandLessOutlinedIcon : ExpandMoreOutlinedIcon;

    return (
      <Box
        component="button"
        type="button"
        ref={ref}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        {...props}
        className={`veripass-d-flex veripass-align-items-center ${className}`.trim()}
        sx={{
          boxSizing: 'border-box',
          width: isCondensed ? 44 : '100%',
          height: isCondensed ? 44 : 48,
          padding: isCondensed ? 0 : '0 10px',
          gap: '10px',
          justifyContent: isCondensed ? 'center' : 'flex-start',
          border: 0,
          borderRadius: '10px',
          backgroundColor: colors.surface,
          color: colors.ink,
          font: 'inherit',
          cursor: 'pointer',
          flex: 'none',
          '&:hover': { backgroundColor: colors.tint },
          '&:focus-visible': focusRing(colors),
        }}
      >
        {children}
        {!isCondensed && (
          <Box
            component="span"
            sx={{ flex: 1, minWidth: 0, textAlign: 'left', fontSize: 14, lineHeight: '20px', fontWeight: 600, ...ellipsis }}
          >
            {name}
          </Box>
        )}
        {!isCondensed && <Chevron aria-hidden="true" sx={{ fontSize: 16, color: colors.soft, flex: 'none' }} />}
      </Box>
    );
  },
);
SwitcherTrigger.displayName = 'SwitcherTrigger';

/** The field that narrows the list while the person types. Its label is its placeholder. */
export const SwitcherSearch = React.forwardRef(({ label, value, onChange, colors }, ref) => (
  <Box className="veripass-position-relative" sx={{ flex: 'none' }}>
    <SearchOutlinedIcon aria-hidden="true" sx={{ position: 'absolute', left: 12, top: 11, fontSize: 16, color: colors.soft }} />
    <Box
      component="input"
      ref={ref}
      type="search"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      sx={{
        width: '100%',
        boxSizing: 'border-box',
        height: 38,
        border: `1px solid ${colors.line}`,
        borderRadius: '8px',
        padding: '0 12px 0 36px',
        font: 'inherit',
        fontSize: 14,
        color: colors.ink,
        backgroundColor: colors.surface,
        '&::placeholder': { color: colors.soft, opacity: 1 },
        '&:focus-visible': { ...focusRing(colors, 1), borderColor: colors.accent },
      }}
    />
  </Box>
));
SwitcherSearch.displayName = 'SwitcherSearch';

/** The list of organizations. It never grows past its height: it scrolls inside. */
export const SwitcherList = React.forwardRef(({ label, children }, ref) => (
  <Box
    component="ul"
    ref={ref}
    role="listbox"
    aria-label={label}
    className="veripass-d-flex veripass-flex-column"
    sx={{
      margin: 0,
      padding: 0,
      listStyle: 'none',
      gap: '2px',
      flex: '0 1 auto',
      minHeight: ROW_HEIGHT,
      maxHeight: LIST_MAX_HEIGHT,
      overflowY: 'auto',
    }}
  >
    {children}
  </Box>
));
SwitcherList.displayName = 'SwitcherList';

export const SwitcherLabel = ({ children, colors }) => (
  <Box
    component="li"
    role="presentation"
    sx={{
      padding: '8px 8px 2px',
      fontSize: 11,
      lineHeight: '16px',
      fontWeight: 600,
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      color: colors.soft,
      flex: 'none',
    }}
  >
    {children}
  </Box>
);

/** A row of the list that is not an organization: it holds a notice. */
export const SwitcherNote = ({ children }) => (
  <Box component="li" role="presentation" sx={{ flex: 'none' }}>
    {children}
  </Box>
);

/** Said in the place of the rows when there is none to show. */
export const SwitcherEmpty = ({ children, colors }) => (
  <Box
    component="li"
    role="presentation"
    sx={{ padding: '18px 8px', fontSize: 14, lineHeight: '20px', color: colors.soft, textAlign: 'center', flex: 'none' }}
  >
    {children}
  </Box>
);

export const SwitcherLoading = ({ label, colors }) => (
  <>
    <Box component="li" role="status" className="veripass-visually-hidden">
      {label}
    </Box>
    {SKELETON_WIDTHS.map((width) => (
      <Box
        component="li"
        key={width}
        aria-hidden="true"
        className="veripass-d-flex veripass-align-items-center"
        sx={{ gap: '10px', height: ROW_HEIGHT, padding: '0 8px', flex: 'none' }}
      >
        <Skeleton
          variant="rounded"
          animation={false}
          width={AVATAR_SIZE}
          height={AVATAR_SIZE}
          sx={{ borderRadius: `${AVATAR_RADIUS}px`, bgcolor: colors.hair, flex: 'none' }}
        />
        <Skeleton
          variant="rounded"
          animation={false}
          width={width}
          height={12}
          sx={{ borderRadius: '6px', bgcolor: colors.hair }}
        />
      </Box>
    ))}
  </>
);

/** How many things wait in an organization. */
export const SwitcherPendingCount = ({ count, label, background, foreground }) => (
  <Box
    component="span"
    aria-label={label}
    className="veripass-d-inline-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      minWidth: 20,
      height: 20,
      boxSizing: 'border-box',
      padding: '0 6px',
      borderRadius: '999px',
      fontSize: 11,
      fontWeight: 600,
      color: foreground,
      backgroundColor: background,
      flex: 'none',
    }}
  >
    {pendingLabelOf(count)}
  </Box>
);

/** The action of the active row. It never chooses the row. */
export const SwitcherManage = ({ children, onClick, colors }) => (
  <Box
    component="button"
    type="button"
    onClick={(event) => {
      event.stopPropagation();
      onClick(event);
    }}
    sx={{
      height: 28,
      padding: '0 8px',
      border: 0,
      borderRadius: '6px',
      background: 'transparent',
      color: colors.link,
      font: 'inherit',
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
      flex: 'none',
      '&:hover': { backgroundColor: colors.hair },
      '&:focus-visible': focusRing(colors, 0),
    }}
  >
    {children}
  </Box>
);

/**
 * One organization of the list. While the session moves to it, the same row says so: it stays where
 * it is, keeps the focus and is announced.
 */
export const SwitcherRow = ({
  name,
  caption = '',
  isActive = false,
  isTabStop = false,
  isDisabled = false,
  changingLabel = '',
  onChoose,
  avatar,
  trailing = null,
  colors,
}) => {
  const isChanging = Boolean(changingLabel);
  const isHighlighted = isActive || isChanging;
  const canChoose = !isActive && !isDisabled && !isChanging;

  const choose = () => {
    if (!canChoose) {
      return;
    }

    onChoose();
  };

  const chooseWithKey = (event) => {
    if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key)) {
      return;
    }

    event.preventDefault();
    choose();
  };

  return (
    <Box
      component="li"
      role={isChanging ? 'status' : 'option'}
      aria-selected={isChanging ? undefined : isActive}
      aria-disabled={!isChanging && isDisabled ? true : undefined}
      tabIndex={isTabStop ? 0 : -1}
      onClick={choose}
      onKeyDown={chooseWithKey}
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '10px',
        minHeight: ROW_HEIGHT,
        boxSizing: 'border-box',
        padding: '4px 8px',
        borderRadius: '8px',
        backgroundColor: isHighlighted ? ACCESS_TONES.info.background : 'transparent',
        cursor: canChoose ? 'pointer' : 'default',
        flex: 'none',
        '&:hover': { backgroundColor: isHighlighted ? ACCESS_TONES.info.background : colors.subtle },
        '&:focus-visible': focusRing(colors, -2),
      }}
    >
      {avatar}
      {isChanging && (
        <Box component="span" sx={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
          {changingLabel}
        </Box>
      )}
      {isChanging && <CircularProgress aria-hidden="true" size={16} thickness={5} sx={{ color: colors.accent, flex: 'none' }} />}
      {!isChanging && (
        <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
          <Box
            component="span"
            sx={{ fontSize: 14, lineHeight: '20px', fontWeight: isActive ? 600 : 500, color: colors.ink, ...ellipsis }}
          >
            {name}
          </Box>
          {caption && (
            <Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft, ...ellipsis }}>
              {caption}
            </Box>
          )}
        </Box>
      )}
      {!isChanging && trailing}
      {!isChanging && isActive && (
        <CheckOutlinedIcon aria-hidden="true" sx={{ fontSize: 18, color: colors.accent, flex: 'none' }} />
      )}
    </Box>
  );
};

export const SwitcherFooter = ({ children, colors }) => (
  <Box
    className="veripass-d-flex veripass-flex-column"
    sx={{ paddingTop: '6px', borderTop: `1px solid ${colors.hair}`, flex: 'none' }}
  >
    {children}
  </Box>
);

/** One action of the footer. With an address and nobody to handle it, it is a link. */
export const SwitcherAction = ({ icon: Icon, children, href = null, onClick = null, colors }) => {
  const isLink = Boolean(href) && !onClick;

  return (
    <Box
      component={isLink ? 'a' : 'button'}
      {...(isLink ? { href } : { type: 'button', onClick })}
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        width: '100%',
        boxSizing: 'border-box',
        height: 40,
        padding: '0 8px',
        gap: '10px',
        border: 0,
        borderRadius: '8px',
        background: 'transparent',
        color: colors.ink,
        font: 'inherit',
        fontSize: 14,
        fontWeight: 600,
        textAlign: 'left',
        textDecoration: 'none',
        cursor: 'pointer',
        '&:hover': { backgroundColor: colors.subtle, color: colors.ink },
        '&:focus-visible': focusRing(colors, -2),
      }}
    >
      <Box
        component="span"
        aria-hidden="true"
        className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
        sx={{ width: 28, height: 28, borderRadius: '7px', backgroundColor: colors.tint, color: colors.accent, flex: 'none' }}
      >
        <Icon sx={{ fontSize: 16 }} />
      </Box>
      {children}
    </Box>
  );
};
