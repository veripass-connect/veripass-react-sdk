import React, { createContext, useContext, useId } from 'react';
import { Box, CircularProgress, Dialog, IconButton } from '@mui/material';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';

import { floatingPaperOf } from '@components/auth/access/shared/access-theme';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { IN_PANEL } from '@constants/theme';

import { PART_STATES, VERIFICATION_LEVELS } from '../verification-flow';
import { TYPE_WEIGHTS, useCompactLook, lookOf } from '@constants/compact-look';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

export const VERIFICATION_FONT = 'Karla, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const VERIFICATION_TONES = Object.freeze({
  good: 'var(--veripass-ui-done-fg, #166534)',
  warn: 'var(--veripass-ui-warn-fg, #92400e)',
  bad: 'var(--veripass-ui-error-fg, #9f1239)',
});
export const VERIFICATION_NARROW = '@container veripass-verification (max-width: 520px)';
export const FRAME_KINDS = Object.freeze({ dialog: 'dialog', inline: 'inline', page: 'page' });

const RING_IDLE = 'var(--veripass-ui-border-strong, #d5dae2)';
const RING_ASKED = 'var(--veripass-ui-text-tertiary, #8a93a2)';
const RING_FAILED = 'var(--veripass-ui-danger-line, #e7b4bf)';
const FIGURE = 'var(--veripass-ui-border-strong, #c4cad4)';
const FIGURE_GROUND = 'var(--veripass-ui-bg-muted, #e9edf3)';
const RING_DESIGN_SIZE = 240;
const DIALOG_WIDTH = 560;
const DIALOG_HEIGHT = 660;
const PAGE_WIDTH = 480;
const WAVE_WIDTH = 360;
const WAVE_HEIGHT = 72;
const WAVE_REST = 6;
const TURNS = Object.freeze({ up: [0, -7], down: [0, 7], left: [-9, 0], right: [9, 0] });

const visuallyHidden = {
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

const rootStyleOf = (colors) => ({
  containerType: 'inline-size',
  containerName: 'veripass-verification',
  boxSizing: 'border-box',
  '--veripass-font': VERIFICATION_FONT,
  fontFamily: VERIFICATION_FONT,
  color: colors.ink,
  '& *, & *::before, & *::after': { boxSizing: 'border-box' },
});

const FrameContext = createContext({ kind: FRAME_KINDS.inline, onClose: null, titleId: undefined });

/** Where a screen of the family is drawn: in a dialog, in the flow of a page or as the whole page of a phone. */
export const useVerificationFrame = () => useContext(FrameContext);

/** The root of a piece drawn in the flow of a page: its font, its colours and the measure its content answers to. */
export const VerificationRoot = ({ children, colors, sx = null, ...props }) => (
  <Box className="veripass" sx={{ width: '100%', ...rootStyleOf(colors), ...sx }} {...props}>
    {children}
  </Box>
);

/** A screen drawn in the flow of a page, inside a card. */
export const VerificationInline = ({ children, colors }) => (
  <VerificationRoot colors={colors}>
    <Box sx={{ padding: '24px', border: `1px solid ${colors.hair}`, borderRadius: '12px', backgroundColor: colors.surface }}>
      <FrameContext.Provider value={{ kind: FRAME_KINDS.inline, onClose: null, titleId: undefined }}>
        {children}
      </FrameContext.Provider>
    </Box>
  </VerificationRoot>
);

/** A screen that is the whole page of a phone. */
export const VerificationPage = ({ children, colors }) => (
  <VerificationRoot
    colors={colors}
    sx={{ minHeight: '100dvh', display: 'flex', justifyContent: 'center', backgroundColor: colors.surface }}
  >
    <Box sx={{ width: '100%', maxWidth: PAGE_WIDTH, padding: '28px 24px', display: 'flex', flexDirection: 'column' }}>
      <FrameContext.Provider value={{ kind: FRAME_KINDS.page, onClose: null, titleId: undefined }}>
        {children}
      </FrameContext.Provider>
    </Box>
  </VerificationRoot>
);

/**
 * The dialog of the family. Its size does not change from one step to the next: what does not fit
 * scrolls inside. A click outside does not close it, so a capture is not lost by accident.
 */
export const VerificationDialog = ({
  isOpen,
  onClose,
  canClose = true,
  width = DIALOG_WIDTH,
  height = DIALOG_HEIGHT,
  colors,
  children,
}) => {
  const titleId = useId();
  const compactLook = useCompactLook();

  return (
    <Dialog
      open={isOpen}
      onClose={(event, reason) => {
        if (canClose && reason !== 'backdropClick') {
          onClose();
        }
      }}
      aria-labelledby={titleId}
      maxWidth={false}
      PaperProps={{
        className: 'veripass',
        sx: {
          width,
          maxWidth: 'calc(100% - 32px)',
          height,
          maxHeight: 'calc(100% - 32px)',
          margin: '16px',
          borderRadius: '14px',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.18)',
          ...rootStyleOf(colors),
          ...floatingPaperOf(colors),
          ...compactLook,
        },
      }}
    >
      <FrameContext.Provider value={{ kind: FRAME_KINDS.dialog, onClose: canClose ? onClose : null, titleId }}>
        {children}
      </FrameContext.Provider>
    </Dialog>
  );
};

