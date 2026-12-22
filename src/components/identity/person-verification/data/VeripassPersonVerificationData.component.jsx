import React, { useId } from 'react';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessField, AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { AccessPicker } from '@components/auth/access/shared/picker/VeripassAccessPicker.component';
import { SecurityButton, SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  VERIFICATION_NARROW,
  VerificationInline,
  VerificationPanel,
  VerificationWaiting,
} from '../shared/elements/VeripassVerificationElements.component';
import { useVerificationLook, useVerificationServices } from '../shared/useVerificationBase.hook';
import { DATA_ERRORS, LOAD_STATES, describeFormat } from '../shared/verification-flow';
import { documentNameOf } from '../shared/verification.copy';
import { usePersonVerificationStatus } from '../status/usePersonVerificationStatus.hook';
import { DATA_FAILURES, usePersonVerificationData } from './usePersonVerificationData.hook';

const DEFAULT_AGE = 18;
const REQUIRED_TEXTS = Object.freeze({
  countryCode: 'countryRequired',
  documentType: 'typeRequired',
  documentNumber: 'numberRequired',
  birthDate: 'dateRequired',
  firstName: 'firstNameRequired',
  lastName: 'lastNameRequired',
});

function numberTextOf({ format, texts, document }) {
  const { kind, min, max } = describeFormat(format);
  const isExact = min === max;
  const keys = {
    digits: isExact ? texts.digitsExact : texts.digitsRange,
    mixed: isExact ? texts.mixedExact : texts.mixedRange,
  };

  return keys[kind] ? fill(keys[kind], { min, max, document }) : '';
}

function errorTextOf({ field, state, copy }) {
  const code = state.errors[field];
  const texts = copy.data.errors;
  const document = documentNameOf(copy, state.values.documentType);

  if (!code) {
    return '';
  }

  if (code === DATA_ERRORS.required) {
    return texts[REQUIRED_TEXTS[field]];
  }

  if (code === DATA_ERRORS.numberInvalid) {
    const sentences = {
      digitsRange: texts.numberDigitsRange,
      digitsExact: texts.numberDigitsExact,
      mixedRange: texts.numberMixedRange,
      mixedExact: texts.numberMixedExact,
    };

    return numberTextOf({ format: state.document?.format, texts: sentences, document }) || fill(texts.numberOther, { document });
  }

  const sentences = {
    [DATA_ERRORS.dateInvalid]: fill(texts.dateInvalid, { format: copy.data.datePlaceholder }),
    [DATA_ERRORS.underAge]: fill(texts.underAge, { age: state.country?.minimumAge || DEFAULT_AGE }),
    [DATA_ERRORS.typeUnsupported]: texts.typeUnsupported,
    [DATA_ERRORS.countryUnsupported]: texts.countryUnsupported,
  };

  return sentences[code] || '';
}

const numberPlaceholderOf = ({ state, copy }) =>
  numberTextOf({ format: state.document?.format, texts: copy.data, document: '' }) || state.document?.example || '';

/**
 * The step of the data, as one screen. `state` is what `usePersonVerificationData` answers.
 * Every field that chooses from a list is an autocomplete, and what is wrong with a field is said under it.
 */
