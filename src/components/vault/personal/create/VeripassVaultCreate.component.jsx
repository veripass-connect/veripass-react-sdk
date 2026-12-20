import React, { useMemo, useState } from 'react';
import { Box } from '@mui/material';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PinOutlinedIcon from '@mui/icons-material/PinOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import {
  AccessCheckbox,
  AccessLink,
  AccessNotice,
  AccessRow,
  AccessRules,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { PeopleButton } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import {
  PHRASE_RULES,
  RECOVERY_KIT_FILE_NAME,
  STRENGTH_LEVELS,
  estimateStrength,
  isPhraseAccepted,
  lastGroupOf,
  maskedRecoveryKeyOf,
  newRecoveryKey,
  recoveryKitPdfOf,
  suggestPhrase,
} from '@/utils/vault-crypto';

import {
  VaultCard,
  VaultCentre,
  VaultDanger,
  VaultField,
  VaultKeyBox,
  VaultSpinner,
  VaultStepLine,
  VaultStrength,
  VaultText,
  VaultTitle,
  saveFile,
  useVaultClipboard,
} from '../../shared/elements/VeripassVaultElements.component';
import { dayText, timeText } from '../../shared/vault-flow';

export const CREATE_STEPS = Object.freeze({
  intro: 'intro',
  phrase: 'phrase',
  kit: 'kit',
  confirm: 'confirm',
  creating: 'creating',
});

const INTRO_ICONS = [KeyOutlinedIcon, PinOutlinedIcon, LockOutlinedIcon];

const Tile = ({ icon: Icon, colors, size = 36 }) => (
  <Box
    component="span"
    aria-hidden="true"
    className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
    sx={{
      width: size,
      height: size,
      borderRadius: size > 40 ? '12px' : '8px',
      backgroundColor: colors.tint,
      color: colors.accent,
      flex: 'none',
    }}
  >
    <Icon sx={{ fontSize: size > 40 ? 24 : 18 }} />
  </Box>
);

/** What the phrase step says about a phrase: its level, the hint and each rule. */
export function phraseReadingOf({ phrase, personal, copy }) {
  const estimate = estimateStrength(phrase, { personal });
  const hint = !phrase
    ? ''
    : estimate.level <= STRENGTH_LEVELS.weak
      ? copy.phrase.guessable
      : fill(estimate.words > 1 ? copy.phrase.shape : copy.phrase.shapeOneWord, {
          words: estimate.words,
          length: estimate.length,
        });

  return {
    estimate,
    label: copy.phrase.levels[estimate.level] || '',
    hint,
    rules: Object.values(PHRASE_RULES).map((rule) => ({
      text: copy.phrase.rules[rule],
      isMet: Boolean(phrase) && estimate.rules[rule],
    })),
    isAccepted: isPhraseAccepted(estimate),
  };
}

/** The step of the master phrase: written twice, with its strength computed here. */
export const VaultPhraseStep = ({ copy, colors, locale, personal, stepLabel, onContinue, initial = '' }) => {
  const [phrase, setPhrase] = useState(initial);
  const [repeat, setRepeat] = useState(initial);
  const [isShown, setIsShown] = useState(false);
  const reading = useMemo(() => phraseReadingOf({ phrase, personal, copy }), [phrase, personal, copy]);
  const isMismatch = Boolean(repeat) && repeat !== phrase;
  const isReady = reading.isAccepted && phrase === repeat;

  return (
    <VaultCard colors={colors} gap={14} padding={16} aria-labelledby="veripass-vault-phrase-title">
      <VaultStepLine colors={colors}>{stepLabel || copy.phrase.step}</VaultStepLine>
      <VaultTitle id="veripass-vault-phrase-title" colors={colors}>
        {copy.phrase.title}
      </VaultTitle>
      <VaultText colors={colors}>{copy.phrase.lead}</VaultText>
      <VaultField
        id="veripass-vault-phrase"
        label={copy.phrase.field}
        value={phrase}
        isSecret
        isShown={isShown}
        onShownChange={setIsShown}
        showLabel={copy.phrase.show}
        hideLabel={copy.phrase.hide}
        colors={colors}
        onChange={(event) => setPhrase(event.target.value)}
      />
      <VaultStrength
        level={reading.estimate.level}
        label={reading.label}
        hint={reading.hint}
        ariaLabel={copy.phrase.meter}
        colors={colors}
      />
      <AccessRules items={reading.rules} colors={colors} metLabel={copy.common.ruleMet} pendingLabel={copy.common.rulePending} />
      <VaultField
        id="veripass-vault-phrase-repeat"
        label={copy.phrase.repeat}
        value={repeat}
        isSecret
        showLabel={copy.phrase.show}
        hideLabel={copy.phrase.hide}
        error={isMismatch ? copy.phrase.mismatch : ''}
        colors={colors}
        onChange={(event) => setRepeat(event.target.value)}
      />
      <AccessRow>
        <AccessLink
          colors={colors}
          onClick={() => {
            setPhrase(suggestPhrase({ locale }));
            setRepeat('');
            setIsShown(true);
          }}
        >
          {copy.phrase.suggest}
        </AccessLink>
        <PeopleButton kind="main" colors={colors} reason={isReady ? '' : copy.phrase.reason} onClick={() => onContinue(phrase)}>
          {copy.common.continue}
        </PeopleButton>
      </AccessRow>
      {!isReady && (
        <VaultText colors={colors} size={13}>
          {copy.phrase.reason}
        </VaultText>
      )}
      <VaultText colors={colors} size={13}>
        {copy.phrase.local}
      </VaultText>
    </VaultCard>
  );
};