/** A piece in the frame its host asked for: a dialog when `isOpen` says whether it is open, the flow of the page otherwise. */
export const VerificationShell = ({
  isOpen = null,
  onClose = null,
  canClose = true,
  width = undefined,
  height = undefined,
  colors,
  children,
}) =>
  isOpen === null || isOpen === undefined ? (
    <VerificationInline colors={colors}>{children}</VerificationInline>
  ) : (
    <VerificationDialog
      isOpen={isOpen}
      onClose={() => onClose?.()}
      canClose={canClose}
      width={width}
      height={height}
      colors={colors}
    >
      {children}
    </VerificationDialog>
  );

/** The four marks of the assistant. `current` counts from zero; the marks before it are done. */
export const VerificationSteps = ({ current, copy, colors }) => {
  const names = [copy.steps.data, copy.steps.document, copy.steps.face, copy.steps.result];

  return (
    <Box
      component="ol"
      aria-label={copy.common.progress}
      className="veripass-d-flex veripass-align-items-center"
      sx={{ listStyle: 'none', margin: 0, padding: 0, gap: '8px' }}
    >
      {names.map((name, index) => {
        const isDone = index < current;
        const isNow = index === current;
        const isLast = index === names.length - 1;

        return (
          <Box
            component="li"
            key={name}
            aria-current={isNow ? 'step' : undefined}
            className="veripass-d-flex veripass-align-items-center"
            sx={{ gap: '8px', flex: isLast ? 'none' : 1, minWidth: 0 }}
          >
            <Box
              component="span"
              aria-hidden="true"
              className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
              sx={{
                width: 22,
                height: 22,
                flex: 'none',
                borderRadius: '50%',
                fontSize: 12,
                fontWeight: TYPE_WEIGHTS.title,
                border: isDone || isNow ? 0 : `1px solid ${colors.line}`,
                backgroundColor: isDone || isNow ? colors.accent : colors.surface,
                color: isDone || isNow ? colors.accentForeground : colors.soft,
              }}
            >
              {isDone ? <CheckOutlinedIcon sx={{ fontSize: 14 }} /> : index + 1}
            </Box>
            <Box
              component="span"
              sx={{
                fontSize: 13,
                lineHeight: '18px',
                fontWeight: isNow ? TYPE_WEIGHTS.title : 400,
                color: isNow || isDone ? colors.ink : colors.soft,
                whiteSpace: 'nowrap',
                [VERIFICATION_NARROW]: isNow ? {} : visuallyHidden,
              }}
            >
              {name}
            </Box>
            {!isLast && (
              <Box
                component="span"
                aria-hidden="true"
                sx={{ flex: 1, minWidth: 12, height: '1px', backgroundColor: isDone ? colors.accent : colors.hair }}
              />
            )}
          </Box>
        );
      })}
    </Box>
  );
};

/**
 * One screen: its title, what it asks, its content and its actions at the bottom. In a dialog the
 * content scrolls and the actions stay in their place; on a narrow measure the actions stack, the
 * main one on top.
 */
