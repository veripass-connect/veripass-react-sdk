import React, { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonRemoveOutlinedIcon from '@mui/icons-material/PersonRemoveOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { countryOf, deviceOf } from '@components/security/account/shared/security-flow';
import {
  PeopleAutocomplete,
  PeopleButton,
  PeopleDialog,
  PeopleEmpty,
  PeopleFacts,
  PeopleField,
  PeoplePerson,
  PeopleSkeleton,
  PeopleTable,
  PeopleTabs,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import {
  VaultList,
  VaultRow,
  VaultSpinner,
  VaultStepLine,
  VaultText,
} from '../../shared/elements/VeripassVaultElements.component';
import { activityRowsOf, dayText, kindOf, momentText, VAULT_KINDS, VAULT_STAGES } from '../../shared/vault-flow';
import { rowTextsOf, VaultSearch } from '../../personal/list/VeripassVaultList.component';
import { VeripassVaultItem } from '../../personal/preview/VeripassVaultItem.component';
import { VeripassVaultUnlock } from '../../personal/unlock/VeripassVaultUnlock.component';
import { ACCESS_OPTION_KINDS, AccessOption, accessOptionsOf } from '../create/VeripassOrganizationVaultCreate.component';
import { RECORD_CONTENT, ROTATION_STEPS } from '../useOrganizationVaults.hook';

export const RECORD_TABS = Object.freeze({ items: 'items', access: 'access', activity: 'activity', data: 'data' });
const REMOVE_STAGES = Object.freeze({ confirm: 'confirm', rotating: 'rotating', rotated: 'rotated' });
const BODY_HEIGHT = 560;

/** Where something happened: the browser and system of the device, and the country. Never the address. */
export function whereOf(entry, { locale, unknown }) {
  const device = deviceOf(entry?.device);
  const name = [device.browser, device.system].filter(Boolean).join(', ');
  const country = countryOf(entry?.country, locale);

  return [name || unknown, country].filter(Boolean).join(', ');
}

const ItemsTab = ({ record, copy, colors, locale, personal, onCopy, onShare }) => {
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState(null);
  const readable = record.items.filter((entry) => entry.content);
  const shown = readable.filter((entry) => !search || entry.content.name?.toLowerCase().includes(search.toLowerCase()));
  const open = readable.find((entry) => entry.id === openId);
  const states = {
    [RECORD_CONTENT.loading]: () => <PeopleSkeleton label={copy.loading.label} rows={4} colors={colors} />,
    [RECORD_CONTENT.notMember]: () => (
      <PeopleEmpty icon={LockOutlinedIcon} title={copy.record.notMemberTitle} text={copy.record.notMemberText} colors={colors} />
    ),
    [RECORD_CONTENT.noKeys]: () => (
      <PeopleEmpty
        icon={KeyOutlinedIcon}
        title={copy.organization.noKeysTitle}
        text={copy.organization.noKeysText}
        colors={colors}
      />
    ),
    [RECORD_CONTENT.failed]: () => <AccessNotice tone="error">{copy.record.contentFailed}</AccessNotice>,
    [RECORD_CONTENT.locked]: () => (
      <Box sx={{ maxWidth: 420, width: '100%', marginInline: 'auto' }}>
        <VaultText colors={colors} sx={{ marginBottom: '12px' }}>
          {copy.organization.unlockLead}
        </VaultText>
        <VeripassVaultUnlock
          copy={copy}
          colors={colors}
          itemCount={record.items.length}
          canUsePasskey={personal.canUsePasskey}
          lockReason={personal.lockReason}
          lockMinutes={personal.lockMinutes}
          waitSeconds={personal.waitSeconds}
          onUnlock={personal.unlock}
          onUnlockWithPasskey={personal.unlockWithPasskey}
        />
      </Box>
    ),
  };

  if (record.content !== RECORD_CONTENT.ready) {
    return states[record.content]?.() || null;
  }

  if (open) {
    return (
      <VeripassVaultItem
        entry={open}
        copy={copy}
        colors={colors}
        locale={locale}
        vaultName={record.vault.name}
        canEdit={false}
        onBack={() => setOpenId(null)}
        onCopy={onCopy}
      />
    );
  }

  return (
    <>
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '8px' }}>
        <Box sx={{ flex: 1 }}>
          <VaultSearch label={copy.record.search} value={search} onChange={setSearch} colors={colors} />
        </Box>
        <PeopleButton
          colors={colors}
          onClick={onShare}
          reason={personal.stage === VAULT_STAGES.ready ? '' : copy.share.noPersonal}
        >
          {copy.record.share}
        </PeopleButton>
      </Box>
      <VaultText colors={colors} size={13}>
        {copy.record.memberNote}
      </VaultText>
      {readable.length ? (
        <VaultList label={copy.record.tabs.items}>
          {shown.map((entry) => (
            <VaultRow
              key={entry.id}
              content={entry.content}
              {...rowTextsOf({ ...entry, report: null, copy })}
              onOpen={() => setOpenId(entry.id)}
              colors={colors}
            />
          ))}
        </VaultList>
      ) : (
        <VaultText colors={colors}>{copy.record.emptyItems}</VaultText>
      )}
      {search && !shown.length && <VaultText colors={colors}>{fill(copy.organization.noMatches, { search })}</VaultText>}
    </>
  );
};

