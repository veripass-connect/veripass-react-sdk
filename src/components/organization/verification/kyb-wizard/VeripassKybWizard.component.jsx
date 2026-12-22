import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, CircularProgress } from '@mui/material';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import GppGoodOutlinedIcon from '@mui/icons-material/GppGoodOutlined';

import IdentityVerificationService from '@services/identity/identity-verification/identity-verification.service';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import { AccessMark, AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { organizationSecurityCopyOf } from '@components/security/organization/shared/organization-security.copy';
import { GuidedDialog, GUIDED_PHONE, GUIDED_STEP_STATES } from '@components/shared/guided/VeripassGuidedDialog.component';
import {
  PeopleButton,
  PeopleEmpty,
  PeopleFacts,
  PeopleLink,
  visuallyHidden,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { mergeKybCopy, createKybTranslator } from './kyb-wizard.copy';
import {
  NAMESPACE,
  ACTIONS,
  VERIFICATION_EVENTS,
  ALL_STEPS,
  STEP_KEYS,
  STEP_COPY_KEYS,
  STEP_STATUS,
  LEVELS,
  localize,
  nameOf,
  packOf,
  blockingOf,
  dateTextOf,
  draftFromCase,
  emptyDraft,
  ownersTotal,
  payloadOfStep,
  previewLevel,
  statusOfStep,
  stepOfCheck,
  dispatchVerificationEvent,
} from './kyb-wizard.helpers';
import { KybBlock } from './shared/KybElements.component';
import { KybCompanyStep, countryNameOf } from './steps/KybCompanyStep.component';
import { KybLocationStep } from './steps/KybLocationStep.component';
import { KybActivityStep } from './steps/KybActivityStep.component';
import { KybRepresentativeStep } from './steps/KybRepresentativeStep.component';
import { KybOwnersStep } from './steps/KybOwnersStep.component';
import { KybDocumentsStep } from './steps/KybDocumentsStep.component';
import { KybReviewStep } from './steps/KybReviewStep.component';

const STEP_COMPONENTS = {
  company: KybCompanyStep,
  location: KybLocationStep,
  activity: KybActivityStep,
  representative: KybRepresentativeStep,
  owners: KybOwnersStep,
  documents: KybDocumentsStep,
  review: KybReviewStep,
};

// The country (location) is written before the company so Veripass types the tax id with the right pack.
const SAVE_ORDER = ['location', 'company', 'activity', 'representative', 'owners', 'documents'];

/** The steps a person may leave for later: without them the business is registered, not verified. */
const LATER_STEPS = ['owners', 'documents'];

const BANNER_STATES = {
  [STEP_STATUS.done]: { state: GUIDED_STEP_STATES.done, text: 'stepStatusDone' },
  [STEP_STATUS.skipped]: { state: GUIDED_STEP_STATES.later, text: 'stepStatusSkipped' },
  [STEP_STATUS.pending]: { state: GUIDED_STEP_STATES.todo, text: 'stepStatusPending' },
};

const RESULT_LOOKS = {
  [LEVELS.verified]: { tone: 'done', glyph: GppGoodOutlinedIcon, title: 'resultVerifiedTitle', body: 'resultVerifiedBody' },
  [LEVELS.basic]: { tone: 'info', glyph: null, title: 'resultBasicTitle', body: 'resultBasicBody' },
  [LEVELS.unverified]: { tone: 'error', glyph: null, title: 'resultUnverifiedTitle', body: 'resultUnverifiedBody' },
};

const isEnvelopeOk = (envelope) =>
  Boolean(envelope) && envelope.success !== false && envelope.result !== undefined && envelope.result !== null;

const isTouchDevice = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches;

const Center = ({ children, ...props }) => (
  <Box
    className="veripass-d-flex veripass-flex-column veripass-align-items-center veripass-justify-content-center"
    sx={{ flex: 1, gap: '10px', padding: '24px 0', textAlign: 'center' }}
    {...props}
  >
    {children}
  </Box>
);

const LoadingFields = ({ label, colors }) => {
  const bar = (width, height = 46) => (
    <Box aria-hidden="true" sx={{ width, height, borderRadius: '8px', backgroundColor: colors.subtle }} />
  );

  return (
    <Box aria-busy="true" className="veripass-d-flex veripass-flex-column" sx={{ gap: '18px' }}>
      <Box component="span" role="status" sx={visuallyHidden}>
        {label}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', [GUIDED_PHONE]: { gridTemplateColumns: '1fr' } }}>
        {bar('100%')}
        {bar('100%')}
      </Box>
      {bar('100%')}
      {bar('62%', 18)}
    </Box>
  );
};

/**
 * Business verification (KYB) wizard. The business enters its data step by step, every change is saved by itself, and
 * on submit Veripass decides the level: `unverified`, `basic` (registered, not verified) or `verified`. The owners and
 * the documents can be left for later. Works as a page (`mode="page"`) or a dialog (`mode="dialog"`), in English,
 * Spanish and Chinese (`locale`); `ui.copy` replaces any text.
 */
export const VeripassKybWizard = ({
  organizationId,
  organization = null,
  user = null,
  mode = 'page',
  open = true,
  onClose,
  onEvent,
  locale = 'en',
  defaultCountryCode = '',
  initialStep = '',
  autosaveDelay = 900,
  services = {},
  apiKey = '',
  environment,
  ui = {},
}) => {
  // Models
  const copy = useMemo(() => mergeKybCopy(ui.copy, locale), [ui.copy, locale]);
  const t = useMemo(() => createKybTranslator(copy), [copy]);
  const colors = useMemo(() => accessThemeOf(ui.theme), [ui.theme]);
  const look = useMemo(() => ({ colors, copy: organizationSecurityCopyOf({ locale }) }), [colors, locale]);
  const isDialog = mode === 'dialog';
  const verificationService = useMemo(
    () =>
      services.verification ||
      new IdentityVerificationService({ apiKey, settings: { session: true, ...(environment ? { environment } : {}) } }),
    [services.verification, apiKey, environment],
  );

  // UI States
  const [loadState, setLoadState] = useState('loading');
  const [packs, setPacks] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [currentStep, setCurrentStep] = useState('company');
  const [skippedSteps, setSkippedSteps] = useState(() => new Set());
  const [touched, setTouched] = useState(() => new Set());
  const [errorSteps, setErrorSteps] = useState(() => new Set());
  const [saveState, setSaveState] = useState('idle');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null);
  const [caseLevel, setCaseLevel] = useState(LEVELS.unverified);

  // Refs
  const draftRef = useRef(draft);
  const dirtyStepsRef = useRef(new Set());
  const saveChainRef = useRef(Promise.resolve());
  const autosaveTimerRef = useRef(null);
  const bodyRef = useRef(null);
  const titleRef = useRef(null);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const emit = useCallback((action, payload) => {
    onEventRef.current?.({ action, namespace: NAMESPACE, payload });
  }, []);

  // Derived
  const pack = packOf(packs, draft.location.country_code);
  const preview = useMemo(() => previewLevel({ draft, pack }), [draft, pack]);
  const statuses = useMemo(
    () => Object.fromEntries(ALL_STEPS.map((step) => [step, statusOfStep({ step, missing: preview.missing, skippedSteps })])),
    [preview, skippedSteps],
  );
  const stepIndex = ALL_STEPS.indexOf(currentStep);
  const isReady = loadState === 'ready';
  const canClose = Boolean(onClose) || isDialog;
  const isOwnersOver = currentStep === 'owners' && ownersTotal(draft.owners) > 100.0001;

  // ----------------------------------------------------------------------------------------------------------------
  // Load and resume
  // ----------------------------------------------------------------------------------------------------------------

  const load = useCallback(async () => {
    setLoadState('loading');

    const [packsResponse, caseResponse] = await Promise.all([
      verificationService.getCountryPacks(),
      verificationService.getCurrent({ organizationId }),
    ]);

    if (!isEnvelopeOk(packsResponse) || !isEnvelopeOk(caseResponse)) {
      setLoadState('error');
      return;
    }

    const verificationCase = caseResponse.result;
    const loadedDraft = draftFromCase({ verificationCase, organization, user });
    if (!loadedDraft.location.country_code && defaultCountryCode) {
      loadedDraft.location.country_code = String(defaultCountryCode).toUpperCase();
      dirtyStepsRef.current.add('location');
    }

    const loadedPacks = Array.isArray(packsResponse.result) ? packsResponse.result : packsResponse.result?.items || [];
    const loadedSkipped = new Set(
      Object.entries(verificationCase.steps || {})
        .filter(([, status]) => status === STEP_STATUS.skipped)
        .map(([step]) => step),
    );
    const loadedPreview = previewLevel({ draft: loadedDraft, pack: packOf(loadedPacks, loadedDraft.location.country_code) });
    const resumeStep =
      (ALL_STEPS.includes(initialStep) && initialStep) ||
      STEP_KEYS.find((step) => loadedPreview.missing[step].length && !loadedSkipped.has(step)) ||
      'review';

    setPacks(loadedPacks);
    setDraft(loadedDraft);
    draftRef.current = loadedDraft;
    setSkippedSteps(loadedSkipped);
    setCaseLevel(nameOf(verificationCase.level, LEVELS.unverified));
    setCurrentStep(resumeStep);
    setLoadState('ready');
    emit(ACTIONS.LOADED, {
      organization_id: organizationId,
      step: resumeStep,
      level: nameOf(verificationCase.level, LEVELS.unverified),
    });
  }, [verificationService, organizationId, organization, user, defaultCountryCode, initialStep, emit]);

  useEffect(() => {
    if (!organizationId || (isDialog && !open)) {
      return;
    }

    load();
  }, [organizationId, isDialog, open]);

  // ----------------------------------------------------------------------------------------------------------------
  // Autosave
  // ----------------------------------------------------------------------------------------------------------------

  const saveStepNow = useCallback(
    (step, skipped = false) => {
      saveChainRef.current = saveChainRef.current.then(async () => {
        setSaveState('saving');
        const response = await verificationService.saveStep({
          organizationId,
          step,
          data: payloadOfStep(step, draftRef.current),
          skipped,
        });

        if (!isEnvelopeOk(response)) {
          dirtyStepsRef.current.add(step);
          setSaveState('error');
          return;
        }

        setCaseLevel(nameOf(response.result.level, LEVELS.unverified));
        setSaveState('saved');
        emit(skipped ? ACTIONS.STEP_SKIPPED : ACTIONS.STEP_SAVED, { organization_id: organizationId, step });
      });

      return saveChainRef.current;
    },
    [verificationService, organizationId, emit],
  );

  const flushSaves = useCallback(() => {
    clearTimeout(autosaveTimerRef.current);
    const steps = SAVE_ORDER.filter((step) => dirtyStepsRef.current.has(step));
    dirtyStepsRef.current.clear();
    steps.forEach((step) => saveStepNow(step));

    return saveChainRef.current;
  }, [saveStepNow]);

  useEffect(() => {
    if (!isReady || !dirtyStepsRef.current.size) {
      return undefined;
    }

    clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(flushSaves, autosaveDelay);

    return () => clearTimeout(autosaveTimerRef.current);
  }, [draft, isReady, autosaveDelay, flushSaves]);

  const update = useCallback((step, patch) => {
    const previous = draftRef.current;
    const next = { ...previous, [step]: Array.isArray(patch) ? patch : { ...previous[step], ...patch } };
    draftRef.current = next;
    setDraft(next);

    dirtyStepsRef.current.add(step);
    if (step === 'location' && patch.country_code !== undefined) {
      dirtyStepsRef.current.add('company');
    }

    setSkippedSteps((skipped) => {
      if (!skipped.has(step)) {
        return skipped;
      }
      const kept = new Set(skipped);
      kept.delete(step);
      return kept;
    });
  }, []);

  const touch = useCallback((key) => {
    setTouched((previous) => (previous.has(key) ? previous : new Set(previous).add(key)));
  }, []);

  // ----------------------------------------------------------------------------------------------------------------
  // Navigation
  // ----------------------------------------------------------------------------------------------------------------

  const goTo = useCallback(
    (step) => {
      flushSaves();
      setResult(null);
      setSubmitError('');
      setCurrentStep(step);
      emit(ACTIONS.STEP_CHANGED, { organization_id: organizationId, step });
    },
    [flushSaves, emit, organizationId],
  );

  const goNext = () => goTo(ALL_STEPS[Math.min(stepIndex + 1, ALL_STEPS.length - 1)]);
  const goBack = () => goTo(ALL_STEPS[Math.max(stepIndex - 1, 0)]);

  const handleSkip = () => {
    setSkippedSteps((previous) => new Set(previous).add(currentStep));
    dirtyStepsRef.current.delete(currentStep);
    flushSaves();
    saveStepNow(currentStep, true);
    goNext();
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError('');
    await flushSaves();

    dispatchVerificationEvent(VERIFICATION_EVENTS.submitted, {
      organization_id: organizationId,
      status: 'submitted',
      level: caseLevel,
      checks: [],
    });
    emit(ACTIONS.SUBMITTED, { organization_id: organizationId, level: caseLevel });

    const response = await verificationService.submit({ organizationId });
    setIsSubmitting(false);

    if (!isEnvelopeOk(response)) {
      setSubmitError(t('submitErrorMessage'));
      return;
    }

    const decision = {
      organization_id: organizationId,
      status: nameOf(response.result.case_status || response.result.status, 'submitted'),
      level: nameOf(response.result.level, LEVELS.unverified),
      checks: response.result.checks || [],
    };

    setCaseLevel(decision.level);
    setResult(decision);
    dispatchVerificationEvent(VERIFICATION_EVENTS.decided, decision);
    emit(ACTIONS.DECIDED, decision);
  };

  const handleContinue = () => {
    if (currentStep === 'review') {
      handleSubmit();
      return;
    }

    if (isOwnersOver) {
      return;
    }

    if (blockingOf({ step: currentStep, missing: preview.missing, pack }).length) {
      setErrorSteps((previous) => new Set(previous).add(currentStep));
      requestAnimationFrame(() => bodyRef.current?.querySelector('[aria-invalid="true"]')?.focus?.());
      return;
    }

    goNext();
  };

  const handleClose = async () => {
    await flushSaves();
    emit(ACTIONS.CLOSED, { organization_id: organizationId, level: caseLevel });
    onClose?.();
  };

  const handleUpload = async (kind, file) => {
    const response = await verificationService.uploadDocument({ organizationId, file, kind });
    const fileId = response?.result?.id || response?.result?.file_id;
    if (!isEnvelopeOk(response) || !fileId) {
      return false;
    }

    const uploaded = {
      kind,
      file_id: fileId,
      file_name: response.result.filename || file.name,
      country_code: draftRef.current.location.country_code,
    };
    const sameSlot = (item) => item.kind === kind && item.country_code === uploaded.country_code;
    update('documents', [...draftRef.current.documents.filter((item) => !sameSlot(item)), uploaded]);
    await flushSaves();
    emit(ACTIONS.DOCUMENT_UPLOADED, { organization_id: organizationId, kind, file_id: fileId });

    return true;
  };

  const handleKeyDown = (event) => {
    if (event.defaultPrevented || event.nativeEvent?.defaultPrevented) {
      return;
    }

    const target = event.target;
    const isComboboxOpen = target?.getAttribute?.('aria-expanded') === 'true';

    if (event.key === 'Escape' && !isDialog && onClose && !isComboboxOpen && !isSubmitting) {
      event.preventDefault();
      handleClose();
      return;
    }

    if (event.key !== 'Enter' || event.shiftKey || isComboboxOpen) {
      return;
    }

    const tagName = target?.tagName;
    if (tagName === 'TEXTAREA' || tagName === 'BUTTON' || tagName === 'A' || target?.type === 'file') {
      return;
    }

    event.preventDefault();
    if (isReady && !result && !isSubmitting) {
      handleContinue();
    }
  };

  // Every step starts at its top, with the focus on its first field (not on touch screens, to keep the keyboard closed).
  useEffect(() => {
    if (!isReady) {
      return undefined;
    }

    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }

    if (isTouchDevice()) {
      return undefined;
    }

    const frame = requestAnimationFrame(() => {
      const field = bodyRef.current?.querySelector('input:not([type="hidden"]):not([type="file"]):not([disabled]), textarea');
      if (field && currentStep !== 'review' && !result && !isSubmitting) {
        field.focus({ preventScroll: true });
        return;
      }
      titleRef.current?.focus({ preventScroll: true });
    });

    return () => cancelAnimationFrame(frame);
  }, [currentStep, isReady, result, isSubmitting]);

  useEffect(() => () => clearTimeout(autosaveTimerRef.current), []);

  // ----------------------------------------------------------------------------------------------------------------
  // Render
  // ----------------------------------------------------------------------------------------------------------------

  const stepName = (step) => t(STEP_COPY_KEYS[step]);
  const hasResult = Boolean(result);

  const banner = {
    title: ui.title || t('title'),
    lead: t('subtitle'),
    label: t('stepListLabel'),
    current: hasResult ? '' : isReady ? currentStep : '',
    onStep: isReady && !isSubmitting ? goTo : null,
    steps: ALL_STEPS.map((step) => {
      if (step === 'review') {
        return hasResult
          ? { key: step, name: stepName(step), state: GUIDED_STEP_STATES.done, stateText: t('stepStatusDone') }
          : { key: step, name: stepName(step), state: GUIDED_STEP_STATES.todo, stateText: '' };
      }

      const shown = BANNER_STATES[isReady ? statuses[step] : STEP_STATUS.pending];

      return { key: step, name: stepName(step), state: shown.state, stateText: t(shown.text) };
    }),
  };

  const shell = {
    mode,
    isOpen: open,
    label: ui.title || t('title'),
    banner,
    hasBanner: !ui.compact,
    titleRef,
    bodyRef,
    closeLabel: t('closeLabel'),
    colors,
    isFramed: ui.showShell !== false,
    onKeyDown: handleKeyDown,
    onClose: canClose ? handleClose : null,
  };

  const closeButton = (label, kind = 'plain') =>
    canClose && (
      <PeopleButton kind={kind} colors={colors} onClick={handleClose}>
        {label}
      </PeopleButton>
    );

  if (loadState === 'loading') {
    return (
      <GuidedDialog {...shell} title={ui.title || t('title')} lead={t('subtitle')}>
        <LoadingFields label={t('loadingLabel')} colors={colors} />
      </GuidedDialog>
    );
  }

  if (loadState === 'error') {
    return (
      <GuidedDialog {...shell} title={ui.title || t('title')} lead={t('subtitle')} actions={closeButton(t('closeLabel'))}>
        <Box role="alert" sx={{ border: `1px solid ${colors.hair}`, borderRadius: '10px' }}>
          <PeopleEmpty
            icon={ErrorOutlineOutlinedIcon}
            title={t('loadErrorTitle')}
            text={t('loadErrorBody')}
            colors={colors}
            action={
              <PeopleButton kind="main" colors={colors} onClick={load}>
                {t('retryLabel')}
              </PeopleButton>
            }
          />
        </Box>
      </GuidedDialog>
    );
  }

  if (isSubmitting) {
    return (
      <GuidedDialog
        {...shell}
        banner={{ ...banner, current: 'review', onStep: null }}
        over={t('stepCounter', { current: ALL_STEPS.length, total: ALL_STEPS.length })}
        title={t('reviewTitle')}
        canClose={false}
      >
        <Center role="status">
          <CircularProgress size={36} thickness={4} sx={{ color: colors.accent, marginBottom: '6px' }} />
          <Box component="h2" sx={{ margin: 0, fontSize: 17, lineHeight: '22px', fontWeight: 700, color: colors.ink }}>
            {t('submittingTitle')}
          </Box>
          <Box component="p" sx={{ margin: 0, fontSize: 14, lineHeight: '20px', color: colors.soft }}>
            {t('submittingBody')}
          </Box>
        </Center>
      </GuidedDialog>
    );
  }

  if (hasResult) {
    const shown = RESULT_LOOKS[result.level] || RESULT_LOOKS[LEVELS.unverified];
    const failing = result.checks.filter((check) => check.ok === false);
    const failingBasic = failing.filter((check) =>
      ['company', 'location', 'activity', 'representative'].includes(stepOfCheck(check)),
    );
    const toFix = result.level === LEVELS.unverified ? (failingBasic.length ? failingBasic : failing) : [];
    const raiseStep = preview.missing.isInformal
      ? ''
      : ['documents', 'owners'].find((step) => preview.missing[step].length) || '';
    const verifiedAction = result.level === LEVELS.verified ? ui.verifiedAction : null;

    const actions = (
      <>
        {result.level === LEVELS.verified && closeButton(t('resultDoneLabel'), verifiedAction ? 'plain' : 'main')}
        {verifiedAction && (
          <PeopleButton kind="main" colors={colors} onClick={verifiedAction.onClick}>
            {verifiedAction.label}
          </PeopleButton>
        )}
        {result.level === LEVELS.basic && closeButton(t('resultDoneLabel'), raiseStep ? 'plain' : 'main')}
        {result.level === LEVELS.basic && raiseStep && (
          <PeopleButton kind="main" colors={colors} onClick={() => goTo(raiseStep)}>
            {t(raiseStep === 'documents' ? 'resultRaiseLabel' : 'resultRaiseOwnersLabel')}
          </PeopleButton>
        )}
        {result.level === LEVELS.unverified && closeButton(t('resultCloseLabel'))}
        {result.level === LEVELS.unverified && toFix[0] && (
          <PeopleButton kind="main" colors={colors} onClick={() => goTo(stepOfCheck(toFix[0]))}>
            {t('resultFixLabel')}
          </PeopleButton>
        )}
      </>
    );

    return (
      <GuidedDialog {...shell} title={t('resultTitle')} actions={actions}>
        <Box aria-live="polite" className="veripass-d-flex veripass-flex-column" sx={{ gap: '12px', paddingTop: '8px' }}>
          <AccessMark tone={shown.tone} glyph={shown.glyph} />
          <Box component="h2" sx={{ margin: 0, fontSize: 18, lineHeight: '24px', fontWeight: 700, color: colors.ink }}>
            {t(shown.title)}
          </Box>
          <Box component="p" sx={{ margin: 0, maxWidth: 520, fontSize: 14, lineHeight: '20px', color: colors.soft }}>
            {t(shown.body)}
          </Box>
        </Box>

        {result.level === LEVELS.verified && (
          <KybBlock colors={colors} sx={{ padding: '14px' }}>
            <PeopleFacts
              colors={colors}
              emptyText={t('reviewEmptyValue')}
              facts={[
                { label: t('verifiedCompanyLabel'), value: draft.company.legal_name },
                { label: localize(pack?.tax_id?.label, locale) || t('taxIdLabelFallback'), value: draft.company.tax_id },
                { label: t('verifiedCountryLabel'), value: countryNameOf(draft.location.country_code, locale) },
                { label: t('verifiedDateLabel'), value: dateTextOf(new Date(), locale) },
              ]}
            />
          </KybBlock>
        )}

        {toFix.length > 0 && (
          <KybBlock as="section" colors={colors} sx={{ gap: '8px', padding: '14px' }} aria-labelledby="kyb-to-fix-title">
            <Box
              component="h2"
              id="kyb-to-fix-title"
              sx={{
                margin: 0,
                fontSize: 12,
                lineHeight: '16px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: colors.soft,
              }}
            >
              {t('resultChecksTitle')}
            </Box>
            <Box
              component="ul"
              className="veripass-d-flex veripass-flex-column"
              sx={{ listStyle: 'none', margin: 0, padding: 0, gap: '6px' }}
            >
              {toFix.map((check) => (
                <Box
                  key={check.code}
                  component="li"
                  className="veripass-d-flex veripass-flex-wrap"
                  sx={{ gap: '4px 16px', fontSize: 14, lineHeight: '20px', color: colors.ink }}
                >
                  <Box component="span" sx={{ flex: '1 1 240px', minWidth: 0 }}>
                    {t('checks')[check.code] || check.message || check.code}
                  </Box>
                  <PeopleLink colors={colors} onClick={() => goTo(stepOfCheck(check))}>
                    {stepName(stepOfCheck(check))}
                  </PeopleLink>
                </Box>
              ))}
            </Box>
          </KybBlock>
        )}
      </GuidedDialog>
    );
  }

  const StepComponent = STEP_COMPONENTS[currentStep];
  const lead =
    currentStep === 'owners'
      ? t('ownersSubtitle', { threshold: pack?.ubo_threshold_percent ?? 25 })
      : currentStep === 'documents'
        ? pack
          ? t('documentsSubtitle', { country: countryNameOf(draft.location.country_code, locale) })
          : t('documentsSubtitlePlain')
        : t(`${currentStep}Subtitle`);
  const continueLabel =
    currentStep === 'review'
      ? t(preview.level === LEVELS.verified ? 'submitLabel' : 'submitAsIsLabel')
      : currentStep === 'documents'
        ? t('reviewLabel')
        : t('continueLabel');

  const saved = saveState === 'saved' && (
    <Box
      component="span"
      role="status"
      className="veripass-d-flex veripass-align-items-center"
      sx={{ gap: '6px', fontSize: 13, lineHeight: '18px', color: colors.soft }}
    >
      <CheckOutlinedIcon aria-hidden="true" sx={{ fontSize: 14 }} />
      {t('savedLabel')}
    </Box>
  );
  const saving = saveState === 'saving' && (
    <Box component="span" role="status" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
      {t('savingLabel')}
    </Box>
  );
  const notSaved = saveState === 'error' && (
    <Box
      component="span"
      role="alert"
      className="veripass-d-flex veripass-align-items-center"
      sx={{ gap: '6px', fontSize: 13, lineHeight: '18px', color: colors.danger }}
    >
      <ErrorOutlineOutlinedIcon aria-hidden="true" sx={{ fontSize: 14, flex: 'none' }} />
      {t('saveErrorLabel')}
    </Box>
  );

  return (
    <GuidedDialog
      {...shell}
      over={t('stepCounter', { current: stepIndex + 1, total: ALL_STEPS.length })}
      title={t(`${currentStep}Title`)}
      lead={lead}
      footLead={saved || saving || notSaved || null}
      actions={
        <>
          {stepIndex > 0 && (
            <PeopleButton colors={colors} onClick={goBack}>
              {t('backLabel')}
            </PeopleButton>
          )}
          {LATER_STEPS.includes(currentStep) && (
            <PeopleButton kind="quiet" colors={colors} onClick={handleSkip}>
              {t('skipLabel')}
            </PeopleButton>
          )}
          <PeopleButton kind="main" colors={colors} reason={isOwnersOver ? t('ownersTotalOver') : ''} onClick={handleContinue}>
            {continueLabel}
          </PeopleButton>
        </>
      }
    >
      <StepComponent
        draft={draft}
        update={update}
        pack={pack}
        packs={packs}
        locale={locale}
        t={t}
        look={look}
        touched={touched}
        touch={touch}
        showErrors={errorSteps.has(currentStep)}
        preview={preview}
        skippedSteps={skippedSteps}
        onGoTo={goTo}
        onUpload={handleUpload}
      />
      {submitError && <AccessNotice tone="error">{submitError}</AccessNotice>}
    </GuidedDialog>
  );
};

export { NAMESPACE as KYB_WIZARD_NAMESPACE, ACTIONS as KYB_WIZARD_ACTIONS, VERIFICATION_EVENTS };