export const VerificationPanel = ({ title, lead = '', progress = null, copy, colors, children, actions = null }) => {
  const frame = useVerificationFrame();
  const isDialog = frame.kind === FRAME_KINDS.dialog;
  const isPage = frame.kind === FRAME_KINDS.page;

  return (
    <Box
      className="veripass-d-flex veripass-flex-column"
      sx={{
        gap: '20px',
        padding: isDialog ? '24px' : 0,
        height: isDialog ? '100%' : 'auto',
        flex: isPage ? 1 : 'none',
        minHeight: 0,
      }}
    >
      <Box className="veripass-d-flex" sx={{ alignItems: 'flex-start', gap: '12px' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            component={frame.kind === FRAME_KINDS.inline ? 'h2' : 'h1'}
            id={frame.titleId}
            sx={{
              margin: 0,
              fontSize: isPage ? 22 : lookOf('heading', '20px'),
              lineHeight: isPage ? '28px' : lookOf('heading-line', '26px'),
              fontWeight: TYPE_WEIGHTS.title,
              color: colors.ink,
            }}
          >
            {title}
          </Box>
          {lead && (
            <Box
              component="p"
              sx={{ margin: '4px 0 0', fontSize: lookOf('text', '14px'), lineHeight: lookOf('line', '20px'), color: colors.soft }}
            >
              {lead}
            </Box>
          )}
        </Box>
        {frame.onClose && (
          <IconButton
            aria-label={copy.common.close}
            onClick={frame.onClose}
            sx={{ width: 36, height: 36, borderRadius: '8px', color: colors.soft, flex: 'none' }}
          >
            <CloseOutlinedIcon sx={{ fontSize: 18 }} />
          </IconButton>
        )}
      </Box>
      {progress !== null && <VerificationSteps current={progress} copy={copy} colors={colors} />}
      <Box
        className="veripass-d-flex veripass-flex-column"
        sx={{ flex: 1, minHeight: 0, gap: '16px', overflowY: isDialog ? 'auto' : 'visible' }}
      >
        {children}
      </Box>
      {actions && (
        <Box
          className="veripass-d-flex veripass-flex-wrap"
          sx={{
            justifyContent: 'flex-end',
            gap: '10px',
            ...(isPage ? { flexDirection: 'column-reverse', '& > *': { width: '100%', height: 46 } } : {}),
            [VERIFICATION_NARROW]: { flexDirection: 'column-reverse', '& > *': { width: '100%', height: 44 } },
          }}
        >
          {actions}
        </Box>
      )}
    </Box>
  );
};

/**
 * A button of a screen. Disabled, it keeps its place and says why: `why` is its tooltip and what a
 * screen reader hears with its name.
 */
export const VerificationAction = ({ why = '', disabled = false, children, ...props }) => {
  const whyId = useId();
  const isExplained = disabled && Boolean(why);

  return (
    <Box
      component="span"
      title={isExplained ? why : undefined}
      sx={{
        position: 'relative',
        display: 'inline-flex',
        flex: 'none',
        [VERIFICATION_NARROW]: { '& > button': { width: '100%', height: '100%' } },
      }}
    >
      <SecurityButton disabled={disabled} aria-describedby={isExplained ? whyId : undefined} {...props}>
        {children}
      </SecurityButton>
      {isExplained && (
        <Box component="span" id={whyId} sx={visuallyHidden}>
          {why}
        </Box>
      )}
    </Box>
  );
};

/** Content centred in its screen: a ring, a mark, a wave. */
export const VerificationCentered = ({ children, gap = 16 }) => (
  <Box
    className="veripass-d-flex veripass-flex-column veripass-align-items-center"
    sx={{ gap: `${gap}px`, textAlign: 'center', margin: 'auto 0' }}
  >
    {children}
  </Box>
);

const STATE_LOOKS = Object.freeze({
  [PART_STATES.done]: { icon: CheckCircleOutlinedIcon, color: VERIFICATION_TONES.good, label: 'stateDone' },
  [PART_STATES.todo]: { icon: ScheduleOutlinedIcon, color: VERIFICATION_TONES.warn, label: 'stateTodo' },
  [PART_STATES.unavailable]: { icon: BlockOutlinedIcon, color: null, label: 'stateUnavailable' },
});

/** Where a part stands, with its icon: ready, missing or not available. */
export const VerificationState = ({ state, copy, colors }) => {
  const look = STATE_LOOKS[state] || STATE_LOOKS[PART_STATES.todo];
  const Icon = look.icon;

  return (
    <Box
      component="span"
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '6px',
        flex: 'none',
        fontSize: 13,
        lineHeight: '18px',
        fontWeight: TYPE_WEIGHTS.strong,
        color: look.color || colors.soft,
      }}
    >
      <Icon aria-hidden="true" sx={{ fontSize: 16 }} />
      {copy.common[look.label]}
    </Box>
  );
};

/** A list of lines. Nothing separates one from the next but the space between them. */
export const VerificationLines = ({ children }) => (
  <Box
    component="ul"
    className="veripass-d-flex veripass-flex-column"
    sx={{ listStyle: 'none', margin: 0, padding: 0, gap: '8px' }}
  >
    {children}
  </Box>
);

