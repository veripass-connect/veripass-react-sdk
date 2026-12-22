import React, { useCallback, useState } from 'react';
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
  PeopleEmpty,
  PeopleSkeleton,
  PeopleTable,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import {
  VaultHeading,
  VaultIconTile,
  VaultRoot,
  VaultText,
  useVaultClipboard,
} from '../shared/elements/VeripassVaultElements.component';
import { useVaultBase, useVaultLook } from '../shared/useVaultServices.hook';
import {
  GRANT_KINDS,
  VAULT_EVENTS,
  VAULT_KINDS,
  VAULT_SURFACES,
  accessSummaryOf,
  kindOf,
  momentText,
} from '../shared/vault-flow';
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
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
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
  const personal = useVault({ services: base.services, guard: base.guard, surface: VAULT_SURFACES.portal, onEvent: emit });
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
  const shown = vaults.vaults.filter((vault) => !search || vault.name?.toLowerCase().includes(search.toLowerCase()));
  const canCreate = vaults.isAdministrator && Boolean(personal.keys);
  const createReason = !vaults.isAdministrator ? copy.organization.refused : !personal.keys ? copy.organization.noKeysText : '';

  // -----------------------------------------------------
  // 3. Component Functions
  // -----------------------------------------------------
  const createOnClose = (answer, name) => {
    setIsCreating(false);

    if (answer) {
      setNotice(fill(copy.orgCreate.created, { name }));
    }
  };

  const summaryOf = (vault) => {
    const teamGrants = (vault.access_grants || []).filter((grant) => grant.kind === GRANT_KINDS.team);
    const covered = new Set(teamGrants.flatMap((grant) => vaults.teamMembersOf(grant.id)));

    return accessSummaryOf({
      vault,
      teamName: kindOf(vault) === VAULT_KINDS.team ? vaults.teamOf(vault.team_id)?.name || '' : '',
      grantNames: teamGrants.map((grant) => vaults.teamOf(grant.id)?.name).filter(Boolean),
      sizeOf: vaults.grantSizeOf,
      coveredCount: covered.size,
      copy: copy.organization,
      fill,
    });
  };

  const organization = { ...vaults, locale, summaryOf };

  const itemsText = (count) => (count === 1 ? copy.organization.itemsOne : fill(copy.organization.items, { count }));

  const createButton = (
    <PeopleButton
      kind="main"
      colors={colors}
      reason={canCreate ? '' : createReason}
      lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
      onClick={() => setIsCreating(true)}
    >
      {copy.organization.create}
    </PeopleButton>
  );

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
            action={createButton}
          />
        );
      }

      return (
        <>
          <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '12px' }}>
            <Box sx={{ flex: 1, minWidth: 220, maxWidth: 320 }}>
              <VaultSearch label={copy.organization.search} value={search} onChange={setSearch} colors={colors} />
            </Box>
            <VaultText colors={colors} size={13} role="status">
              {shown.length === 1 ? copy.organization.countOne : fill(copy.organization.count, { count: shown.length })}
            </VaultText>
          </Box>
          <PeopleTable
            label={copy.organization.table}
            columns={[
              { key: 'vault', title: copy.organization.columns.vault },
              { key: 'access', title: copy.organization.columns.access },
              { key: 'content', title: copy.organization.columns.content, isHiddenNarrow: true },
              { key: 'changed', title: copy.organization.columns.changed, isHiddenNarrow: true },
              { key: 'open', hiddenTitle: copy.organization.columns.open },
            ]}
            template="minmax(0, 1.2fr) minmax(0, 1.5fr) minmax(0, 0.8fr) minmax(0, 1fr) 72px"
            rows={shown.map((vault) => ({
              key: vault.id,
              cells: [
                <Box key="vault" component="span" className="veripass-d-flex veripass-align-items-center" sx={{ gap: '10px' }}>
                  <VaultIconTile icon={LockOutlinedIcon} colors={colors} />
                  <Box component="span" sx={{ fontWeight: 600 }}>
                    {vault.name}
                  </Box>
                </Box>,
                summaryOf(vault),
                itemsText(Number(vault.item_count) || 0),
                momentText(vault.last_changed_at || vault.modified || vault.created, {
                  locale,
                  today: copy.common.today,
                  yesterday: copy.common.yesterday,
                }),
                <PeopleButton key="open" colors={colors} onClick={() => vaults.openRecord(vault.id)}>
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
        <VaultHeading
          title={copy.organization.title}
          lead={
            organizationName
              ? fill(copy.organization.lead, { organization: organizationName })
              : copy.organization.leadNoOrganization
          }
          colors={colors}
          actions={vaults.state === ORG_LIST_STATES.ready && vaults.vaults.length ? createButton : null}
        />
        {notice && <AccessNotice tone="done">{notice}</AccessNotice>}
        <PeopleCard colors={colors}>{states[vaults.state]?.()}</PeopleCard>
      </Box>
      <VeripassOrganizationVaultCreate
        isOpen={isCreating}
        teams={vaults.teams}
        people={vaults.people.filter((entry) => entry.id !== person)}
        teamMembersOf={vaults.teamMembersOf}
        organizationSize={vaults.people.length}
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
          onNotice={setNotice}
          onShare={() => setSharing({ vaultId: vaults.record.vault.id })}
        />
      )}
      <VeripassVaultShare
        isOpen={Boolean(sharing)}
        entries={personal.entries}
        vaults={vaults.editableVaults}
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
