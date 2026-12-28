import React, { useId } from 'react';
import { Autocomplete, Box, Dialog, IconButton, Switch, TextField } from '@mui/material';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import ExpandMoreOutlinedIcon from '@mui/icons-material/ExpandMoreOutlined';
import GppGoodOutlinedIcon from '@mui/icons-material/GppGoodOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

import { floatingPaperOf } from '@components/auth/access/shared/access-theme';
import { IN_PANEL, PANEL_BLOCK_TITLE_SX } from '@constants/theme';
import { SECURITY_FONT, SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import { VERIFICATION_LEVELS, avatarHueOf, personInitialsOf } from '../people-flow';
import { TYPE_WEIGHTS, useCompactLook, lookOf } from '@constants/compact-look';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

/** The measure under which a table becomes cards and the sections of an account become a list to pick from. */
export const PEOPLE_NARROW = '@container veripass-security (max-width: 640px)';
/** The same, for what a dialog holds: a dialog is drawn outside the page and answers to its own width. */
export const PEOPLE_DIALOG_NARROW = '@container veripass-dialog (max-width: 480px)';
const MONOSPACE = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const VERIFIED_GREEN = 'var(--veripass-ui-done-fg, #0f5f59)';
const IDENTIFIED_AMBER = 'var(--veripass-ui-warn-fg, #854d0e)';
const DISABLED_LOOK = {
  border: '1px solid var(--veripass-ui-border, #e2e8f0)',
  backgroundColor: 'var(--veripass-ui-bg-muted, #f4f6f9)',
  color: 'var(--veripass-ui-text-disabled, #8a93a2)',
  cursor: 'not-allowed',
};

export const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

const fieldSx = (colors, { isMultiline = false, isDense = false } = {}) => ({
  '& .MuiOutlinedInput-root': {
    minHeight: isDense ? lookOf('field', '32px') : 46,
    ...(isMultiline ? {} : { height: isDense ? lookOf('field', '32px') : 46 }),
    borderRadius: '6px',
    fontFamily: 'inherit',
    fontSize: isDense ? 13 : 15,
    color: colors.ink,
    backgroundColor: colors.surface,
    '& fieldset': { borderColor: colors.line },
    '&:hover fieldset': { borderColor: colors.soft },
    '&.Mui-focused fieldset': { borderColor: colors.accent },
    '&.Mui-error fieldset': { borderColor: colors.dangerLine },
    '&.Mui-disabled': { backgroundColor: colors.subtle },
  },
  '& .MuiInputBase-input.Mui-disabled': { WebkitTextFillColor: 'var(--veripass-ui-text-disabled, rgba(0, 0, 0, 0.38))' },
  '& .MuiAutocomplete-popupIndicator, & .MuiAutocomplete-clearIndicator': { color: colors.soft },
  // The browser draws the calendar of a date; only this tells it that the field is dark.
  '[data-bs-theme="dark"] & .MuiInputBase-input[type="date"]': { colorScheme: 'dark' },
  // The gap of the border answers to the label, not to the text of the field.
  '& .MuiOutlinedInput-notchedOutline legend': { fontSize: '0.75rem' },
  '& .MuiInputLabel-root': { fontFamily: 'inherit', color: colors.soft },
  '& .MuiInputLabel-root.Mui-focused': { color: colors.accent },
  '& .MuiInputLabel-root.Mui-error, & .MuiFormHelperText-root.Mui-error': { color: colors.danger },
  '& .MuiFormHelperText-root': {
    margin: '6px 0 0',
    fontFamily: 'inherit',
    fontSize: isDense ? 12 : 13,
    lineHeight: isDense ? '16px' : '18px',
    color: colors.soft,
  },
});

/**
 * A button of the family. With a `reason` it cannot be used: it keeps its place, stays reachable
 * and says why, to the eye and to a reader.
 */
export const PeopleButton = ({ reason = '', colors, onClick = undefined, sx = null, ...props }) => {
  if (!reason) {
    return <SecurityButton colors={colors} onClick={onClick} sx={sx} {...props} />;
  }

  return (
    <SecurityButton
      colors={colors}
      {...props}
      type="button"
      aria-disabled="true"
      title={reason}
      onClick={(event) => event.preventDefault()}
      sx={{ ...DISABLED_LOOK, '&:hover': DISABLED_LOOK, ...sx }}
    />
  );
};

/** A person or an organization drawn by their picture or, without one, their letters on a colour of their own. */
export const PeopleAvatar = ({ name = '', id = '', src = '', size = 28, isSquare = false, isMuted = false, colors }) => {
  const hue = avatarHueOf(id || name, [colors.accent, '#3a2e4f', '#0f5f59', '#7c2d12', '#1e3a8a']);

  return (
    <Box
      component="span"
      aria-hidden="true"
      className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
      sx={{
        width: size,
        height: size,
        flex: 'none',
        overflow: 'hidden',
        borderRadius: isSquare ? '6px' : '50%',
        backgroundColor: isMuted ? '#8a93a2' : hue,
        color: !isMuted && hue === colors.accent ? colors.accentForeground : '#ffffff',
        fontSize: Math.max(10, Math.round(size * 0.36)),
        fontWeight: TYPE_WEIGHTS.title,
        letterSpacing: '0.02em',
      }}
    >
      {src ? (
        <Box component="img" src={src} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        personInitialsOf(name)
      )}
    </Box>
  );
};

/** A person in a row: their letters, their name and their email. */
export const PeoplePerson = ({ person, size = 28, isMuted = false, fallbackName = '', colors }) => (
  <Box component="span" className="veripass-d-flex veripass-align-items-center" sx={{ gap: '8px', minWidth: 0, flex: 1 }}>
    <PeopleAvatar
      name={person.name || fallbackName}
      id={person.id}
      src={person.avatarUrl}
      size={size}
      isMuted={isMuted}
      colors={colors}
    />
    <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ minWidth: 0 }}>
      <Box
        component="span"
        sx={{
          fontSize: 13,
          lineHeight: '18px',
          fontWeight: TYPE_WEIGHTS.strong,
          color: isMuted ? 'var(--veripass-ui-text-tertiary, #8a93a2)' : colors.ink,
          overflowWrap: 'anywhere',
        }}
      >
        {person.name || fallbackName}
      </Box>
      {person.email && (
        <Box
          component="span"
          sx={{
            fontSize: 12,
            lineHeight: '16px',
            color: isMuted ? 'var(--veripass-ui-text-tertiary, #8a93a2)' : colors.soft,
            overflowWrap: 'anywhere',
          }}
        >
          {person.email}
        </Box>
      )}
    </Box>
  </Box>
);

