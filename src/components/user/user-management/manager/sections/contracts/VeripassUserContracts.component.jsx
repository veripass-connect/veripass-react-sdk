import React from 'react';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityFailure } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import { PeopleButton, PeopleCard, PeopleEmpty, PeopleSkeleton } from '../../../shared/elements/VeripassPeopleElements.component';
import { LOAD_STATES, shortDayOf } from '../../../shared/people-flow';
import { PanelRow, PanelRows, PanelSectionHeading } from '../../shell/VeripassUserPanelElements.component';
import { USER_SECTIONS } from '../../user-manager-flow';
import { useUserContracts } from './useUserContracts.hook';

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
      {section.state === LOAD_STATES.loading && (
        <PeopleSkeleton label={copy.contracts.loading} rows={3} height={60} colors={colors} />
      )}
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
        <PanelRows label={copy.contracts.table}>
          {section.contracts.map((contract) => {
            const name = contract.name || copy.contracts.documentFallback;

            return (
              <PanelRow
                key={contract.id}
                icon={DescriptionOutlinedIcon}
                title={name}
                titleAs="h3"
                summary={[contract.organization, shortDayOf(contract.at, locale)].filter(Boolean).join(', ')}
                state={statusTextOf(contract, copy)}
                tone={(contract.isPending && 'warn') || (contract.isSigned && 'done') || ''}
                colors={colors}
                action={
                  <PeopleButton
                    colors={colors}
                    kind={contract.isPending ? 'main' : 'plain'}
                    aria-label={fill(contract.isPending ? copy.contracts.signLabel : copy.contracts.viewLabel, {
                      document: name,
                    })}
                    reason={onOpen ? '' : copy.contracts[contract.isPending ? 'signReason' : 'viewReason']}
                    onClick={() => onOpen(contract.id)}
                    sx={{ minWidth: 76 }}
                  >
                    {contract.isPending ? copy.contracts.sign : copy.common.view}
                  </PeopleButton>
                }
              />
            );
          })}
        </PanelRows>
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
  const { copy } = look;

  return (
    <>
      <PanelSectionHeading
        section={USER_SECTIONS.contracts}
        account={account}
        look={look}
        lead={account.isOwn ? copy.contracts.lead : copy.contracts.otherText}
      />
      {account.isOwn && <OwnContracts account={account} services={services} look={look} onOpen={onOpen} />}
    </>
  );
};
