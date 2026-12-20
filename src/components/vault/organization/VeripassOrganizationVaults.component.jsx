import React, { useCallback, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import { useAuth } from '@hooks/useAuth.hook';
import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import {
  PeopleButton,
  PeopleCard,
  PeopleCardHeading,
  PeopleEmpty,
  PeopleSkeleton,
  PeopleTable,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { VaultRoot, VaultText, useVaultClipboard } from '../shared/elements/VeripassVaultElements.component';
import { useVaultBase, useVaultLook } from '../shared/useVaultServices.hook';
import { VAULT_EVENTS, accessSummaryOf, kindOf, momentText, VAULT_KINDS } from '../shared/vault-flow';
import { useVault } from '../personal/useVault.hook';
import { VaultSearch } from '../personal/list/VeripassVaultList.component';
import { VeripassOrganizationVaultCreate } from './create/VeripassOrganizationVaultCreate.component';
import { VeripassOrganizationVaultRecord } from './record/VeripassOrganizationVaultRecord.component';
import { VeripassVaultShare } from './share/VeripassVaultShare.component';
import { ORG_LIST_STATES, useOrganizationVaults } from './useOrganizationVaults.hook';

/**
 * The vaults of an organization and its teams, for the portal. Whoever administers vaults sees the
 * list, who has access and the activity; only a member opens the items, decrypted on this browser
 * with her own veripass.me vault.
 *
 * @param {string} [props.organizationId] The organization; by default the active one of the session.
 * @param {Object} [props.ui] `{ copy, theme, securityCopy }`.
 * @param {string} [props.locale='en'] `en` or `es`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Function} [props.onEvent] Receives `(name, payload)` of `VAULT_EVENTS`; never a secret.
 */
export const VeripassOrganizationVaults = ({
  organizationId = '',
  organizationName = '',
  ui = null,
  locale = 'en',
  services = null,
  apiKey = '',
  environment = undefined,
  userId = '',
  onEvent = null,
}) => {
  // -----------------------------------------------------
  // 1. Hooks
  // -----------------------------------------------------
  const auth = useAuth();
  const { copy, colors, securityCopy } = useVaultLook({ ui, locale });
  const base = useVaultBase({ services, apiKey, environment });
  const emit = useCallback((action, payload) => onEvent?.(VAULT_EVENTS[action] || action, payload), [onEvent]);
  const personal = useVault({ services: base.services, guard: base.guard, onEvent: emit });
  const organizationOf = organizationId || auth?.user?.memberships?.active?.organization_id || '';
  const person = userId || auth?.user?.identity || '';
  const vaults = useOrganizationVaults({
    services: base.services,
    guard: base.guard,
    personal,
    organizationId: organizationOf,
    userId: person,
    onEvent: emit,
  });
  const [notice, setNotice] = useState('');
  const copyText = useVaultClipboard({ onCopied: () => setNotice(copy.list.clipboard) });

  // -----------------------------------------------------
  // 2. Models / State
  // -----------------------------------------------------
  const [search, setSearch] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [sharing, setSharing] = useState(null);
  const organization = useMemo(() => ({ ...vaults, locale }), [vaults, locale]);
  const shown = vaults.vaults.filter((vault) => !search || vault.name?.toLowerCase().includes(search.toLowerCase()));
  const canCreate = vaults.isAdministrator && Boolean(personal.keys);
  const createReason = !vaults.isAdministrator ? copy.organization.refused : !personal.keys ? copy.organization.noKeysText : '';

  // -----------------------------------------------------
  // 3. Component Functions
  // -----------------------------------------------------
  const createOnClose = (answer, name) => {
    setIsCreating(false);

    if (!answer) {
      return;
    }

    const missing = answer.withoutKeys?.length || 0;
    const created = fill(copy.orgCreate.created, { name });

    setNotice(
      missing
        ? `${created} ${fill(missing === 1 ? copy.record.withoutKeysOne : copy.record.withoutKeys, { count: missing })}`
        : created,
    );
  };

  const summaryOf = (vault) =>
    accessSummaryOf({
      vault,
      teamName: kindOf(vault) === VAULT_KINDS.team ? vaults.teamOf(vault.team_id)?.name || '' : '',
      copy: copy.organization,
      fill,
    });

  // -----------------------------------------------------
  // 4. UI States
  // -----------------------------------------------------
  const states = {
    [ORG_LIST_STATES.loading]: () => <PeopleSkeleton label={copy.loading.label} rows={4} colors={colors} />,
    [ORG_LIST_STATES.missing]: () => (
      <PeopleEmpty icon={ShieldOutlinedIcon} text={copy.organization.noOrganization} colors={colors} />
    ),
    [ORG_LIST_STATES.refused]: () => (
      <PeopleEmpty icon={LockOutlinedIcon} tone="block" text={copy.organization.refused} colors={colors} />
    ),
    [ORG_LIST_STATES.failed]: () => (
      <PeopleEmpty
        icon={CloudOffOutlinedIcon}
        title={copy.organization.failedTitle}
        text={copy.organization.failedText}
        colors={colors}
        action={
          <PeopleButton colors={colors} onClick={vaults.reload}>
            {copy.common.retry}
          </PeopleButton>
        }
      />
    ),
    [ORG_LIST_STATES.ready]: () => {
      if (!vaults.vaults.length) {
        return (
          <PeopleEmpty
            icon={LockOutlinedIcon}
            title={copy.organization.emptyTitle}
            text={copy.organization.emptyText}
            colors={colors}
            action={
              <PeopleButton
                kind="main"
                colors={colors}
                reason={createReason}
                lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
                onClick={() => setIsCreating(true)}
              >
                {copy.organization.create}
              </PeopleButton>
            }
          />
        );
      }

      return (
        <>
          <Box
            className="veripass-d-flex veripass-align-items-center veripass-justify-content-between veripass-flex-wrap"
            sx={{ gap: '10px' }}
          >
            <Box sx={{ flex: 1, minWidth: 220, maxWidth: 360 }}>
              <VaultSearch label={copy.organization.search} value={search} onChange={setSearch} colors={colors} />
            </Box>
            <VaultText colors={colors} size={13}>
              {shown.length === 1 ? copy.organization.countOne : fill(copy.organization.count, { count: shown.length })}
            </VaultText>
          </Box>
          <PeopleTable
            label={copy.organization.table}
            columns={[
              { key: 'vault', title: copy.organization.columns.vault },
              { key: 'access', title: copy.organization.columns.access },
              { key: 'changed', title: copy.organization.columns.changed, isHiddenNarrow: true },
              { key: 'open', hiddenTitle: copy.organization.columns.open },
            ]}
            template="minmax(0, 1.2fr) minmax(0, 1.4fr) 140px 90px"
            rows={shown.map((vault) => ({
              key: vault.id,
              cells: [
                <Box key="vault" component="span" sx={{ fontWeight: 600 }}>
                  {vault.name}
                </Box>,
                summaryOf(vault),
                momentText(vault.modified || vault.rotated_at || vault.created, {
                  locale,
                  today: copy.common.today,
                  yesterday: copy.common.yesterday,
                }),
                <PeopleButton key="open" kind="quiet" colors={colors} onClick={() => vaults.openRecord(vault.id)}>
                  {copy.common.open}
                </PeopleButton>,
              ],
            }))}
            colors={colors}
          />
          {search && !shown.length && <VaultText colors={colors}>{fill(copy.organization.noMatches, { search })}</VaultText>}
        </>
      );
    },
  };

  // -----------------------------------------------------
  // 5. Render
  // -----------------------------------------------------
  return (
    <VaultRoot colors={colors} className="veripass veripass-vault">
      <Box
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '16px', padding: '20px 16px', '@container veripass-vault (min-width: 1040px)': { padding: '28px 32px' } }}
      >
        <PeopleCard colors={colors}>
          <PeopleCardHeading
            as="h1"
            title={copy.organization.title}
            lead={
              organizationName
                ? fill(copy.organization.lead, { organization: organizationName })
                : copy.organization.leadNoOrganization
            }
            colors={colors}
            action={
              vaults.state === ORG_LIST_STATES.ready && vaults.vaults.length ? (
                <PeopleButton
                  kind="main"
                  colors={colors}
                  reason={canCreate ? '' : createReason}
                  lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
                  onClick={() => setIsCreating(true)}
                >
                  {copy.organization.create}
                </PeopleButton>
              ) : null
            }
          />
          {notice && <AccessNotice tone="done">{notice}</AccessNotice>}
          {states[vaults.state]?.()}
        </PeopleCard>
      </Box>
      <VeripassOrganizationVaultCreate
        isOpen={isCreating}
        teams={vaults.teams}
        people={vaults.people.filter((entry) => entry.id !== person)}
        teamMembersOf={vaults.teamMembersOf}
        copy={copy}
        colors={colors}
        onClose={createOnClose}
        onCreate={vaults.createVault}
      />
      {vaults.record && (
        <VeripassOrganizationVaultRecord
          organization={organization}
          personal={personal}
          copy={copy}
          colors={colors}
          userId={person}
          onClose={vaults.closeRecord}
          onCopy={({ text }) => copyText(text)}
          onShare={() => setSharing({ vaultId: vaults.record.vault.id })}
        />
      )}
      <VeripassVaultShare
        isOpen={Boolean(sharing)}
        entries={personal.entries}
        vaults={vaults.vaults}
        initialVaultId={sharing?.vaultId || ''}
        copy={copy}
        colors={colors}
        onClose={(text) => {
          setSharing(null);
          setNotice(text);
        }}
        onShare={vaults.shareItem}
      />
      <VeripassSecurityProof proof={base.proofDialog} copy={securityCopy} colors={colors} />
    </VaultRoot>
  );
};