const AccessTab = ({ record, organization, copy, colors, userId, canManage, onAdd, onRemove }) => {
  const [chosen, setChosen] = useState([]);
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const isTeam = kindOf(record.vault) === VAULT_KINDS.team;
  const team = isTeam ? organization.teamOf(record.vault.team_id) : null;
  const memberIds = record.members.map((member) => member.user_id);
  const canDeliver = record.content === RECORD_CONTENT.ready;
  const options = useMemo(
    () =>
      accessOptionsOf({
        teams: organization.teams,
        people: organization.people,
        teamMembersOf: organization.teamMembersOf,
        copy,
        teamId: record.vault.team_id || '',
        excludeIds: [...memberIds, ...chosen.map((option) => option.id)],
      }),
    [organization, copy, record.vault.team_id, memberIds, chosen],
  );
  const addReason = !canManage
    ? copy.organization.refused
    : !canDeliver
      ? copy.record.notMemberText
      : chosen.length
        ? ''
        : copy.record.addReason;

  const addOnClick = async () => {
    const userIds = [
      ...new Set(
        chosen.flatMap((option) =>
          option.kind === ACCESS_OPTION_KINDS.team ? organization.teamMembersOf(option.id) : [option.id],
        ),
      ),
    ].filter((id) => !memberIds.includes(id));

    setIsBusy(true);

    const answer = await onAdd(userIds);

    setIsBusy(false);
    setChosen([]);

    const parts = [];

    if (answer.added.length) {
      parts.push(fill(answer.added.length === 1 ? copy.record.addedOne : copy.record.added, { count: answer.added.length }));
    }

    if (answer.withoutKeys.length) {
      parts.push(
        fill(answer.withoutKeys.length === 1 ? copy.record.withoutKeysOne : copy.record.withoutKeys, {
          count: answer.withoutKeys.length,
        }),
      );
    }

    setNotice({
      tone: answer.failed.length ? 'error' : answer.withoutKeys.length ? 'warn' : 'done',
      text: answer.failed.length ? copy.record.failed : parts.join(' '),
    });
  };

  const rows = record.members.map((member) => {
    const person = organization.personOf(member.user_id);
    const isYou = member.user_id === userId;

    return {
      key: member.user_id,
      cells: [
        <PeoplePerson key="person" person={person} fallbackName={copy.record.unknownPerson} colors={colors} />,
        <VaultText key="since" colors={colors} size={13}>
          {dayText(member.created, organization.locale)}
        </VaultText>,
        <PeopleButton
          key="remove"
          kind="quiet"
          colors={colors}
          reason={
            isYou
              ? copy.record.removeYourself
              : !canManage
                ? copy.organization.refused
                : !canDeliver
                  ? copy.record.notMemberText
                  : ''
          }
          onClick={() => onRemove(member.user_id)}
        >
          {copy.record.remove}
        </PeopleButton>,
      ],
    };
  });

  return (
    <>
      <Box className="veripass-d-flex veripass-align-items-end" sx={{ gap: '8px' }}>
        <Box sx={{ flex: 1 }}>
          <PeopleAutocomplete
            multiple
            label={copy.record.add}
            placeholder={copy.orgCreate.whoPlaceholder}
            options={options}
            value={chosen}
            filterSelectedOptions
            getOptionLabel={(option) => option.label}
            isOptionEqualToValue={(option, value) => option.key === value.key}
            renderOption={({ key, ...itemProps }, option) => (
              <AccessOption key={option.key} itemProps={itemProps} option={option} colors={colors} />
            )}
            onChange={(event, value) => setChosen(value)}
            colors={colors}
            copy={copy}
          />
        </Box>
        <PeopleButton kind="main" colors={colors} isBusy={isBusy} reason={addReason} onClick={addOnClick}>
          {copy.record.addAction}
        </PeopleButton>
      </Box>
      {notice && <AccessNotice tone={notice.tone}>{notice.text}</AccessNotice>}
      <PeopleTable
        label={copy.record.tabs.access}
        columns={[
          { key: 'person', title: copy.record.activityColumns.who },
          { key: 'since', title: copy.record.dataCreated, isHiddenNarrow: true },
          { key: 'remove', hiddenTitle: copy.record.remove },
        ]}
        template="minmax(0, 1fr) 140px 110px"
        rows={rows}
        colors={colors}
      />
      <VaultText colors={colors} size={13}>
        {team ? fill(copy.record.accessNote, { team: team.name }) : copy.record.accessNoteNoTeam}
      </VaultText>
    </>
  );
};

