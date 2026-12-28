import React, { useCallback, useEffect, useState } from 'react';
import { Box } from '@mui/material';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import CheckIcon from '@mui/icons-material/Check';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';

import { ACCESS_TONES } from '@components/auth/access/shared/access-theme';
import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityButton, SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { IN_PANEL, PANEL_BLOCK_TITLE_SX } from '@constants/theme';
import { useAuth } from '@hooks/useAuth.hook';

import { VeripassPersonVerification } from '../VeripassPersonVerification.component';
import { PART_ICONS, PersonVerificationParts, partSummaryOf } from '../assistant/PersonVerificationViews.component';
import {
  VERIFICATION_NARROW,
  VerificationAction,
  VerificationLine,
  VerificationLines,
  VerificationRoot,
  VerificationSeal,
  VerificationWaiting,
} from '../shared/elements/VeripassVerificationElements.component';
import { useVerificationEvents, useVerificationLook } from '../shared/useVerificationBase.hook';
import {
  ASSURANCE_LEVELS,
  LOAD_STATES,
  PART_STATES,
  VERIFICATION_EVENTS,
  VERIFICATION_LEVELS,
  VERIFICATION_PARTS,
  isSamePerson,
  levelOfEntity,
  longDayOf,
} from '../shared/verification-flow';
import { usePersonVerificationRequests } from './usePersonVerificationRequests.hook';
import { usePersonVerificationStatus } from './usePersonVerificationStatus.hook';
import { TYPE_WEIGHTS } from '@constants/compact-look';

const LEVEL_LOOKS = Object.freeze({
  [VERIFICATION_LEVELS.unverified]: { title: 'unverifiedTitle', lead: 'unverifiedLead' },
  [VERIFICATION_LEVELS.basic]: { title: 'unverifiedTitle', lead: 'basicLead' },
  [VERIFICATION_LEVELS.verified]: { title: 'verifiedTitle', lead: 'verifiedLead' },
});

const HALFWAY_LEADS = Object.freeze({
  [VERIFICATION_PARTS.data]: 'bannerHalfwayData',
  [VERIFICATION_PARTS.document]: 'bannerHalfwayDocument',
  [VERIFICATION_PARTS.face]: 'bannerHalfwayFace',
});

export const BANNER_KINDS = Object.freeze({ unverified: 'unverified', halfway: 'halfway', verified: 'verified', none: '' });

/** Which notice a verification deserves. One that reached all it can here asks for nothing. */
export function bannerKindOf(record) {
  if (record.isVerified) {
    return BANNER_KINDS.verified;
  }

  if (record.isHalfway) {
    return record.pendingPart ? BANNER_KINDS.halfway : BANNER_KINDS.none;
  }

  return BANNER_KINDS.unverified;
}

/**
 * The verification of the signed-in person and the assistant that changes it, for the pieces that
 * show a level and open the assistant from it.
 */
function usePersonVerificationEntry({ services, apiKey, environment }) {
  const record = usePersonVerificationStatus({ services, apiKey, environment });
  const [isOpen, setIsOpen] = useState(false);
  const { reload } = record;

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => {
    setIsOpen(false);
    reload();
  }, [reload]);

  return { record, isOpen, open, close };
}

const Assistant = ({ entry, ui, locale, assistant }) => (
  <VeripassPersonVerification {...assistant} ui={ui} locale={locale} isOpen={entry.isOpen} onClose={entry.close} />
);

const verifiedLeadOf = ({ status, copy, locale, dated, plain }) => {
  const day = longDayOf(status?.decidedAt, locale);

  return day ? fill(copy.status[dated], { day }) : copy.status[plain];
};

const ASSURANCE_ORDER = [ASSURANCE_LEVELS.basic, ASSURANCE_LEVELS.substantial, ASSURANCE_LEVELS.high];
const VERIFIED_PARTS = [VERIFICATION_PARTS.document, VERIFICATION_PARTS.face];

/**
 * The level of trust as a bar of three: basic, substantial and high. Before the person is verified
 * the bar is empty and says so.
 */
