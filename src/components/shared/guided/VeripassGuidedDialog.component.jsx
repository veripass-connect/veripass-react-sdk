import React from 'react';
import { Box, Dialog, IconButton, useMediaQuery } from '@mui/material';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';

import { VERIPASS_BRAND, floatingPaperOf } from '@components/auth/access/shared/access-theme';
import { SECURITY_FONT } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

/** How far a step of a guided dialog is: done, left for later or still to do. */
export const GUIDED_STEP_STATES = Object.freeze({ done: 'done', later: 'later', todo: 'todo' });
/** The measure under which the banner leaves and the steps become a thin track above the title. */
export const GUIDED_NARROW = '@container veripass-guided (max-width: 720px)';
/** The measure under which the fields of a guided dialog stand one under another. */
export const GUIDED_PHONE = '@container veripass-guided (max-width: 560px)';

const BANNER_WIDTH = 260;
const DIALOG_WIDTH = 920;
const PHONE_SCREEN = '(max-width: 600px)';
const ON_BRAND_SOFT = 'rgba(255, 255, 255, 0.72)';
const ON_BRAND_FAINT = 'rgba(255, 255, 255, 0.55)';

const VeripassMark = () => (
  <Box
    component="span"
    role="img"
    aria-label="Veripass"
    sx={{
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: '7px',
      fontSize: 17,
      lineHeight: '20px',
      fontWeight: 700,
      letterSpacing: '-0.01em',
      color: '#ffffff',
    }}
  >
    <svg aria-hidden="true" height="18" viewBox="0 0 64 54" focusable="false">
      <path fill="#f67676" d="M21.1,34.3l13.5,7.6,13.5-7.6v-14.9l-13.5-7.6-13.5,7.6v14.9Z" />
      <path fill="#f67676" d="M58.8,0H5.1v53.7h53.7l-8.4-8.7H13.5V8.7h36.8L58.8,0Z" />
    </svg>
    Veripass
  </Box>
);

const Ring = ({ size, right, bottom }) => (
  <Box
    component="span"
    aria-hidden="true"
    sx={{
      position: 'absolute',
      right,
      bottom,
      width: size,
      height: size,
      borderRadius: '50%',
      border: '1px solid rgba(255, 255, 255, 0.22)',
    }}
  />
);

const BannerArt = () => (
  <>
    <Ring size={300} right={-90} bottom={-110} />
    <Ring size={180} right={-30} bottom={-50} />
    <Box
      component="span"
      aria-hidden="true"
      className="veripass-d-flex veripass-flex-column"
      sx={{
        position: 'absolute',
        right: 26,
        bottom: 26,
        width: 74,
        height: 96,
        gap: '7px',
        padding: '14px 12px',
        borderRadius: '10px',
        backgroundColor: 'rgba(255, 255, 255, 0.16)',
        border: '1px solid rgba(255, 255, 255, 0.28)',
        transform: 'rotate(-8deg)',
      }}
    >
      <Box component="span" sx={{ height: 5, width: '70%', borderRadius: '3px', backgroundColor: 'rgba(255, 255, 255, 0.7)' }} />
      <Box component="span" sx={{ height: 5, borderRadius: '3px', backgroundColor: 'rgba(255, 255, 255, 0.4)' }} />
      <Box component="span" sx={{ height: 5, width: '80%', borderRadius: '3px', backgroundColor: 'rgba(255, 255, 255, 0.4)' }} />
      <Box
        component="span"
        className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
        sx={{
          margin: 'auto 0 0 auto',
          width: 20,
          height: 20,
          borderRadius: '10px',
          backgroundColor: '#ffffff',
          color: VERIPASS_BRAND,
        }}
      >
        <CheckOutlinedIcon sx={{ fontSize: 12 }} />
      </Box>
    </Box>
  </>
);

