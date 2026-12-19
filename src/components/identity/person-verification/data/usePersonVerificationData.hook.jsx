import { useCallback, useEffect, useMemo, useState } from 'react';

import { useIsAlive } from '../shared/useVerificationBase.hook';
import {
  LOAD_STATES,
  dataProblemsOf,
  dateOrderOf,
  readCountryPacks,
  readStatus,
  validateData,
  valuesOfStatus,
} from '../shared/verification-flow';

export const DATA_FAILURES = Object.freeze({ limited: 'limited', failed: 'failed' });

const STATUS_TOO_MANY = 429;
const STATUS_REFUSED = 400;

const isSameData = (payload, person) =>
  payload.country_code === person.countryCode &&
  payload.first_name === person.firstName &&
  payload.last_name === person.lastName &&
  payload.birth_date === person.birthDate &&
  payload.document_type === person.documentType &&
  payload.document_number === person.documentNumber;

/**
 * The data a person declares: the form, what each country asks of it and saving it.
 *
 * @param {Object} args
 * @param {Object} args.services What `useVerificationServices` answers.
 * @param {Object} [args.status] The verification as `usePersonVerificationStatus` answers it, to start from what is stored.
 * @param {string} [args.locale='en'] Decides the order a date is typed in and the names of the countries.
 * @param {Function} [args.onStatus] Called with the verification every time the service answers one.
 * @param {Function} [args.onSaved] Called with the verification once the data was saved and nothing is wrong with it.
 */
export function usePersonVerificationData({ services, status = null, locale = 'en', onStatus = null, onSaved = null }) {
  const order = dateOrderOf(locale);
  const stored = useMemo(
    () => dataProblemsOf({ missing: status?.missing, values: valuesOfStatus(status, order) }),
    [status, order],
  );
  const [packs, setPacks] = useState({ state: LOAD_STATES.loading, countries: [] });
  const [values, setValues] = useState(() => valuesOfStatus(status, order));
  const [errors, setErrors] = useState(() => (status?.hasCase ? stored.errors : {}));
  const [isTaken, setIsTaken] = useState(() => Boolean(status?.hasCase) && stored.isTaken);
  const [action, setAction] = useState({ isBusy: false, failure: '' });
  const isAlive = useIsAlive();

  const loadPacks = useCallback(async () => {
    setPacks((current) => ({ ...current, state: LOAD_STATES.loading }));

    const read = readCountryPacks(await services.personVerificationService.get({ queryselector: 'country-packs' }), locale);

    if (!isAlive.current) {
      return;
    }

    setPacks(read.ok ? { state: LOAD_STATES.ready, countries: read.countries } : { state: LOAD_STATES.failed, countries: [] });
  }, [services, locale, isAlive]);

  useEffect(() => {
    loadPacks();
  }, [loadPacks]);

  const country = packs.countries.find((entry) => entry.value === values.countryCode) || null;
  const document = country?.documents.find((entry) => entry.value === values.documentType) || null;

  const set = useCallback(
    (field, value) => {
      setErrors((current) => ({ ...current, [field]: '' }));
      setIsTaken(false);
      setValues((current) => {
        if (field !== 'countryCode') {
          return { ...current, [field]: value };
        }

        const documents = packs.countries.find((entry) => entry.value === value)?.documents || [];
        const keepsType = documents.some((entry) => entry.value === current.documentType);

        return { ...current, countryCode: value, documentType: keepsType ? current.documentType : '' };
      });
    },
    [packs.countries],
  );

  const save = useCallback(async () => {
    const checked = validateData({ values, countries: packs.countries, order });

    if (Object.keys(checked.errors).length) {
      setErrors(checked.errors);
      return;
    }

    if (status?.hasCase && !Object.keys(stored.errors).length && !stored.isTaken && isSameData(checked.payload, status.person)) {
      onSaved?.(status);
      return;
    }

    setAction({ isBusy: true, failure: '' });

    const answer = await services.personVerificationService.update(checked.payload);
    const read = readStatus(answer);

    if (!isAlive.current) {
      return;
    }

    if (!read.ok) {
      const refused = Number(answer?.status) || 0;

      setAction({ isBusy: false, failure: refused === STATUS_TOO_MANY ? DATA_FAILURES.limited : DATA_FAILURES.failed });
      setErrors(refused === STATUS_REFUSED ? dataProblemsOf({ missing: ['country_supported'] }).errors : {});
      return;
    }

    const problems = dataProblemsOf({ missing: read.missing, values });
    const isClean = !Object.keys(problems.errors).length && !problems.isTaken;

    setAction({ isBusy: false, failure: '' });
    setErrors(problems.errors);
    setIsTaken(problems.isTaken);
    onStatus?.(read);

    if (isClean) {
      onSaved?.(read);
    }
  }, [values, packs.countries, order, status, stored, services, isAlive, onStatus, onSaved]);

  return {
    packsState: packs.state,
    countries: packs.countries,
    reloadPacks: loadPacks,
    country,
    document,
    values,
    errors,
    isTaken,
    isBusy: action.isBusy,
    failure: action.failure,
    set,
    save,
  };
}