export const PersonVerificationAssurance = ({ level, copy, colors }) => {
  const reached = ASSURANCE_ORDER.indexOf(level);
  const value = reached < 0 ? copy.status.unverifiedTitle : copy.status.assurance[level];

  return (
    <Box
      sx={{
        padding: '16px 18px',
        borderRadius: '16px',
        backgroundColor: colors.subtle,
        [IN_PANEL]: { maxWidth: 480, padding: 0, borderRadius: 0, backgroundColor: 'transparent' },
      }}
    >
      <Box className="veripass-d-flex veripass-justify-content-between veripass-align-items-baseline" sx={{ gap: '12px' }}>
        <Box component="span" sx={{ fontSize: 13, fontWeight: TYPE_WEIGHTS.strong, color: colors.ink }}>
          {copy.status.assuranceTitle}
        </Box>
        <Box
          component="span"
          sx={{ fontSize: 13, fontWeight: TYPE_WEIGHTS.title, color: reached < 0 ? colors.soft : ACCESS_TONES.done.foreground }}
        >
          {value}
        </Box>
      </Box>
      <Box
        role="meter"
        aria-label={copy.status.assuranceTitle}
        aria-valuemin={0}
        aria-valuemax={ASSURANCE_ORDER.length}
        aria-valuenow={reached + 1}
        aria-valuetext={value}
        className="veripass-d-flex"
        sx={{ gap: '4px', marginTop: '10px' }}
      >
        {ASSURANCE_ORDER.map((name, index) => (
          <Box
            key={name}
            sx={{
              flex: 1,
              height: '5px',
              borderRadius: '999px',
              backgroundColor: index <= reached ? ACCESS_TONES.done.foreground : colors.hair,
            }}
          />
        ))}
      </Box>
      <Box
        aria-hidden="true"
        className="veripass-d-flex veripass-justify-content-between"
        sx={{ marginTop: '6px', fontSize: 11, color: colors.soft }}
      >
        {ASSURANCE_ORDER.map((name) => (
          <span key={name}>{copy.status.assurance[name]}</span>
        ))}
      </Box>
    </Box>
  );
};

const CardMark = ({ isVerified, colors }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      width: 34,
      height: 34,
      flex: 'none',
      borderRadius: '50%',
      backgroundColor: isVerified ? ACCESS_TONES.done.foreground : colors.subtle,
      color: isVerified ? colors.surface : colors.soft,
    }}
  >
    {isVerified ? <CheckIcon sx={{ fontSize: 19 }} /> : <BadgeOutlinedIcon sx={{ fontSize: 18 }} />}
  </Box>
);

/**
 * The card of a level: the level of trust, what holds it up, what is missing and the step that
 * follows. Once verified, the lines are the document, the face and the second step, which is what
 * raises the level to high. `record` is what `usePersonVerificationStatus` answers.
 * `onSecondFactor`, when the host has a place to turn on the second step, becomes the button of a
 * verified person who still has none.
 */
export const PersonVerificationCardView = ({ record, copy, colors, locale = 'en', onOpen = null, onSecondFactor = null }) => {
  const look = LEVEL_LOOKS[record.level] || LEVEL_LOOKS[VERIFICATION_LEVELS.unverified];
  const lead = record.isVerified
    ? verifiedLeadOf({ status: record.status, copy, locale, dated: 'verifiedLead', plain: 'verifiedLeadPlain' })
    : copy.status[look.lead];
  const actionLabel = record.isHalfway ? copy.status.resume : copy.status.verify;
  const asksSecondFactor = record.isVerified && !record.hasSecondFactor && onSecondFactor;

  return (
    <Box
      className="veripass-d-flex veripass-flex-column"
      sx={{
        gap: '16px',
        padding: '20px',
        border: `1px solid ${colors.hair}`,
        borderRadius: '24px',
        backgroundColor: colors.surface,
        [IN_PANEL]: { gap: '24px', padding: 0, border: 0, borderRadius: 0, backgroundColor: 'transparent' },
      }}
    >
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '10px' }}>
        <CardMark isVerified={record.isVerified} colors={colors} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            component="h3"
            sx={{
              margin: 0,
              fontSize: 18,
              lineHeight: '24px',
              fontWeight: TYPE_WEIGHTS.strong,
              color: colors.ink,
              [IN_PANEL]: PANEL_BLOCK_TITLE_SX,
            }}
          >
            {copy.status[look.title]}
          </Box>
          <Box
            component="p"
            sx={{
              margin: 0,
              fontSize: 12.5,
              lineHeight: '18px',
              color: colors.soft,
              [IN_PANEL]: { fontSize: 13, lineHeight: '18px' },
            }}
          >
            {lead}
          </Box>
        </Box>
      </Box>
      <PersonVerificationAssurance level={record.isVerified ? record.assuranceLevel : ''} copy={copy} colors={colors} />
      {record.isVerified ? (
        <VerificationLines>
          {VERIFIED_PARTS.map((part) => (
            <VerificationLine
              key={part}
              icon={PART_ICONS[part]}
              title={copy.parts[part].title}
              summary={partSummaryOf({ part, state: record.parts[part], level: record.level, copy })}
              state={record.parts[part]}
              copy={copy}
              colors={colors}
            />
          ))}
          <VerificationLine
            icon={ShieldOutlinedIcon}
            title={copy.status.secondFactorTitle}
            summary={record.hasSecondFactor ? copy.status.secondFactorOn : copy.status.secondFactorOff}
            state={record.hasSecondFactor ? PART_STATES.done : PART_STATES.todo}
            copy={copy}
            colors={colors}
          />
        </VerificationLines>
      ) : (
        <PersonVerificationParts parts={record.parts} level={record.level} copy={copy} colors={colors} />
      )}
      {asksSecondFactor && (
        <Box className="veripass-d-flex">
          <SecurityButton colors={colors} onClick={onSecondFactor}>
            {copy.status.secondFactorTurnOn}
          </SecurityButton>
        </Box>
      )}
      {onOpen && !asksSecondFactor && (
        <Box className="veripass-d-flex">
          <SecurityButton kind={record.isVerified ? 'plain' : 'main'} colors={colors} onClick={onOpen}>
            {record.isVerified ? copy.status.detail : actionLabel}
          </SecurityButton>
        </Box>
      )}
    </Box>
  );
};