/** A white block of a page. Inside a panel, which already is the surface, only its content is drawn. */
export const PeopleCard = React.forwardRef(({ children, colors, sx = null, ...props }, ref) => (
  <Box
    ref={ref}
    component="section"
    sx={{
      // Not the flex classes: they are `!important` and a card laid in a row would stay in a column.
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      padding: '12px',
      border: `1px solid ${colors.hair}`,
      borderRadius: '10px',
      backgroundColor: colors.surface,
      minWidth: 0,
      ...sx,
      [IN_PANEL]: { gap: '14px', padding: 0, border: 0, borderRadius: 0, backgroundColor: 'transparent' },
    }}
    {...props}
  >
    {children}
  </Box>
));
PeopleCard.displayName = 'PeopleCard';

/** The title of a card, the sentence under it and its action at the right. */
export const PeopleCardHeading = ({ title, lead = '', action = null, colors, id = undefined, as = 'h2' }) => (
  <Box className="veripass-d-flex" sx={{ alignItems: 'flex-start', gap: '10px', [PEOPLE_NARROW]: { flexWrap: 'wrap' } }}>
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Box
        component={as}
        id={id}
        sx={{
          margin: 0,
          fontSize: 15,
          lineHeight: '20px',
          fontWeight: TYPE_WEIGHTS.title,
          color: colors.ink,
          [IN_PANEL]: PANEL_BLOCK_TITLE_SX,
        }}
      >
        {title}
      </Box>
      {lead && (
        <Box
          component="p"
          sx={{
            margin: '2px 0 0',
            fontSize: 13,
            lineHeight: '18px',
            color: colors.soft,
            [IN_PANEL]: { fontSize: 13, lineHeight: '18px' },
          }}
        >
          {lead}
        </Box>
      )}
    </Box>
    {action && (
      <Box className="veripass-d-flex veripass-flex-wrap" sx={{ gap: '8px', flex: 'none', [PEOPLE_NARROW]: { width: '100%' } }}>
        {action}
      </Box>
    )}
  </Box>
);