const ActivityTab = ({ record, organization, copy, colors }) => {
  const [search, setSearch] = useState('');
  const itemNames = useMemo(
    () => new Map(record.items.filter((entry) => entry.content).map((entry) => [entry.id, entry.content.name])),
    [record.items],
  );
  const rows = activityRowsOf({
    activity: record.activity,
    itemNames,
    describeWhere: (entry) => whereOf(entry, { locale: organization.locale, unknown: copy.record.unknownDevice }),
  })
    .map((row) => ({ ...row, person: organization.personOf(row.userId) }))
    .filter((row) => !search || `${row.person.name} ${row.person.email}`.toLowerCase().includes(search.toLowerCase()));

  if (!record.activity.length) {
    return <VaultText colors={colors}>{copy.record.activityEmpty}</VaultText>;
  }

  return (
    <>
      <VaultSearch label={copy.record.activitySearch} value={search} onChange={setSearch} colors={colors} />
      <PeopleTable
        label={copy.record.activityLabel}
        columns={[
          { key: 'who', title: copy.record.activityColumns.who },
          { key: 'what', title: copy.record.activityColumns.what },
          { key: 'item', title: copy.record.activityColumns.item, isHiddenNarrow: true },
          { key: 'where', title: copy.record.activityColumns.where, isHiddenNarrow: true },
          { key: 'when', title: copy.record.activityColumns.when },
        ]}
        template="minmax(0, 1.2fr) minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr) 120px"
        rows={rows.map((row) => ({
          key: row.id,
          cells: [
            <PeoplePerson key="who" person={row.person} size={24} fallbackName={copy.record.unknownPerson} colors={colors} />,
            copy.record.actions[row.action],
            row.itemId ? row.itemName || fill(copy.common.unknownItem, { number: row.itemId.slice(-4) }) : copy.record.noItem,
            row.where,
            momentText(row.when, { locale: organization.locale, today: copy.common.today, yesterday: copy.common.yesterday }),
          ],
        }))}
        colors={colors}
      />
      <VaultText colors={colors} size={13}>
        {copy.record.activityNote}
      </VaultText>
    </>
  );
};