/** One line: an icon, a title, what it means and, at its end, where it stands or what can be done with it. */
export const VerificationLine = ({ icon: Icon, title, summary = '', state = '', action = null, copy, colors, as = 'li' }) => (
  <Box
    component={as}
    className="veripass-d-flex veripass-align-items-center"
    sx={{
      gap: '12px',
      padding: '10px 12px',
      borderRadius: '8px',
      backgroundColor: colors.subtle,
      [IN_PANEL]: { gap: '14px', minHeight: 52, padding: '6px 0', backgroundColor: 'transparent' },
      [VERIFICATION_NARROW]: action ? { flexWrap: 'wrap' } : {},
    }}
  >
    <Box
      component="span"
      aria-hidden="true"
      className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
      sx={{
        width: 36,
        height: 36,
        flex: 'none',
        borderRadius: '8px',
        backgroundColor: colors.tint,
        color: colors.accent,
        [IN_PANEL]: { width: 20, height: 20, backgroundColor: 'transparent', color: colors.soft },
      }}
    >
      <Icon sx={{ fontSize: 18 }} />
    </Box>
    <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
      <Box
        component="span"
        sx={{
          fontSize: lookOf('text', '14px'),
          lineHeight: lookOf('line', '20px'),
          fontWeight: TYPE_WEIGHTS.strong,
          color: colors.ink,
        }}
      >
        {title}
      </Box>
      {summary && (
        <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {summary}
        </Box>
      )}
    </Box>
    {state && <VerificationState state={state} copy={copy} colors={colors} />}
    {action}
  </Box>
);

/** What a capture asks for right now. It is announced when it changes. */
export const VerificationAsk = ({ title, sub = '', colors }) => (
  <Box aria-live="polite" className="veripass-d-flex veripass-flex-column" sx={{ gap: '4px', textAlign: 'center' }}>
    <Box
      component="p"
      sx={{
        margin: 0,
        fontSize: lookOf('heading', '20px'),
        lineHeight: lookOf('heading-line', '26px'),
        fontWeight: TYPE_WEIGHTS.title,
        color: colors.ink,
      }}
    >
      {title}
    </Box>
    {sub && (
      <Box
        component="p"
        sx={{ margin: 0, fontSize: lookOf('text', '14px'), lineHeight: lookOf('line', '20px'), color: colors.soft }}
      >
        {sub}
      </Box>
    )}
  </Box>
);

/** A short sentence under a capture, with its icon: a hint, a warning or what went wrong. */
export const VerificationHelper = ({ tone = 'plain', icon: Icon = null, children, colors, role = 'status' }) => (
  <Box
    role={role}
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      gap: '6px',
      fontSize: lookOf('text', '14px'),
      lineHeight: lookOf('line', '20px'),
      textAlign: 'center',
      color: VERIFICATION_TONES[tone] || colors.soft,
    }}
  >
    {Icon && <Icon aria-hidden="true" sx={{ fontSize: 16, flex: 'none' }} />}
    <span>{children}</span>
  </Box>
);

export const VerificationSmall = ({ children, colors, align = 'left' }) => (
  <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft, textAlign: align }}>
    {children}
  </Box>
);

/** Something that is happening, with the sentence that says what. */
export const VerificationWaiting = ({ label, colors }) => (
  <Box
    role="status"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{ gap: '10px', fontSize: lookOf('text', '14px'), lineHeight: lookOf('line', '20px'), color: colors.soft }}
  >
    <CircularProgress size={18} thickness={5} sx={{ color: colors.accent, flex: 'none' }} />
    <span>{label}</span>
  </Box>
);

/** What was read of a document, in two columns that become one on a narrow measure. */
export const VerificationFacts = ({ items, colors }) => (
  <Box
    component="dl"
    sx={{
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '16px 20px',
      margin: 0,
      [VERIFICATION_NARROW]: { gridTemplateColumns: '1fr' },
    }}
  >
    {items.map((item) => (
      <Box key={item.label} sx={{ minWidth: 0 }}>
        <Box component="dt" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {item.label}
        </Box>
        <Box
          component="dd"
          sx={{
            margin: 0,
            fontSize: lookOf('text', '15px'),
            lineHeight: lookOf('line', '22px'),
            fontWeight: TYPE_WEIGHTS.strong,
            color: colors.ink,
          }}
        >
          {item.value}
        </Box>
      </Box>
    ))}
  </Box>
);