/** The small title of a card that only tells something. */
export const PeopleSmallTitle = ({ children, colors, as = 'h2', id = undefined }) => (
  <Box
    component={as}
    id={id}
    sx={{
      margin: 0,
      fontSize: 12,
      lineHeight: '16px',
      fontWeight: TYPE_WEIGHTS.title,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
      color: colors.soft,
      [IN_PANEL]: { ...PANEL_BLOCK_TITLE_SX, letterSpacing: 'normal', textTransform: 'none', color: colors.ink },
    }}
  >
    {children}
  </Box>
);

/** A field with its label always above. `hint` goes under it; an error replaces the hint. */
export const PeopleField = ({
  label,
  error = '',
  hint = '',
  colors,
  isMultiline = false,
  isDense = false,
  sx = null,
  ...props
}) => (
  <TextField
    label={label}
    error={Boolean(error)}
    helperText={error || hint || undefined}
    fullWidth
    variant="outlined"
    multiline={isMultiline}
    minRows={isMultiline ? 2 : undefined}
    InputLabelProps={{ shrink: true }}
    FormHelperTextProps={error ? { role: 'alert' } : undefined}
    sx={{ ...fieldSx(colors, { isMultiline, isDense }), ...sx }}
    {...props}
  />
);

/**
 * A field that picks from a list. The list opens under it, in the font and the colours of the
 * family; an option that cannot be chosen says why at its right through `optionNote`.
 */
export const PeopleAutocomplete = ({
  label = '',
  ariaLabel = '',
  placeholder = '',
  hint = '',
  error = '',
  colors,
  copy,
  isDense = false,
  renderOption = undefined,
  sx = null,
  ...props
}) => (
  <Autocomplete
    ChipProps={{
      sx: {
        backgroundColor: 'var(--veripass-ui-bg-selected, rgba(0, 0, 0, 0.08))',
        color: colors.ink,
        '& .MuiChip-deleteIcon': { color: 'var(--veripass-ui-text-tertiary, rgba(0, 0, 0, 0.26))' },
      },
    }}
    fullWidth
    autoHighlight
    noOptionsText={copy.common.noOptions}
    openText={copy.common.openList}
    closeText={copy.common.closeList}
    clearText={copy.common.clearField}
    popupIcon={<ExpandMoreOutlinedIcon sx={{ fontSize: isDense ? 16 : 18 }} />}
    renderOption={renderOption}
    slotProps={{
      popper: { className: 'veripass', sx: { '--veripass-font': SECURITY_FONT, fontFamily: SECURITY_FONT } },
      paper: {
        sx: {
          marginTop: '4px',
          border: `1px solid ${colors.hair}`,
          borderRadius: '10px',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.14)',
          '--veripass-font': SECURITY_FONT,
          fontFamily: SECURITY_FONT,
          fontSize: isDense ? 13 : 14,
          ...floatingPaperOf(colors),
          '& .MuiAutocomplete-listbox': { padding: isDense ? '4px' : '6px' },
          '& .MuiAutocomplete-option': { borderRadius: isDense ? '6px' : '8px', minHeight: isDense ? 30 : 36 },
          '& .MuiAutocomplete-option.Mui-focused': { backgroundColor: colors.tint },
          '& .MuiAutocomplete-option[aria-disabled="true"]': { opacity: 1 },
          '& .MuiAutocomplete-noOptions': {
            '--veripass-font': SECURITY_FONT,
            fontFamily: SECURITY_FONT,
            fontSize: isDense ? 13 : 14,
            color: colors.soft,
          },
        },
      },
    }}
    renderInput={(params) => (
      <TextField
        {...params}
        label={label || undefined}
        placeholder={placeholder || undefined}
        error={Boolean(error)}
        helperText={error || hint || undefined}
        variant="outlined"
        InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
        FormHelperTextProps={error ? { role: 'alert' } : undefined}
        inputProps={{ ...params.inputProps, ...(ariaLabel ? { 'aria-label': ariaLabel } : {}) }}
        sx={{
          ...fieldSx(colors, { isMultiline: Boolean(props.multiple), isDense }),
          '& .MuiOutlinedInput-root': {
            ...fieldSx(colors, { isMultiline: Boolean(props.multiple), isDense })['& .MuiOutlinedInput-root'],
            padding: isDense ? '0 34px 0 4px' : '0 38px 0 6px',
            flexWrap: props.multiple ? 'wrap' : 'nowrap',
          },
        }}
      />
    )}
    sx={sx}
    {...props}
  />
);