/**
 * A notice at the top of a page: an icon, a title, a sentence and, at its end, what can be done.
 * `tone` is `warn`, `done` or '' for a notice without a background.
 */
export const PersonVerificationNotice = ({ tone = '', icon: Icon, title, lead = '', action = null, colors }) => {
  const palette = ACCESS_TONES[tone] || null;
  const ink = palette?.foreground || colors.ink;

  return (
    <Box
      role="status"
      className="veripass-d-flex veripass-align-items-center"
      sx={{
        gap: '12px',
        padding: '12px 16px',
        borderRadius: '10px',
        backgroundColor: palette?.background || 'transparent',
        [VERIFICATION_NARROW]: action ? { flexWrap: 'wrap' } : {},
      }}
    >
      <Icon aria-hidden="true" sx={{ fontSize: 20, flex: 'none', color: ink }} />
      <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
        <Box component="span" sx={{ fontSize: 14, lineHeight: '20px', fontWeight: TYPE_WEIGHTS.title, color: ink }}>
          {title}
        </Box>
        {lead && (
          <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: palette ? ink : colors.soft }}>
            {lead}
          </Box>
        )}
      </Box>
      {action}
    </Box>
  );
};

/** The notice a verification deserves. `record` is what `usePersonVerificationStatus` answers. */
export const PersonVerificationBannerView = ({ record, organization = '', copy, colors, locale = 'en', onOpen = null }) => {
  const kind = bannerKindOf(record);
  const texts = copy.status;
  const buttonOf = (label) =>
    onOpen && (
      <SecurityButton colors={colors} onClick={onOpen}>
        {label}
      </SecurityButton>
    );
  const notices = {
    [BANNER_KINDS.unverified]: {
      tone: 'warn',
      icon: InfoOutlinedIcon,
      title: texts.bannerUnverifiedTitle,
      lead: organization ? fill(texts.bannerUnverifiedLead, { organization }) : texts.bannerUnverifiedLeadPlain,
      action: buttonOf(texts.verify),
    },
    [BANNER_KINDS.halfway]: {
      tone: '',
      icon: ScheduleOutlinedIcon,
      title: texts.bannerHalfwayTitle,
      lead: texts[HALFWAY_LEADS[record.pendingPart]],
      action: buttonOf(texts.bannerContinue),
    },
    [BANNER_KINDS.verified]: {
      tone: 'done',
      icon: VerifiedUserOutlinedIcon,
      title: texts.bannerVerifiedTitle,
      lead: verifiedLeadOf({ status: record.status, copy, locale, dated: 'bannerVerifiedLead', plain: '' }),
      action: null,
    },
  };
  const notice = notices[kind];

  return notice ? <PersonVerificationNotice {...notice} colors={colors} /> : null;
};

/**
 * What organizations asked of the person, one notice each: who asks, that the person decides and
 * what the organization will see. "Not now" puts a request away. `requests` is what
 * `usePersonVerificationRequests` answers.
 */