/** The step of the kit: a PDF made here, with the key, its QR code and the steps. */
export const VaultKitStep = ({
  copy,
  colors,
  locale,
  recoveryKey,
  email = '',
  stepLabel,
  keptAt,
  onKept,
  onBack,
  onContinue,
}) => {
  const copyText = useVaultClipboard();
  const keptText = keptAt
    ? fill(keptAt.how === 'copied' ? copy.kit.copied : copy.kit.downloaded, {
        date: dayText(keptAt.at, locale),
        time: timeText(keptAt.at, locale),
      })
    : '';

  const kitOnDownload = () => {
    const now = Date.now();
    const bytes = recoveryKitPdfOf({
      recoveryKey,
      texts: {
        title: copy.kitFile.title,
        created: fill(copy.kitFile.created, { date: dayText(now, locale), email }),
        intro: copy.kitFile.intro,
        keyLabel: copy.kit.key,
        qrLabel: copy.kitFile.qr,
        steps: copy.kitFile.steps,
        warning: copy.kitFile.warning,
        footer: copy.kitFile.footer,
      },
    });

    saveFile({ bytes, name: RECOVERY_KIT_FILE_NAME, type: 'application/pdf' });
    onKept({ how: 'downloaded', at: now });
  };

  const keyOnCopy = async () => {
    if (await copyText(recoveryKey)) {
      onKept({ how: 'copied', at: Date.now() });
    }
  };

  return (
    <VaultCard colors={colors} gap={14} padding={16} aria-labelledby="veripass-vault-kit-title">
      <VaultStepLine colors={colors}>{stepLabel || copy.kit.step}</VaultStepLine>
      <VaultTitle id="veripass-vault-kit-title" colors={colors}>
        {copy.kit.title}
      </VaultTitle>
      <VaultText colors={colors}>{copy.kit.lead}</VaultText>
      <Box
        aria-label={copy.kit.preview}
        role="img"
        className="veripass-d-flex veripass-align-items-center"
        sx={{
          gap: '14px',
          padding: '14px',
          border: `1px dashed ${colors.line}`,
          borderRadius: '10px',
          backgroundColor: colors.subtle,
        }}
      >
        <Box
          component="span"
          aria-hidden="true"
          className="veripass-d-flex veripass-align-items-center veripass-justify-content-center"
          sx={{
            width: 52,
            height: 66,
            borderRadius: '6px',
            backgroundColor: colors.surface,
            border: `1px solid ${colors.hair}`,
            color: colors.accent,
            flex: 'none',
          }}
        >
          <DescriptionOutlinedIcon sx={{ fontSize: 26 }} />
        </Box>
        <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0, gap: '2px' }}>
          <Box component="span" sx={{ fontSize: 14, lineHeight: '20px', fontWeight: 700, color: colors.ink }}>
            {copy.kit.previewTitle}
          </Box>
          <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
            {copy.kit.previewText}
          </Box>
        </Box>
      </Box>
      <VaultKeyBox label={copy.kit.key} value={recoveryKey} colors={colors} />
      <Box className="veripass-d-flex veripass-flex-wrap" sx={{ gap: '8px' }}>
        <SecurityButton
          kind="main"
          colors={colors}
          lead={<FileDownloadOutlinedIcon sx={{ fontSize: 16 }} />}
          onClick={kitOnDownload}
        >
          {copy.kit.download}
        </SecurityButton>
        <SecurityButton colors={colors} lead={<ContentCopyOutlinedIcon sx={{ fontSize: 16 }} />} onClick={keyOnCopy}>
          {copy.kit.copyKey}
        </SecurityButton>
      </Box>
      {keptText && <AccessNotice tone="done">{keptText}</AccessNotice>}
      <VaultDanger colors={colors}>{copy.nope}</VaultDanger>
      <AccessRow>
        <AccessLink colors={colors} onClick={onBack}>
          {copy.common.back}
        </AccessLink>
        <PeopleButton kind="main" colors={colors} reason={keptAt ? '' : copy.kit.reason} onClick={onContinue}>
          {copy.common.continue}
        </PeopleButton>
      </AccessRow>
      {!keptAt && (
        <VaultText colors={colors} size={13}>
          {copy.kit.reason}
        </VaultText>
      )}
    </VaultCard>
  );
};