const DataTab = ({ record, organization, copy, colors, canManage, onRename }) => {
  const [name, setName] = useState(record.vault.name || '');
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const creator = organization.personOf(record.vault.owner_user_id);
  const isChanged = name.trim() && name.trim() !== record.vault.name;

  const saveOnClick = async () => {
    setIsBusy(true);

    const answer = await onRename(name.trim());

    setIsBusy(false);

    if (!answer.isCancelled) {
      setNotice(answer.ok ? { tone: 'done', text: copy.record.saved } : { tone: 'error', text: copy.record.failed });
    }
  };

  return (
    <>
      <Box className="veripass-d-flex veripass-align-items-end" sx={{ gap: '8px' }}>
        <Box sx={{ flex: 1 }}>
          <PeopleField
            label={copy.record.dataName}
            value={name}
            onChange={(event) => setName(event.target.value)}
            colors={colors}
            disabled={!canManage}
          />
        </Box>
        <PeopleButton
          colors={colors}
          isBusy={isBusy}
          reason={!canManage ? copy.organization.refused : isChanged ? '' : copy.orgCreate.reason}
          onClick={saveOnClick}
        >
          {copy.record.renameAction}
        </PeopleButton>
      </Box>
      {notice && <AccessNotice tone={notice.tone}>{notice.text}</AccessNotice>}
      <PeopleFacts
        colors={colors}
        emptyText=""
        facts={[
          {
            key: 'created',
            label: copy.record.dataCreated,
            value: fill(copy.record.dataCreatedBy, {
              date: dayText(record.vault.created, organization.locale),
              name: creator.name || copy.record.unknownPerson,
            }),
          },
          {
            key: 'key',
            label: copy.record.dataKey,
            value: record.vault.rotated_at
              ? fill(copy.record.dataKeyChanged, { when: dayText(record.vault.rotated_at, organization.locale) })
              : copy.record.dataKeyNever,
          },
        ]}
      />
      <Box
        className="veripass-d-flex veripass-align-items-center veripass-justify-content-between veripass-flex-wrap"
        sx={{ gap: '8px' }}
      >
        <VaultText colors={colors} size={13} sx={{ flex: 1, minWidth: 220 }}>
          {copy.record.deleteUnavailable}
        </VaultText>
        <PeopleButton kind="danger" colors={colors} reason={copy.record.deleteUnavailable}>
          {copy.record.deleteVault}
        </PeopleButton>
      </Box>
    </>
  );
};

/**
 * Removing a member: the warning, then the change of key on this device with its three steps, then
 * what happened. The old key keeps working until the change is committed.
 */
export const VeripassOrganizationVaultRemove = ({ isOpen, record, person, copy, colors, onClose, onRemove }) => {
  const [stage, setStage] = useState(REMOVE_STAGES.confirm);
  const [progress, setProgress] = useState({ step: 0, done: 0, total: 0 });
  const [answer, setAnswer] = useState(null);
  const [failure, setFailure] = useState('');
  const name = person?.name || person?.email || copy.record.unknownPerson;
  const people = Math.max(0, (record?.members.length || 1) - 1);
  const items = record?.items.length || 0;

  useEffect(() => {
    if (isOpen) {
      setStage(REMOVE_STAGES.confirm);
      setProgress({ step: 0, done: 0, total: 0 });
      setAnswer(null);
      setFailure('');
    }
  }, [isOpen]);

  const removeOnClick = async () => {
    setStage(REMOVE_STAGES.rotating);
    setFailure('');

    const outcome = await onRemove({
      removedUserId: person.id,
      onStep: (step, done, total) => setProgress({ step, done, total }),
    });

    if (outcome.ok) {
      setAnswer(outcome);
      setStage(REMOVE_STAGES.rotated);
      return;
    }

    setStage(REMOVE_STAGES.confirm);

    if (!outcome.isCancelled) {
      setFailure(
        outcome.isStale
          ? copy.remove.stale
          : outcome.error === 'without_key'
            ? copy.remove.withoutKey
            : fill(copy.remove.failed, { name }),
      );
    }
  };

  const bodies = {
    [REMOVE_STAGES.confirm]: () => (
      <>
        <VaultText colors={colors}>{fill(copy.remove.lead, { name })}</VaultText>
        <AccessNotice tone="warn">{fill(copy.remove.warn, { items, people })}</AccessNotice>
        <VaultText colors={colors}>{fill(copy.remove.afterUnknown, { name })}</VaultText>
        {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
      </>
    ),
    [REMOVE_STAGES.rotating]: () => (
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '14px' }} aria-busy="true">
        <VaultSpinner colors={colors} label={copy.remove.rotatingTitle} />
        <VaultText colors={colors} role="status">
          {fill(copy.remove.progress, { done: progress.done, total: progress.total || items })}
        </VaultText>
        {copy.remove.steps.map((text, index) => (
          <Box key={text} className="veripass-d-flex veripass-align-items-center" sx={{ gap: '8px' }}>
            <CheckCircleOutlineIcon
              aria-hidden="true"
              sx={{ fontSize: 18, color: progress.step > index + 1 ? colors.accent : colors.hair }}
            />
            <VaultText colors={colors}>{fill(text, { people })}</VaultText>
          </Box>
        ))}
        <VaultStepLine colors={colors}>{copy.remove.rotatingNote}</VaultStepLine>
      </Box>
    ),
    [REMOVE_STAGES.rotated]: () => (
      <>
        <AccessNotice tone="done">{fill(copy.remove.rotated, { name, people: answer?.people ?? people })}</AccessNotice>
        <VaultText colors={colors}>{fill(copy.remove.usedUnknown, { name })}</VaultText>
      </>
    ),
  };
  const isRotating = stage === REMOVE_STAGES.rotating;

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={stage === REMOVE_STAGES.confirm ? fill(copy.remove.title, { name }) : copy.remove.rotatingTitle}
      icon={PersonRemoveOutlinedIcon}
      width={520}
      bodyHeight={340}
      canClose={!isRotating}
      colors={colors}
      copy={copy}
      onClose={onClose}
      actions={
        stage === REMOVE_STAGES.confirm ? (
          <>
            <PeopleButton colors={colors} onClick={onClose}>
              {copy.common.cancel}
            </PeopleButton>
            <PeopleButton kind="danger" colors={colors} onClick={removeOnClick}>
              {copy.remove.action}
            </PeopleButton>
          </>
        ) : (
          <PeopleButton kind="main" colors={colors} onClick={onClose} reason={isRotating ? copy.remove.rotatingNote : ''}>
            {copy.common.close}
          </PeopleButton>
        )
      }
    >
      {bodies[stage]()}
    </PeopleDialog>
  );
};