export const PersonVerificationRequestsView = ({ requests, copy, colors, onDismiss }) => {
  const texts = copy.status;

  if (!requests.requests.length) {
    return null;
  }

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
      {requests.requests.map((request) => {
        const { name } = request.organization;

        return (
          <PersonVerificationNotice
            key={request.id}
            tone="info"
            icon={ApartmentOutlinedIcon}
            title={name ? fill(texts.requestTitle, { organization: name }) : texts.requestTitlePlain}
            lead={requests.failedId === request.id ? texts.requestNotDismissed : texts.requestLead}
            colors={colors}
            action={
              <SecurityButton
                colors={colors}
                isBusy={requests.busyId === request.id}
                disabled={Boolean(requests.busyId) && requests.busyId !== request.id}
                aria-label={name ? fill(texts.requestDismissOf, { organization: name }) : undefined}
                onClick={() => onDismiss(request)}
              >
                {texts.requestDismiss}
              </SecurityButton>
            }
          />
        );
      })}
    </Box>
  );
};

/**
 * The level of the signed-in person as a card: what there is, what is missing and a button that
 * opens the assistant on the step that follows. Above it, what organizations asked of the person,
 * until they verify or put it away.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {boolean} [props.hidesRequests=false] Leaves out what organizations asked of the person.
 * @param {Function} [props.onSecondFactor] Where the host turns on the second step; a verified person without one gets it as the button.
 * Every other prop goes to the assistant it opens (`continueUrl`, `media`, `poseDetector`, `onEvent`, `onFinished`…).
 */
export const VeripassPersonVerificationCard = ({
  ui = null,
  locale = 'en',
  hidesRequests = false,
  onSecondFactor = null,
  ...assistant
}) => {
  const { copy, colors } = useVerificationLook({ ui, locale });
  const entry = usePersonVerificationEntry(assistant);
  const requests = usePersonVerificationRequests(assistant);
  const emit = useVerificationEvents(assistant.onEvent);
  const { record } = entry;
  const { reload: reloadRequests } = requests;
  const showsRequests = !hidesRequests && record.state === LOAD_STATES.ready && !record.isVerified;
  const dismiss = async (request) => {
    if (await requests.dismiss(request.id)) {
      emit(VERIFICATION_EVENTS.requestDismissed, { id: request.id, organization_id: request.organization.id });
    }
  };

  useEffect(() => {
    if (record.isVerified) {
      reloadRequests();
    }
  }, [record.isVerified, reloadRequests]);

  return (
    <VerificationRoot colors={colors} sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {showsRequests && <PersonVerificationRequestsView requests={requests} copy={copy} colors={colors} onDismiss={dismiss} />}
      {record.state === LOAD_STATES.loading && <VerificationWaiting label={copy.common.loading} colors={colors} />}
      {record.state === LOAD_STATES.failed && (
        <SecurityFailure
          message={copy.common.loadFailed}
          retryLabel={copy.common.retry}
          onRetry={record.reload}
          colors={colors}
        />
      )}
      {record.state === LOAD_STATES.ready && (
        <PersonVerificationCardView
          record={record}
          copy={copy}
          colors={colors}
          locale={locale}
          onOpen={entry.open}
          onSecondFactor={onSecondFactor}
        />
      )}
      <Assistant entry={entry} ui={ui} locale={locale} assistant={assistant} />
    </VerificationRoot>
  );
};

/**
 * The notice for the top of a page of a product: not verified, halfway or verified. It draws
 * nothing while it loads, when it could not load and when there is nothing left to ask here.
 *
 * @component
 * @param {Object} props
 * @param {string} [props.organization] Who asks for the verification, named in the notice.
 * @param {boolean} [props.hidesVerified=false] Draws nothing once the person is verified.
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * Every other prop goes to the assistant it opens, as in `VeripassPersonVerificationCard`.
 */
export const VeripassPersonVerificationBanner = ({
  organization = '',
  hidesVerified = false,
  ui = null,
  locale = 'en',
  ...assistant
}) => {
  const { copy, colors } = useVerificationLook({ ui, locale });
  const entry = usePersonVerificationEntry(assistant);
  const { record } = entry;
  const isHidden = record.state !== LOAD_STATES.ready || (hidesVerified && record.isVerified);

  if (isHidden) {
    return null;
  }

  return (
    <VerificationRoot colors={colors}>
      <PersonVerificationBannerView
        record={record}
        organization={organization}
        copy={copy}
        colors={colors}
        locale={locale}
        onOpen={entry.open}
      />
      <Assistant entry={entry} ui={ui} locale={locale} assistant={assistant} />
    </VerificationRoot>
  );
};

/**
 * The button on its own: "Verify my identity", "Continue the verification" or, once verified, the
 * seal. While it loads it keeps its place, disabled.
 *
 * @component
 * @param {Object} props
 * @param {boolean} [props.disabled=false] Keeps the button in its place without letting it open.
 * @param {string} [props.why] Why it is disabled, said in its tooltip and to a screen reader.
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * Every other prop goes to the assistant it opens, as in `VeripassPersonVerificationCard`.
 */