export const PersonVerificationDataStep = ({ state, copy, colors, progress = null, onBack = null }) => {
  const formId = useId();
  const idOf = (field) => `${formId}-${field}`;
  const errorOf = (field) => errorTextOf({ field, state, copy });
  const isReady = state.packsState === LOAD_STATES.ready;
  const fieldOf = (field, props) => (
    <AccessField
      id={idOf(field)}
      label={copy.data[field]}
      value={state.values[field]}
      onChange={(event) => state.set(field, event.target.value)}
      error={errorOf(field)}
      colors={colors}
      copy={copy}
      {...props}
    />
  );

  return (
    <VerificationPanel
      title={copy.data.title}
      lead={copy.data.lead}
      progress={progress}
      copy={copy}
      colors={colors}
      actions={
        <>
          {onBack && (
            <SecurityButton colors={colors} onClick={onBack} disabled={state.isBusy}>
              {copy.common.back}
            </SecurityButton>
          )}
          <SecurityButton kind="main" colors={colors} type="submit" form={formId} isBusy={state.isBusy} disabled={!isReady}>
            {copy.common.continue}
          </SecurityButton>
        </>
      }
    >
      {state.packsState === LOAD_STATES.loading && <VerificationWaiting label={copy.common.loading} colors={colors} />}
      {state.packsState === LOAD_STATES.failed && (
        <SecurityFailure
          message={copy.data.listFailed}
          retryLabel={copy.common.retry}
          onRetry={state.reloadPacks}
          colors={colors}
        />
      )}
      {state.isTaken && <AccessNotice tone="error">{copy.data.taken}</AccessNotice>}
      {state.failure && (
        <AccessNotice tone="error">
          {state.failure === DATA_FAILURES.limited ? copy.common.tooMany : copy.common.actionFailed}
        </AccessNotice>
      )}
      {isReady && (
        <Box
          component="form"
          id={formId}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            state.save();
          }}
          sx={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '20px',
            paddingTop: '6px',
            [VERIFICATION_NARROW]: { gridTemplateColumns: '1fr' },
          }}
        >
          <AccessPicker
            id={idOf('countryCode')}
            label={copy.data.country}
            placeholder={copy.data.countryPlaceholder}
            value={state.values.countryCode}
            options={state.countries}
            onChange={(value) => state.set('countryCode', value)}
            error={errorOf('countryCode')}
            noOptionsText={copy.data.noOptions}
            colors={colors}
          />
          <AccessPicker
            id={idOf('documentType')}
            label={copy.data.documentType}
            placeholder={copy.data.documentTypePlaceholder}
            value={state.values.documentType}
            options={state.country?.documents || []}
            onChange={(value) => state.set('documentType', value)}
            error={errorOf('documentType')}
            hint={state.country ? '' : copy.data.documentTypeHint}
            noOptionsText={copy.data.noOptions}
            disabled={!state.country}
            colors={colors}
          />
          {fieldOf('documentNumber', { placeholder: numberPlaceholderOf({ state, copy }), autoComplete: 'off' })}
          {fieldOf('birthDate', {
            placeholder: copy.data.datePlaceholder,
            inputProps: { inputMode: 'numeric' },
            autoComplete: 'bday',
          })}
          {fieldOf('firstName', { placeholder: copy.data.firstNamePlaceholder, autoComplete: 'given-name' })}
          {fieldOf('lastName', { placeholder: copy.data.lastNamePlaceholder, autoComplete: 'family-name' })}
        </Box>
      )}
    </VerificationPanel>
  );
};

/**
 * The data of the signed-in person for their verification, on its own: names, date of birth and
 * document, checked with the rules of the country before they are saved.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onSaved] Called with the verification once the data was saved.
 */
export const VeripassPersonVerificationData = ({ ui = null, locale = 'en', onSaved = null, ...args }) => {
  const look = useVerificationLook({ ui, locale });
  const services = useVerificationServices(args);
  const record = usePersonVerificationStatus({ services });

  return (
    <VerificationInline colors={look.colors}>
      {record.state === LOAD_STATES.loading && <VerificationWaiting label={look.copy.common.loading} colors={look.colors} />}
      {record.state === LOAD_STATES.failed && (
        <SecurityFailure
          message={look.copy.common.loadFailed}
          retryLabel={look.copy.common.retry}
          onRetry={record.reload}
          colors={look.colors}
        />
      )}
      {record.state === LOAD_STATES.ready && (
        <LoadedData services={services} status={record.status} look={look} onStatus={record.apply} onSaved={onSaved} />
      )}
    </VerificationInline>
  );
};

const LoadedData = ({ services, status, look, onStatus, onSaved }) => {
  const state = usePersonVerificationData({ services, status, locale: look.locale, onStatus, onSaved });

  return <PersonVerificationDataStep state={state} copy={look.copy} colors={look.colors} />;
};
