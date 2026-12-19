import React from 'react';
import { Box } from '@mui/material';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  PeopleButton,
  PeopleCard,
  PeopleCardHeading,
  PeopleEmpty,
  PeopleSkeleton,
  PeopleTable,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, shortDayOf } from '../../../shared/people-flow';
import { useUserContracts } from './useUserContracts.hook';

const COLUMNS = ['columnDocument', 'columnOrganization', 'columnStatus', 'columnDate'];

const statusTextOf = (contract, copy) => {
  if (contract.isPending) {
    return copy.contracts.pending;
  }

  return contract.isSigned ? copy.contracts.signed : contract.statusTitle;
};

const OwnContracts = ({ account, services, look, onOpen }) => {
  const { copy, colors, locale } = look;
  const section = useUserContracts({ services, account });

  return (
    <PeopleCard colors={colors} aria-label={copy.contracts.title}>
      <PeopleCardHeading title={copy.contracts.title} lead={copy.contracts.lead} colors={colors} />
      {section.state === LOAD_STATES.loading && <PeopleSkeleton label={copy.contracts.loading} rows={3} colors={colors} />}
      {[LOAD_STATES.failed, LOAD_STATES.refused].includes(section.state) && (
        <SecurityFailure
          message={copy.common.loadFailed}
          retryLabel={copy.common.retry}
          onRetry={section.reload}
          colors={colors}
        />
      )}
      {section.state === LOAD_STATES.ready && !section.contracts.length && (
        <PeopleEmpty icon={DescriptionOutlinedIcon} text={copy.contracts.empty} colors={colors} />
      )}
      {section.state === LOAD_STATES.ready && section.contracts.length > 0 && (
        <PeopleTable
          label={copy.contracts.table}
          colors={colors}
          template="1.5fr 1fr 0.9fr 0.6fr 84px"
          columns={[
            ...COLUMNS.map((key) => ({ key, title: copy.contracts[key] })),
            { key: 'action', title: '', hiddenTitle: copy.contracts.columnAction },
          ]}
          rows={section.contracts.map((contract) => {
            const name = contract.name || copy.contracts.documentFallback;

            return {
              key: contract.id,
              cells: [
                <Box component="span" sx={{ fontWeight: 600 }}>
                  {name}
                </Box>,
                contract.organization || copy.common.empty,
                statusTextOf(contract, copy),
                shortDayOf(contract.at, locale) || copy.common.empty,
                contract.isPending ? (
                  <PeopleButton
                    colors={colors}
                    kind="main"
                    aria-label={fill(copy.contracts.signLabel, { document: name })}
                    reason={onOpen ? '' : copy.contracts.signReason}
                    onClick={() => onOpen(contract.id)}
                  >
                    {copy.contracts.sign}
                  </PeopleButton>
                ) : (
                  <PeopleButton
                    colors={colors}
                    aria-label={fill(copy.contracts.viewLabel, { document: name })}
                    reason={onOpen ? '' : copy.contracts.viewReason}
                    onClick={() => onOpen(contract.id)}
                  >
                    {copy.common.view}
                  </PeopleButton>
                ),
              ],
            };
          })}
        />
      )}
    </PeopleCard>
  );
};

/**
 * Section "Contracts" of an account. A person sees the documents they signed or have to sign; on
 * somebody else's account it says that only their owner sees them.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {Object} props.services What `usePeopleServices` answers.
 * @param {Function|null} props.onOpen Called with the id of the contract to sign or to read; null when the host has no page for it.
 */
export const VeripassUserContracts = ({ account, services, look, onOpen = null }) => {
  const { copy, colors } = look;

  if (account.isOwn) {
    return <OwnContracts account={account} services={services} look={look} onOpen={onOpen} />;
  }

  return (
    <PeopleCard colors={colors} aria-label={copy.contracts.otherTitle}>
      <PeopleEmpty
        icon={DescriptionOutlinedIcon}
        title={copy.contracts.otherTitle}
        text={copy.contracts.otherText}
        colors={colors}
      />
    </PeopleCard>
  );
};