/**
 * A dialog of the family. `bodyHeight` keeps it the same size whatever tab it shows. With
 * `keepsTyped` (the person typed something not saved yet) Escape and a click outside no longer
 * close it; the close button and the actions still do.
 */
export const PeopleDialog = ({
  isOpen,
  title,
  lead = '',
  icon: Icon = null,
  children = null,
  actions = null,
  onClose,
  canClose = true,
  keepsTyped = false,
  width = 440,
  bodyHeight = undefined,
  colors,
  copy,
  onSubmit = null,
}) => {
  const titleId = useId();
  const compactLook = useCompactLook();
  const bodySx = {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    padding: '18px',
    height: bodyHeight,
    maxHeight: '100%',
  };
  const content = (
    <>
      <Box className="veripass-d-flex" sx={{ alignItems: 'flex-start', gap: '10px', flex: 'none' }}>
        {Icon && (
          <Box
            component="span"
            aria-hidden="true"
            className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
            sx={{ width: 32, height: 32, borderRadius: '6px', backgroundColor: colors.tint, color: colors.accent, flex: 'none' }}
          >
            <Icon sx={{ fontSize: 18 }} />
          </Box>
        )}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            component="h1"
            id={titleId}
            sx={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: TYPE_WEIGHTS.title, color: colors.ink }}
          >
            {title}
          </Box>
          {lead && (
            <Box component="p" sx={{ margin: '2px 0 0', fontSize: 13, lineHeight: '18px', color: colors.soft }}>
              {lead}
            </Box>
          )}
        </Box>
        {canClose && (
          <IconButton
            aria-label={copy.common.close}
            onClick={onClose}
            sx={{ width: 30, height: 30, borderRadius: '6px', color: colors.soft, flex: 'none' }}
          >
            <CloseOutlinedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        )}
      </Box>
      {children}
      {actions && (
        <Box
          className="veripass-d-flex veripass-flex-wrap"
          sx={{ justifyContent: 'flex-end', gap: '8px', flex: 'none', marginTop: 'auto' }}
        >
          {actions}
        </Box>
      )}
    </>
  );

  return (
    <Dialog
      open={isOpen}
      onClose={canClose && !keepsTyped ? onClose : undefined}
      aria-labelledby={titleId}
      maxWidth={false}
      PaperProps={{
        className: 'veripass',
        sx: {
          width,
          containerType: 'inline-size',
          containerName: 'veripass-dialog',
          maxWidth: 'calc(100% - 32px)',
          maxHeight: 'calc(100% - 32px)',
          margin: '16px',
          borderRadius: '14px',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.18)',
          ...compactLook,
          '--veripass-font': SECURITY_FONT,
          fontFamily: SECURITY_FONT,
          ...floatingPaperOf(colors),
          '& *, & *::before, & *::after': { boxSizing: 'border-box' },
        },
      }}
    >
      {onSubmit ? (
        <Box
          component="form"
          noValidate
          sx={bodySx}
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(event);
          }}
        >
          {content}
        </Box>
      ) : (
        <Box sx={bodySx}>{content}</Box>
      )}
    </Dialog>
  );
};