const SEAL_LOOKS = Object.freeze({
  [VERIFICATION_LEVELS.verified]: { icon: VerifiedUserOutlinedIcon, color: VERIFICATION_TONES.good, label: 'sealVerified' },
  [VERIFICATION_LEVELS.basic]: { icon: InfoOutlinedIcon, color: VERIFICATION_TONES.warn, label: 'sealBasic' },
  [VERIFICATION_LEVELS.unverified]: { icon: BlockOutlinedIcon, color: null, label: 'sealUnverified' },
});

/** The level of a person in one line of a list: an icon and two or three words, without a background. */
export const VerificationSeal = ({ level, label = '', copy, colors, className = '' }) => {
  const look = SEAL_LOOKS[level] || SEAL_LOOKS[VERIFICATION_LEVELS.unverified];
  const Icon = look.icon;

  return (
    <Box
      component="span"
      className={['veripass-d-inline-flex veripass-align-items-center', className].filter(Boolean).join(' ')}
      sx={{
        gap: '6px',
        '--veripass-font': VERIFICATION_FONT,
        fontFamily: VERIFICATION_FONT,
        fontSize: 13,
        lineHeight: '18px',
        fontWeight: TYPE_WEIGHTS.strong,
        whiteSpace: 'nowrap',
        color: look.color || colors.soft,
      }}
    >
      <Icon aria-hidden="true" sx={{ fontSize: 16 }} />
      {label || copy.status[look.label]}
    </Box>
  );
};

const shouldersOf = (half, scale) => {
  const top = half + 44 * scale;
  const reach = 52 * scale;

  return `M${half - reach} ${half + 96 * scale}C${half - reach} ${top + 8 * scale} ${half - 24 * scale} ${top} ${half} ${top}C${
    half + 24 * scale
  } ${top} ${half + reach} ${top + 8 * scale} ${half + reach} ${half + 96 * scale}Z`;
};

/**
 * The ring of marks around a face. `marks` comes from `ringMarksOf`. With `videoRef` the camera is
 * shown inside the oval, mirrored as in a mirror; without an image a figure stands in its place and
 * leans to the side that is asked.
 */
