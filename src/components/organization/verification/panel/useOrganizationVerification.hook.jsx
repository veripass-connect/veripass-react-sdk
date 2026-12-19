import { useCallback, useEffect, useState } from 'react';

import { useVerificationPeople } from './people/useVerificationPeople.hook';
import { LOAD_STATES, readCompany, readPacks } from './shared/organization-verification-flow';
import { useOrganizationVerificationServices } from './shared/useOrganizationVerificationServices.hook';

const UNKNOWN = Object.freeze({ state: LOAD_STATES.loading, verificationCase: null, packs: [] });

/** The verification case of the company and the country packs it is told with. */
export function useVerificationCompany({ services, organizationId }) {
  const [company, setCompany] = useState(UNKNOWN);

  const load = useCallback(
    async ({ isQuiet = false } = {}) => {
      if (!isQuiet) {
        setCompany(UNKNOWN);
      }

      const [caseAnswer, packsAnswer] = await Promise.all([
        services.verificationService.getCurrent({ organizationId }),
        services.verificationService.getCountryPacks(),
      ]);
      const read = readCompany(caseAnswer);

      // A quiet reload that fails leaves what was on the screen: the next one brings it.
      if (isQuiet && read.state !== LOAD_STATES.ready) {
        return;
      }

      setCompany({ ...read, packs: readPacks(packsAnswer) });
    },
    [services, organizationId],
  );

  useEffect(() => {
    load();
  }, [load]);

  return { ...company, reload: load, refresh: () => load({ isQuiet: true }) };
}

/**
 * The verification of an organization: what Veripass checked of the company and how far each of
 * its people was checked. A host that wants its own screen uses this; the panel
 * `VeripassOrganizationVerification` is this hook with a screen.
 *
 * The service decides who sees what: the company takes the permission to see the verification,
 * and its people take, besides, the permission to see the people.
 *
 * @param {Object} args
 * @param {string} args.organizationId The organization.
 * @param {Object} [args.services] Stand-ins of the services (tests, stories).
 * @param {string} [args.apiKey] Key of the product, when its services ask for one.
 * @param {string} [args.environment] Environment of the services.
 */
export function useOrganizationVerification({ organizationId, services = null, apiKey = '', environment = undefined }) {
  const own = useOrganizationVerificationServices({ services, apiKey, environment });
  const company = useVerificationCompany({ services: own, organizationId });
  const people = useVerificationPeople({
    services: own,
    organizationId,
    isEnabled: company.state === LOAD_STATES.ready,
  });

  return { company, people, services: own };
}