const StepDot = ({ isDone, isBright }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      width: 16,
      height: 16,
      borderRadius: '8px',
      flex: 'none',
      ...(isDone
        ? { backgroundColor: '#ffffff', color: VERIPASS_BRAND }
        : { border: `1.5px solid rgba(255, 255, 255, ${isBright ? 0.9 : 0.55})` }),
    }}
  >
    {isDone && <CheckOutlinedIcon sx={{ fontSize: 10 }} />}
  </Box>
);

/**
 * The brand banner of a guided dialog: what is being made, in a sentence, and its steps with how
 * far each one is. Reserved for the few flows that make something for the first time.
 *
 * `steps` are `{ key, name, state, stateText }`; a step without `stateText` shows no state (the
 * last one, which only closes the flow). With `onStep` every step is a way to go to it.
 */
export const GuidedBanner = ({ title, lead = '', steps, current = '', onStep = null, label }) => (
  <Box
    component="aside"
    sx={{
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      width: BANNER_WIDTH,
      flex: 'none',
      gap: '18px',
      padding: '24px 20px 16px',
      backgroundColor: VERIPASS_BRAND,
      color: '#ffffff',
      [GUIDED_NARROW]: { display: 'none' },
    }}
  >
    <BannerArt />
    <VeripassMark />
    <Box sx={{ position: 'relative' }}>
      <Box
        component="h2"
        sx={{ margin: 0, fontSize: 19, lineHeight: '24px', fontWeight: 600, letterSpacing: '-0.015em', color: '#ffffff' }}
      >
        {title}
      </Box>
      {lead && (
        <Box component="p" sx={{ margin: '6px 0 0', fontSize: 12, lineHeight: '18px', color: 'rgba(255, 255, 255, 0.74)' }}>
          {lead}
        </Box>
      )}
    </Box>
    <Box component="nav" aria-label={label} sx={{ position: 'relative' }}>
      <Box
        component="ol"
        className="veripass-d-flex veripass-flex-column"
        sx={{ listStyle: 'none', margin: 0, padding: 0, gap: '2px' }}
      >
        {steps.map((step) => {
          const isCurrent = step.key === current;
          const isDone = step.state === GUIDED_STEP_STATES.done;
          const isBright = isCurrent || isDone;

          return (
            <li key={step.key}>
              <Box
                component={onStep ? 'button' : 'span'}
                type={onStep ? 'button' : undefined}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={step.stateText ? `${step.name}: ${step.stateText}` : step.name}
                onClick={onStep ? () => onStep(step.key) : undefined}
                className="veripass-d-flex veripass-align-items-center"
                sx={{
                  width: '100%',
                  gap: '10px',
                  padding: '7px 10px',
                  border: 0,
                  borderRadius: '8px',
                  fontFamily: 'inherit',
                  fontSize: 13,
                  lineHeight: '18px',
                  fontWeight: 500,
                  textAlign: 'left',
                  whiteSpace: 'nowrap',
                  color: isBright ? '#ffffff' : ON_BRAND_SOFT,
                  backgroundColor: isCurrent ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                  cursor: onStep ? 'pointer' : 'default',
                  '&:hover': onStep
                    ? { backgroundColor: isCurrent ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.08)' }
                    : {},
                  '&:focus-visible': { outline: '2px solid rgba(255, 255, 255, 0.8)', outlineOffset: 2 },
                }}
              >
                <StepDot isDone={isDone} isBright={isBright} />
                <span>{step.name}</span>
                {step.stateText && (
                  <Box component="span" sx={{ marginLeft: 'auto', fontSize: 11, lineHeight: '16px', color: ON_BRAND_FAINT }}>
                    {step.stateText}
                  </Box>
                )}
              </Box>
            </li>
          );
        })}
      </Box>
    </Box>
  </Box>
);