/** The step that proves the kit was kept: the last group of the key and the consequence, in words. */
export const VaultConfirmStep = ({ copy, colors, recoveryKey, stepLabel, actionLabel, onBack, onConfirm }) => {
  const [group, setGroup] = useState('');
  const [isAccepted, setIsAccepted] = useState(false);
  const isMatch = group.trim().toUpperCase() === lastGroupOf(recoveryKey);
  const isWrong = group.trim().length >= 4 && !isMatch;

  return (
    <VaultCard colors={colors} gap={14} padding={16} aria-labelledby="veripass-vault-confirm-title">
      <VaultStepLine colors={colors}>{stepLabel || copy.confirm.step}</VaultStepLine>
      <VaultTitle id="veripass-vault-confirm-title" colors={colors}>
        {copy.confirm.title}
      </VaultTitle>
      <VaultText colors={colors}>{copy.confirm.lead}</VaultText>
      <VaultKeyBox label={copy.kit.key} value={maskedRecoveryKeyOf(recoveryKey)} colors={colors} />
      <VaultField
        id="veripass-vault-last-group"
        label={copy.confirm.field}
        value={group}
        isMono
        error={isWrong ? copy.confirm.wrong : ''}
        colors={colors}
        inputProps={{ maxLength: 4 }}
        onChange={(event) => setGroup(event.target.value.toUpperCase())}
      />
      <AccessCheckbox id="veripass-vault-accept" checked={isAccepted} onChange={setIsAccepted} colors={colors}>
        {copy.confirm.accept}
      </AccessCheckbox>
      <AccessRow>
        <AccessLink colors={colors} onClick={onBack}>
          {copy.confirm.back}
        </AccessLink>
        <PeopleButton kind="main" colors={colors} reason={isMatch && isAccepted ? '' : copy.confirm.reason} onClick={onConfirm}>
          {actionLabel || copy.confirm.create}
        </PeopleButton>
      </AccessRow>
    </VaultCard>
  );
};

/** While the device makes the keys: three steps marked, with no invented percentage. */
export const VaultCreatingStep = ({ copy, colors, done, isFailed, onRetry }) => (
  <VaultCard colors={colors} gap={20} padding={24} aria-busy={!isFailed}>
    <VaultCentre>
      {!isFailed && <VaultSpinner colors={colors} label={copy.creating.title} />}
      <VaultTitle colors={colors}>{copy.creating.title}</VaultTitle>
      <VaultText colors={colors} align="center" sx={{ maxWidth: 280 }}>
        {copy.creating.lead}
      </VaultText>
    </VaultCentre>
    <AccessRules
      items={copy.creating.steps.map((text, index) => ({ text, isMet: done > index }))}
      colors={colors}
      metLabel={copy.common.ruleMet}
      pendingLabel={copy.common.rulePending}
    />
    {isFailed && (
      <>
        <AccessNotice tone="error">{copy.creating.failed}</AccessNotice>
        <SecurityButton kind="main" colors={colors} onClick={onRetry}>
          {copy.common.retry}
        </SecurityButton>
      </>
    )}
  </VaultCard>
);