/** Tabs of a dialog: one subject each, underlined when chosen. */
export const PeopleTabs = ({ tabs, current, onChange, label, colors, idPrefix }) => (
  <Box
    role="tablist"
    aria-label={label}
    className="veripass-d-flex"
    sx={{ gap: '18px', borderBottom: `1px solid ${colors.hair}`, flex: 'none' }}
  >
    {tabs.map((tab) => {
      const isCurrent = tab.key === current;

      return (
        <Box
          key={tab.key}
          component="button"
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${tab.key}`}
          aria-selected={isCurrent}
          aria-controls={`${idPrefix}-panel-${tab.key}`}
          tabIndex={isCurrent ? 0 : -1}
          onClick={() => onChange(tab.key)}
          onKeyDown={(event) => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];

            if (!step) {
              return;
            }

            const index = tabs.findIndex((entry) => entry.key === current);
            const next = tabs[(index + step + tabs.length) % tabs.length];

            onChange(next.key);
            event.currentTarget.parentElement.querySelector(`#${CSS.escape(`${idPrefix}-tab-${next.key}`)}`)?.focus();
          }}
          sx={{
            padding: '6px 2px',
            marginBottom: '-1px',
            border: 0,
            borderBottom: `2px solid ${isCurrent ? colors.accent : 'transparent'}`,
            backgroundColor: 'transparent',
            fontFamily: 'inherit',
            fontSize: 13,
            lineHeight: '18px',
            fontWeight: isCurrent ? TYPE_WEIGHTS.title : 500,
            color: isCurrent ? colors.ink : colors.soft,
            cursor: 'pointer',
            '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2 },
          }}
        >
          {tab.label}
        </Box>
      );
    })}
  </Box>
);

/**
 * A table of the family: a header row and rows with nothing drawn between them. Narrow, the header
 * goes away and each row becomes a block of its own.
 *
 * @param {Array<{ key: string, title: string, hiddenTitle: string, isHiddenNarrow: boolean }>} props.columns
 *   A column without a title is an action or a mark; `hiddenTitle` names it to a reader.
 * @param {Array<{ key: string, cells: Array<React.ReactNode> }>} props.rows
 * @param {string} [props.narrowTemplate='1fr'] The columns of a row when it is a block.
 */
export const PeopleTable = ({ label, columns, template, narrowTemplate = '1fr', rows, colors, isBusy = false }) => (
  <Box
    role="table"
    aria-label={label}
    aria-busy={isBusy || undefined}
    className="veripass-d-flex veripass-flex-column"
    sx={{ gap: '2px' }}
  >
    <Box
      role="row"
      sx={{
        display: 'grid',
        gridTemplateColumns: template,
        gap: '10px',
        alignItems: 'center',
        padding: '6px 10px',
        borderRadius: '6px',
        backgroundColor: 'var(--veripass-ui-bg-muted, #f4f6f9)',
        [PEOPLE_NARROW]: visuallyHidden,
      }}
    >
      {columns.map((column) => (
        <Box
          key={column.key}
          role="columnheader"
          sx={{
            fontSize: 12,
            lineHeight: '16px',
            fontWeight: TYPE_WEIGHTS.title,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: colors.soft,
          }}
        >
          {column.title ? (
            column.title
          ) : (
            <Box component="span" sx={visuallyHidden}>
              {column.hiddenTitle}
            </Box>
          )}
        </Box>
      ))}
    </Box>
    {rows.map((row) => (
      <Box
        key={row.key}
        role="row"
        sx={{
          display: 'grid',
          gridTemplateColumns: template,
          gap: '10px',
          alignItems: 'center',
          padding: '6px 10px',
          fontSize: 13,
          lineHeight: '18px',
          color: colors.ink,
          [PEOPLE_NARROW]: {
            gridTemplateColumns: narrowTemplate,
            gap: '4px',
            marginTop: '4px',
            padding: '8px 10px',
            border: `1px solid ${colors.hair}`,
            borderRadius: '8px',
            backgroundColor: colors.surface,
          },
        }}
      >
        {row.cells.map((cell, index) => (
          <Box
            key={columns[index].key}
            role="cell"
            sx={{
              minWidth: 0,
              overflowWrap: 'anywhere',
              ...(columns[index].isHiddenNarrow ? { [PEOPLE_NARROW]: { display: 'none' } } : {}),
            }}
          >
            {cell}
          </Box>
        ))}
      </Box>
    ))}
  </Box>
);