const Track = ({ steps, current, colors, isAlways }) => {
  const reached = steps.findIndex((step) => step.key === current);

  return (
    <Box
      aria-hidden="true"
      sx={{
        display: isAlways ? 'flex' : 'none',
        gap: '4px',
        margin: '8px 0 14px',
        [GUIDED_NARROW]: { display: 'flex', margin: '8px 0 0' },
      }}
    >
      {steps.map((step, index) => (
        <Box
          key={step.key}
          component="span"
          sx={{ flex: 1, height: 4, borderRadius: '2px', backgroundColor: index <= reached ? colors.accent : colors.hair }}
        />
      ))}
    </Box>
  );
};

/**
 * A dialog that guides through something made for the first time: the brand banner with the steps
 * on the left, the step on the right. On a narrow screen the banner leaves and the steps stay as a
 * thin track above the title. The same body can stand in a page (`mode="page"`).
 *
 * @component
 * @param {Object} props
 * @param {('dialog'|'page')} [props.mode='dialog'] A dialog over the screen or a block of a page.
 * @param {boolean} [props.isOpen=true] Whether the dialog is open.
 * @param {string} props.label The name of the dialog, for a reader.
 * @param {Object} [props.banner] `{ title, lead, steps, current, onStep, label }`. Without it no banner is drawn.
 * @param {boolean} [props.hasBanner=true] False keeps the steps as the thin track only (a compact page).
 * @param {string} [props.over] The small line above the title ("Step 2 of 7").
 * @param {string} props.title The title of the step. Empty when the step draws its own title in the body.
 * @param {string} [props.lead] The sentence under the title.
 * @param {Object} [props.titleRef] Ref of the title, to move the focus to it.
 * @param {Object} [props.bodyRef] Ref of the part that scrolls.
 * @param {React.ReactNode} [props.footLead] What stands at the left of the actions (the state of the saving).
 * @param {React.ReactNode} [props.actions] The actions, at the right.
 * @param {Function} [props.onClose] Closes the dialog. Without it no close button is drawn.
 * @param {boolean} [props.canClose=true] False while something cannot be interrupted.
 * @param {boolean} [props.keepsTyped=false] True once the person typed something: Escape and a click outside
 *   no longer close the dialog, so nothing is lost by accident. The close button and the actions still close it.
 * @param {string} props.closeLabel The name of the close button.
 * @param {Object} props.colors The colours of the family.
 * @param {number} [props.height=640] The height of the dialog: the same on every step.
 * @param {boolean} [props.isFramed=true] In a page, draws the border around the block.
 * @param {Function} [props.onKeyDown] Keys pressed anywhere in the dialog.
 */