/**
 * The record of a shared vault: its items for a member, who has access, the activity without
 * content, and its details. The size of the dialog does not change between tabs.
 */
export const VeripassOrganizationVaultRecord = ({ organization, personal, copy, colors, userId, onClose, onCopy, onShare }) => {
  const [tab, setTab] = useState(RECORD_TABS.items);
  const [removing, setRemoving] = useState(null);
  const record = organization.record;
  const canManage = organization.isAdministrator;

  useEffect(() => {
    setTab(record?.content === RECORD_CONTENT.notMember ? RECORD_TABS.access : RECORD_TABS.items);
  }, [record?.vault?.id]);

  if (!record) {
    return null;
  }

  const tabs = [
    { key: RECORD_TABS.items, label: copy.record.tabs.items },
    { key: RECORD_TABS.access, label: copy.record.tabs.access },
    { key: RECORD_TABS.activity, label: copy.record.tabs.activity },
    { key: RECORD_TABS.data, label: copy.record.tabs.data },
  ];
  const panels = {
    [RECORD_TABS.items]: () => (
      <ItemsTab
        record={record}
        copy={copy}
        colors={colors}
        locale={organization.locale}
        personal={personal}
        onCopy={onCopy}
        onShare={onShare}
      />
    ),
    [RECORD_TABS.access]: () => (
      <AccessTab
        record={record}
        organization={organization}
        copy={copy}
        colors={colors}
        userId={userId}
        canManage={canManage}
        onAdd={organization.addMembers}
        onRemove={(id) => setRemoving(organization.personOf(id))}
      />
    ),
    [RECORD_TABS.activity]: () => <ActivityTab record={record} organization={organization} copy={copy} colors={colors} />,
    [RECORD_TABS.data]: () => (
      <DataTab
        key={record.vault.id}
        record={record}
        organization={organization}
        copy={copy}
        colors={colors}
        canManage={canManage}
        onRename={(name) => organization.renameVault({ vaultId: record.vault.id, name })}
      />
    ),
  };

  return (
    <>
      <PeopleDialog
        isOpen
        title={record.vault.name}
        icon={LockOutlinedIcon}
        width="min(760px, 94vw)"
        bodyHeight={BODY_HEIGHT}
        colors={colors}
        copy={copy}
        onClose={onClose}
      >
        <PeopleTabs
          tabs={tabs}
          current={tab}
          onChange={setTab}
          label={record.vault.name}
          colors={colors}
          idPrefix="veripass-vault-record"
        />
        <Box
          role="tabpanel"
          id={`veripass-vault-record-panel-${tab}`}
          aria-labelledby={`veripass-vault-record-tab-${tab}`}
          className="veripass-d-flex veripass-flex-column"
          sx={{ gap: '14px' }}
        >
          {record.isLoading && tab !== RECORD_TABS.items ? (
            <PeopleSkeleton label={copy.loading.label} rows={4} colors={colors} />
          ) : (
            panels[tab]()
          )}
        </Box>
      </PeopleDialog>
      <VeripassOrganizationVaultRemove
        isOpen={Boolean(removing)}
        record={record}
        person={removing}
        copy={copy}
        colors={colors}
        onClose={() => setRemoving(null)}
        onRemove={organization.removeMember}
      />
    </>
  );
};