/** Rows that stand for a table while it loads. Readers hear one sentence. */
export const PeopleSkeleton = ({ label, rows = 5, height = 40, colors }) => (
  <Box role="table" aria-label={label} aria-busy="true" className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
    <Box component="span" role="status" sx={visuallyHidden}>
      {label}
    </Box>
    {Array.from({ length: rows }, (unused, index) => (
      <Box
        key={index}
        aria-hidden="true"
        sx={{ height, borderRadius: '6px', backgroundColor: index ? colors.subtle : 'var(--veripass-ui-bg-muted, #f4f6f9)' }}
      />
    ))}
  </Box>
);

/** A place with nothing in it yet, or that the person cannot see: a mark, a title, a sentence and the way on. */
export const PeopleEmpty = ({ icon: Icon, title = '', text, action = null, colors, tone = 'plain' }) => (
  <Box
    className="veripass-d-flex veripass-flex-column veripass-align-items-center"
    sx={{ gap: '8px', padding: '24px 16px', textAlign: 'center' }}
  >
    {Icon && (
      <Box
        component="span"
        aria-hidden="true"
        className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
        sx={{
          width: 36,
          height: 36,
          borderRadius: '8px',
          backgroundColor: tone === 'block' ? 'var(--veripass-ui-error-bg, #fff1f2)' : colors.tint,
          color: tone === 'block' ? colors.danger : colors.accent,
        }}
      >
        <Icon sx={{ fontSize: 18 }} />
      </Box>
    )}
    {title && (
      <Box component="h2" sx={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: TYPE_WEIGHTS.title, color: colors.ink }}>
        {title}
      </Box>
    )}
    <Box component="p" sx={{ margin: 0, maxWidth: 460, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
      {text}
    </Box>
    {action}
  </Box>
);

/** Names and their values, side by side. A value that is not there says so in the soft colour. */
export const PeopleFacts = ({ facts, columns = 2, emptyText, colors }) => (
  <Box
    component="dl"
    sx={{
      display: 'grid',
      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      gap: '10px 16px',
      margin: 0,
      [IN_PANEL]: { gap: '16px 32px' },
      [PEOPLE_NARROW]: { gridTemplateColumns: '1fr' },
      [PEOPLE_DIALOG_NARROW]: { gridTemplateColumns: '1fr' },
    }}
  >
    {facts.map((fact) => (
      <Box key={fact.key || fact.label} className="veripass-d-flex veripass-flex-column" sx={{ gap: '2px', minWidth: 0 }}>
        <Box
          component="dt"
          sx={{
            fontSize: 12,
            lineHeight: '16px',
            fontWeight: 400,
            color: colors.soft,
            [IN_PANEL]: { fontSize: 13, lineHeight: '18px' },
          }}
        >
          {fact.label}
        </Box>
        <Box
          component="dd"
          sx={{
            margin: 0,
            fontSize: 13,
            lineHeight: '18px',
            color: fact.value ? colors.ink : colors.soft,
            overflowWrap: 'anywhere',
            [IN_PANEL]: { fontSize: 13, lineHeight: '18px', fontWeight: fact.value ? TYPE_WEIGHTS.strong : 400 },
          }}
        >
          {fact.value || emptyText}
        </Box>
      </Box>
    ))}
  </Box>
);

/** A grid of fields that are edited in their place: two columns, one when narrow. */
export const PeopleFormGrid = ({ children, columns = 2 }) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      gap: '14px 12px',
      paddingTop: '4px',
      [PEOPLE_NARROW]: { gridTemplateColumns: '1fr' },
      [PEOPLE_DIALOG_NARROW]: { gridTemplateColumns: '1fr' },
    }}
  >
    {children}
  </Box>
);

/** The actions of something edited in its place, at the bottom right. `lead` stays at the left. */
export const PeopleFormActions = ({ children, lead = null }) => (
  <Box className="veripass-d-flex veripass-flex-wrap veripass-align-items-center" sx={{ gap: '8px' }}>
    {lead}
    <Box className="veripass-d-flex veripass-flex-wrap" sx={{ gap: '8px', marginLeft: 'auto' }}>
      {children}
    </Box>
  </Box>
);