/** Before the vault exists: what it keeps and how it is protected, in three rows. */
export const VaultIntro = ({ copy, colors, onStart }) => (
  <VaultCard colors={colors} gap={20} padding={18}>
    <Box
      component="ul"
      className="veripass-d-flex veripass-flex-column"
      sx={{ margin: 0, padding: 0, listStyle: 'none', gap: '16px' }}
    >
      {copy.intro.points.map((point, index) => (
        <Box component="li" key={point.title} className="veripass-d-flex veripass-align-items-start" sx={{ gap: '12px' }}>
          <Tile icon={INTRO_ICONS[index]} colors={colors} />
          <Box component="span" className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
            <Box component="span" sx={{ fontSize: 15, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
              {point.title}
            </Box>
            <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
              {point.text}
            </Box>
          </Box>
        </Box>
      ))}
    </Box>
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
      <SecurityButton kind="main" colors={colors} onClick={onStart} sx={{ alignSelf: 'flex-start' }}>
        {copy.intro.create}
      </SecurityButton>
      <VaultText colors={colors} size={13}>
        {copy.intro.hint}
      </VaultText>
    </Box>
  </VaultCard>
);

/**
 * Creating the vault, in this same page: phrase, kit and confirmation. With `isRecovery` it is what
 * follows opening with the kit: a new phrase and a new kit, and no introduction.
 */
export const VeripassVaultCreate = ({ copy, colors, locale, person = {}, isRecovery = false, onCreate, onCancel = null }) => {
  const [step, setStep] = useState(isRecovery ? CREATE_STEPS.phrase : CREATE_STEPS.intro);
  const [phrase, setPhrase] = useState('');
  const [recoveryKey] = useState(newRecoveryKey);
  const [keptAt, setKeptAt] = useState(null);
  const [done, setDone] = useState(0);
  const [isFailed, setIsFailed] = useState(false);
  const personal = useMemo(() => [person.email, person.name].filter(Boolean), [person.email, person.name]);

  const run = async () => {
    setStep(CREATE_STEPS.creating);
    setIsFailed(false);
    setDone(0);

    const answer = await onCreate({ phrase, recoveryKey, onStep: setDone });

    if (!answer?.ok) {
      setIsFailed(!answer?.isCancelled);

      if (answer?.isCancelled) {
        setStep(CREATE_STEPS.confirm);
      }
    }
  };

  const views = {
    [CREATE_STEPS.intro]: () => <VaultIntro copy={copy} colors={colors} onStart={() => setStep(CREATE_STEPS.phrase)} />,
    [CREATE_STEPS.phrase]: () => (
      <>
        <VaultPhraseStep
          copy={copy}
          colors={colors}
          locale={locale}
          personal={personal}
          initial={phrase}
          onContinue={(value) => {
            setPhrase(value);
            setStep(CREATE_STEPS.kit);
          }}
        />
        {isRecovery && onCancel && (
          <AccessLink colors={colors} onClick={onCancel}>
            {copy.recover.back}
          </AccessLink>
        )}
      </>
    ),
    [CREATE_STEPS.kit]: () => (
      <VaultKitStep
        copy={copy}
        colors={colors}
        locale={locale}
        email={person.email}
        recoveryKey={recoveryKey}
        keptAt={keptAt}
        onKept={setKeptAt}
        onBack={() => setStep(CREATE_STEPS.phrase)}
        onContinue={() => setStep(CREATE_STEPS.confirm)}
      />
    ),
    [CREATE_STEPS.confirm]: () => (
      <VaultConfirmStep
        copy={copy}
        colors={colors}
        recoveryKey={recoveryKey}
        onBack={() => setStep(CREATE_STEPS.kit)}
        onConfirm={run}
      />
    ),
    [CREATE_STEPS.creating]: () => (
      <VaultCreatingStep copy={copy} colors={colors} done={done} isFailed={isFailed} onRetry={run} />
    ),
  };

  return views[step]();
};