export const VeripassPersonVerificationButton = ({ disabled = false, why = '', ui = null, locale = 'en', ...assistant }) => {
  const { copy, colors } = useVerificationLook({ ui, locale });
  const entry = usePersonVerificationEntry(assistant);
  const { record } = entry;
  const isLoading = record.state === LOAD_STATES.loading;
  const shield = <VerifiedUserOutlinedIcon sx={{ fontSize: 16 }} />;

  return (
    <VerificationRoot colors={colors} sx={{ width: 'auto', display: 'inline-flex', containerType: 'normal' }}>
      {record.isVerified ? (
        <VerificationSeal level={VERIFICATION_LEVELS.verified} copy={copy} colors={colors} />
      ) : (
        <VerificationAction
          kind={record.isHalfway ? 'plain' : 'main'}
          lead={shield}
          colors={colors}
          onClick={entry.open}
          isBusy={isLoading}
          disabled={disabled}
          why={why}
        >
          {record.isHalfway ? copy.status.resume : copy.status.verify}
        </VerificationAction>
      )}
      <Assistant entry={entry} ui={ui} locale={locale} assistant={assistant} />
    </VerificationRoot>
  );
};

/**
 * The level of a person in a line of a list: an icon and two or three words, without a background.
 * It asks nothing: the level comes from `level` or from the record of the person (`entity`).
 *
 * @component
 * @param {Object} props
 * @param {string} [props.level] `unverified`, `basic` or `verified`.
 * @param {Object} [props.entity] A record of a person: its `verification_level`, or its old `is_verified`, is read.
 * @param {string} [props.label] Replaces the words of the seal.
 * @param {string} [props.className] Classes of the host.
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 */
export const VeripassPersonVerificationSeal = ({
  level = '',
  entity = null,
  label = '',
  className = '',
  ui = null,
  locale = 'en',
}) => {
  const { copy, colors } = useVerificationLook({ ui, locale });

  return (
    <VerificationSeal level={level || levelOfEntity(entity)} label={label} copy={copy} colors={colors} className={className} />
  );
};

const RECORD_LOOKS = Object.freeze({
  [VERIFICATION_LEVELS.verified]: {
    tone: 'done',
    icon: VerifiedUserOutlinedIcon,
    title: 'recordVerifiedTitle',
    lead: 'recordVerifiedLead',
  },
  [VERIFICATION_LEVELS.basic]: { tone: '', icon: InfoOutlinedIcon, title: 'recordBasicTitle', lead: 'recordBasicLead' },
  [VERIFICATION_LEVELS.unverified]: {
    tone: 'warn',
    icon: InfoOutlinedIcon,
    title: 'recordUnverifiedTitle',
    lead: 'recordUnverifiedLead',
  },
});

/**
 * The level a record of a host says somebody has, as a notice on their profile. It asks nothing.
 * Its button opens the assistant only when the record is the signed-in person: nobody verifies
 * the identity of somebody else. For anybody else it keeps its place, disabled, and says why.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.entity] A record of a person: its `verification_level`, or its old `is_verified`, is read.
 * @param {string} [props.level] `unverified`, `basic` or `verified`. It wins over the record.
 * @param {Object} [props.sx] Styles of the host for the root.
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * Every other prop goes to the assistant it opens, as in `VeripassPersonVerificationCard`.
 */
export const VeripassPersonVerificationRecord = ({
  entity = null,
  level = '',
  sx = null,
  ui = null,
  locale = 'en',
  ...assistant
}) => {
  const { copy, colors } = useVerificationLook({ ui, locale });
  const [isOpen, setIsOpen] = useState(false);
  const session = useAuth();
  const shown = level || levelOfEntity(entity);
  const look = RECORD_LOOKS[shown] || RECORD_LOOKS[VERIFICATION_LEVELS.unverified];
  const action = shown !== VERIFICATION_LEVELS.verified && (
    <VerificationAction
      colors={colors}
      onClick={() => setIsOpen(true)}
      disabled={!isSamePerson(entity, session?.user)}
      why={copy.status.otherPerson}
    >
      {shown === VERIFICATION_LEVELS.basic ? copy.status.resume : copy.status.verify}
    </VerificationAction>
  );

  return (
    <VerificationRoot colors={colors} sx={sx}>
      <PersonVerificationNotice
        tone={look.tone}
        icon={look.icon}
        title={copy.status[look.title]}
        lead={copy.status[look.lead]}
        action={action}
        colors={colors}
      />
      <VeripassPersonVerification {...assistant} ui={ui} locale={locale} isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </VerificationRoot>
  );
};