export const FaceRing = ({
  marks,
  size = RING_DESIGN_SIZE,
  turn = '',
  isDone = false,
  isFailed = false,
  hasVideo = false,
  videoRef = null,
  label,
  videoLabel = '',
  colors,
}) => {
  const half = size / 2;
  const scale = size / RING_DESIGN_SIZE;
  const ovalX = half - 44;
  const ovalY = half - 32;
  const [shiftX, shiftY] = TURNS[turn] || [0, 0];
  const clipId = useId();
  const colorOf = (mark) => {
    if (isFailed) {
      return RING_FAILED;
    }

    if (mark.isFilled) {
      return 'currentColor';
    }

    return mark.isAsked ? RING_ASKED : RING_IDLE;
  };
  const lineOf = (mark) => {
    const radians = (mark.angle * Math.PI) / 180;
    const inner = half - 22;
    const outer = mark.isFilled || mark.isAsked ? half - 8 : half - 12;

    return {
      x1: half + inner * Math.cos(radians),
      y1: half + inner * Math.sin(radians),
      x2: half + outer * Math.cos(radians),
      y2: half + outer * Math.sin(radians),
    };
  };

  return (
    <Box sx={{ position: 'relative', width: size, height: size, flex: 'none', color: colors.accent, maxWidth: '100%' }}>
      {videoRef && (
        <Box
          component="video"
          ref={videoRef}
          playsInline
          muted
          aria-label={videoLabel}
          sx={{
            position: 'absolute',
            left: half - ovalX,
            top: half - ovalY,
            width: ovalX * 2,
            height: ovalY * 2,
            objectFit: 'cover',
            clipPath: 'ellipse(50% 50% at 50% 50%)',
            transform: 'scaleX(-1)',
            visibility: hasVideo && !isDone ? 'visible' : 'hidden',
          }}
        />
      )}
      <svg
        role="img"
        aria-label={label}
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        {!hasVideo && !isDone && (
          <>
            <clipPath id={clipId}>
              <ellipse cx={half} cy={half} rx={ovalX} ry={ovalY} />
            </clipPath>
            <ellipse cx={half} cy={half} rx={ovalX} ry={ovalY} fill={FIGURE_GROUND} />
            <g clipPath={`url(#${clipId})`} fill={FIGURE}>
              <path d={shouldersOf(half, scale)} />
              <ellipse cx={half + shiftX * scale} cy={half - 8 * scale + shiftY * scale} rx={30 * scale} ry={37 * scale} />
            </g>
          </>
        )}
        {marks.map((mark) => (
          <line
            key={mark.index}
            {...lineOf(mark)}
            stroke={colorOf(mark)}
            strokeWidth={mark.isFilled && !isFailed ? 3 : 2.4}
            strokeLinecap="round"
          />
        ))}
        {isDone && (
          <>
            <circle cx={half} cy={half} r={26} fill="currentColor" />
            <path
              d={`M${half - 11} ${half + 1}l7 7 15 -15`}
              fill="none"
              stroke={colors.accentForeground}
              strokeWidth={3.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </svg>
    </Box>
  );
};

/**
 * The frame a document is photographed in: empty with a card drawn in its place, with the camera,
 * or with the picture that was taken.
 */
export const DocumentFrame = ({ image = '', videoRef = null, isLive = false, label, colors, width = 320 }) => (
  <Box
    role="img"
    aria-label={label}
    sx={{
      position: 'relative',
      width: '100%',
      maxWidth: width,
      aspectRatio: '320 / 200',
      flex: 'none',
      borderRadius: '10px',
      overflow: 'hidden',
      backgroundColor: colors.tint,
      color: colors.accent,
    }}
  >
    {videoRef && (
      <Box
        component="video"
        ref={videoRef}
        playsInline
        muted
        sx={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          visibility: isLive ? 'visible' : 'hidden',
        }}
      />
    )}
    {image && !isLive && (
      <Box
        component="img"
        src={image}
        alt=""
        sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
      />
    )}
    <svg viewBox="0 0 320 200" width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {!image && !isLive && (
        <>
          <rect x="70" y="52" width="180" height="96" rx="8" fill="var(--veripass-ui-bg-surface, #ffffff)" stroke={FIGURE} />
          <rect x="84" y="68" width="44" height="54" rx="4" fill={FIGURE} />
          <rect x="140" y="72" width="92" height="8" rx="4" fill={FIGURE} />
          <rect x="140" y="90" width="70" height="8" rx="4" fill={FIGURE} />
          <rect x="140" y="108" width="80" height="8" rx="4" fill={FIGURE} />
        </>
      )}
      <path
        d="M16 44V26a10 10 0 0 1 10-10h18M276 16h18a10 10 0 0 1 10 10v18M304 156v18a10 10 0 0 1-10 10h-18M44 184H26a10 10 0 0 1-10-10v-18"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  </Box>
);

/** A side of a document already photographed, small, with its name under it. */
export const DocumentThumb = ({ image, caption, colors }) => (
  <Box
    component="figure"
    className="veripass-d-flex veripass-flex-column veripass-align-items-center"
    sx={{ margin: 0, gap: '6px' }}
  >
    <Box
      component="img"
      src={image}
      alt=""
      sx={{
        width: 96,
        height: 60,
        objectFit: 'cover',
        borderRadius: '6px',
        border: `1px solid ${colors.hair}`,
        backgroundColor: colors.tint,
      }}
    />
    <Box
      component="figcaption"
      className="veripass-d-flex veripass-align-items-center"
      sx={{ gap: '4px', fontSize: 13, lineHeight: '18px', color: colors.soft }}
    >
      <CheckCircleOutlinedIcon aria-hidden="true" sx={{ fontSize: 14, color: VERIFICATION_TONES.good }} />
      {caption}
    </Box>
  </Box>
);

/** The wave of a voice. `bars` comes from `waveBarsOf`: what was heard stands up, the rest stays as dots. */
export const VoiceWave = ({ bars, label, colors }) => {
  const step = WAVE_WIDTH / bars.length;

  return (
    <Box sx={{ width: '100%', maxWidth: WAVE_WIDTH, color: colors.accent }}>
      <svg role="img" aria-label={label} viewBox={`0 0 ${WAVE_WIDTH} ${WAVE_HEIGHT}`} width="100%">
        {bars.map((level, index) => {
          const isHeard = typeof level === 'number';
          const height = isHeard ? Math.max(WAVE_REST, level * (WAVE_HEIGHT - 8)) : WAVE_REST;

          return (
            <rect
              key={index}
              x={index * step + step / 2 - 2}
              y={(WAVE_HEIGHT - height) / 2}
              width={4}
              height={height}
              rx={2}
              fill={isHeard ? 'currentColor' : RING_IDLE}
            />
          );
        })}
      </svg>
    </Box>
  );
};