/** How far a person was checked, as a mark: green and a shield when verified, amber otherwise. */
export const PeopleVerificationMark = ({ level, copy, colors }) => {
  const isVerified = level === VERIFICATION_LEVELS.verified;
  const Icon = isVerified ? GppGoodOutlinedIcon : InfoOutlinedIcon;
  const text = {
    [VERIFICATION_LEVELS.verified]: copy.verification.verified,
    [VERIFICATION_LEVELS.identified]: copy.verification.identified,
    [VERIFICATION_LEVELS.none]: copy.verification.none,
  }[level];

  return (
    <Box
      component="span"
      className="veripass-d-inline-flex veripass-align-items-center"
      sx={{
        gap: '4px',
        fontSize: 12,
        lineHeight: '16px',
        fontWeight: TYPE_WEIGHTS.title,
        color: isVerified ? VERIFIED_GREEN : level === VERIFICATION_LEVELS.identified ? IDENTIFIED_AMBER : colors.soft,
      }}
    >
      <Icon sx={{ fontSize: 14 }} aria-hidden="true" />
      {text}
    </Box>
  );
};

/** A choice that is on or off, with its sentence. */
export const PeopleSwitchRow = ({ title, summary, isOn, onChange, reason = '', isBusy = false, colors }) => {
  const titleId = useId();

  return (
    <Box
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '10px',
        padding: '6px 10px',
        borderRadius: '6px',
        backgroundColor: colors.subtle,
        [IN_PANEL]: { minHeight: 52, padding: '6px 0', backgroundColor: 'transparent' },
      }}
    >
      <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
        <Box
          component="span"
          id={titleId}
          sx={{
            fontSize: 13,
            lineHeight: '18px',
            fontWeight: TYPE_WEIGHTS.strong,
            color: colors.ink,
          }}
        >
          {title}
        </Box>
        <Box
          component="span"
          sx={{
            fontSize: 12,
            lineHeight: '16px',
            color: colors.soft,
            [IN_PANEL]: { fontSize: 13, lineHeight: '18px' },
          }}
        >
          {summary}
        </Box>
      </Box>
      <Switch
        size="small"
        checked={isOn}
        disabled={Boolean(reason) || isBusy}
        title={reason || undefined}
        onChange={(event) => onChange(event.target.checked)}
        inputProps={{ 'aria-labelledby': titleId, role: 'switch' }}
        sx={{
          flex: 'none',
          '& .MuiSwitch-track': { backgroundColor: 'var(--veripass-ui-text-tertiary, #000)' },
          '& .MuiSwitch-switchBase.Mui-checked': { color: colors.accent },
          '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: colors.accent, opacity: 0.5 },
        }}
      />
    </Box>
  );
};

/** A name of a datum as a machine writes it. */
export const PeopleMono = ({ children, colors }) => (
  <Box
    component="span"
    sx={{
      '--veripass-font': MONOSPACE,
      fontFamily: MONOSPACE,
      fontSize: 12,
      lineHeight: '16px',
      color: colors.ink,
      overflowWrap: 'anywhere',
    }}
  >
    {children}
  </Box>
);

/** A link drawn as text that does something in the page. */
export const PeopleLink = ({ children, onClick, colors, href = '', ...props }) => (
  <Box
    {...(href ? { component: 'a', href } : { component: 'button', type: 'button' })}
    onClick={(event) => {
      event.preventDefault();
      onClick?.(event);
    }}
    sx={{
      padding: 0,
      border: 0,
      backgroundColor: 'transparent',
      fontFamily: 'inherit',
      fontSize: 13,
      lineHeight: '18px',
      fontWeight: TYPE_WEIGHTS.strong,
      color: colors.link,
      cursor: 'pointer',
      textAlign: 'left',
      textDecoration: 'none',
      [IN_PANEL]: { fontSize: 13, lineHeight: '18px' },
      '&:hover': { textDecoration: 'underline', color: colors.link },
      '&:focus-visible': { outline: `2px solid ${colors.accent}`, outlineOffset: 2, borderRadius: '4px' },
    }}
    {...props}
  >
    {children}
  </Box>
);