export const GuidedDialog = ({
  mode = 'dialog',
  isOpen = true,
  label,
  banner = null,
  hasBanner = true,
  over = '',
  title,
  lead = '',
  titleRef = null,
  bodyRef = null,
  children = null,
  footLead = null,
  actions = null,
  onClose = null,
  canClose = true,
  keepsTyped = false,
  closeLabel,
  colors,
  height = 640,
  isFramed = true,
  onKeyDown = undefined,
}) => {
  const isDialog = mode === 'dialog';
  const isPhone = useMediaQuery(PHONE_SCREEN);
  const hasClose = Boolean(onClose) && canClose;
  const hasFoot = Boolean(footLead) || Boolean(actions);

  const shell = (
    <Box
      className="veripass veripass-d-flex"
      onKeyDown={onKeyDown}
      sx={{
        containerType: 'inline-size',
        containerName: 'veripass-guided',
        alignItems: 'stretch',
        width: '100%',
        height: isDialog ? '100%' : 'auto',
        minHeight: isDialog ? 0 : 560,
        '--veripass-font': SECURITY_FONT,
        fontFamily: SECURITY_FONT,
        color: colors.ink,
        backgroundColor: colors.surface,
        '& *, & *::before, & *::after': { boxSizing: 'border-box' },
      }}
    >
      {banner && hasBanner && <GuidedBanner {...banner} />}
      <Box
        className="veripass-d-flex veripass-flex-column"
        sx={{ flex: 1, minWidth: 0, minHeight: 0, gap: '12px', padding: '24px 0', [GUIDED_NARROW]: { padding: '20px 0' } }}
      >
        <Box
          component="header"
          className="veripass-d-flex"
          sx={{ alignItems: 'flex-start', gap: '12px', flex: 'none', padding: '0 28px', [GUIDED_NARROW]: { padding: '0 20px' } }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {over && (
              <Box
                component="p"
                sx={{
                  margin: '0 0 4px',
                  fontSize: 12,
                  lineHeight: '16px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: colors.soft,
                  [GUIDED_NARROW]: { fontSize: 13, lineHeight: '18px', fontWeight: 400, letterSpacing: 0, textTransform: 'none' },
                }}
              >
                {over}
              </Box>
            )}
            {banner && over && <Track steps={banner.steps} current={banner.current} colors={colors} isAlways={!hasBanner} />}
            {title && (
              <Box
                component="h1"
                ref={titleRef}
                tabIndex={-1}
                sx={{
                  margin: 0,
                  fontSize: 20,
                  lineHeight: '26px',
                  fontWeight: 700,
                  color: colors.ink,
                  outline: 'none',
                  [GUIDED_NARROW]: { marginTop: over ? '14px' : 0, fontSize: 22, lineHeight: '28px' },
                }}
              >
                {title}
              </Box>
            )}
            {lead && (
              <Box component="p" sx={{ margin: '4px 0 0', fontSize: 14, lineHeight: '20px', color: colors.soft }}>
                {lead}
              </Box>
            )}
          </Box>
          {hasClose && (
            <IconButton
              aria-label={closeLabel}
              onClick={onClose}
              sx={{ width: 36, height: 36, borderRadius: '8px', color: colors.soft, flex: 'none' }}
            >
              <CloseOutlinedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          )}
        </Box>
        <Box
          ref={bodyRef}
          className="veripass-d-flex veripass-flex-column"
          sx={{
            flex: 1,
            minHeight: 0,
            gap: '18px',
            padding: '8px 28px 2px',
            overflowY: isDialog ? 'auto' : 'visible',
            [GUIDED_NARROW]: { padding: '8px 20px 2px' },
          }}
        >
          {children}
        </Box>
        {hasFoot && (
          <Box
            component="footer"
            className="veripass-d-flex veripass-align-items-center veripass-flex-wrap"
            sx={{
              justifyContent: 'flex-end',
              gap: '10px',
              flex: 'none',
              padding: '8px 28px 0',
              [GUIDED_NARROW]: { padding: '8px 20px 0' },
            }}
          >
            <Box sx={{ marginRight: 'auto', minWidth: 0, [GUIDED_PHONE]: { flexBasis: '100%' } }}>{footLead}</Box>
            {actions}
          </Box>
        )}
      </Box>
    </Box>
  );

  if (!isDialog) {
    return (
      <Box
        component="section"
        aria-label={label}
        sx={
          isFramed
            ? { border: `1px solid ${colors.hair}`, borderRadius: '14px', overflow: 'hidden', backgroundColor: colors.surface }
            : undefined
        }
      >
        {shell}
      </Box>
    );
  }

  return (
    <Dialog
      open={isOpen}
      onClose={hasClose && !keepsTyped ? onClose : undefined}
      maxWidth={false}
      fullScreen={isPhone}
      PaperProps={{
        'aria-label': label,
        sx: isPhone
          ? { ...floatingPaperOf(colors), overflow: 'hidden' }
          : {
              ...floatingPaperOf(colors),
              width: DIALOG_WIDTH,
              maxWidth: 'calc(100% - 32px)',
              height: `min(${height}px, calc(100% - 32px))`,
              maxHeight: 'calc(100% - 32px)',
              margin: '16px',
              borderRadius: '14px',
              overflow: 'hidden',
              boxShadow: '0 12px 32px rgba(15, 23, 42, 0.18)',
            },
      }}
    >
      {shell}
    </Dialog>
  );
};
