import React, { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined';
import DeleteForeverOutlinedIcon from '@mui/icons-material/DeleteForeverOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonRemoveOutlinedIcon from '@mui/icons-material/PersonRemoveOutlined';
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined';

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
import { ITEM_KINDS, writeCsv } from '@/utils/vault-crypto';

import {
  VaultCard,
  VaultCentre,
  VaultDanger,
  VaultIconTile,
  VaultList,
  VaultRow,
  VaultSpinner,
  VaultText,
  VaultTitle,
  saveFile,
} from '../../shared/elements/VeripassVaultElements.component';
import {
  GRANT_KINDS,
  VAULT_KINDS,
  VAULT_STAGES,
  VAULT_SURFACES,
  accessRowsOf,
  activityRowsOf,
  dayText,
  kindOf,
  momentText,
  nameOf,
  sortedEntries,
} from '../../shared/vault-flow';
import { VaultEntryTail, VaultSearch, rowTextsOf } from '../../personal/list/VeripassVaultList.component';
import { VeripassVaultEdit } from '../../personal/edit/VeripassVaultEdit.component';
import { VeripassVaultItem } from '../../personal/preview/VeripassVaultItem.component';
import { VeripassVaultUnlock } from '../../personal/unlock/VeripassVaultUnlock.component';
import { AccessOption, VaultLevelPicker, accessOptionsOf } from '../create/VeripassOrganizationVaultCreate.component';
import { RECORD_CONTENT, ROTATION_STAGES, ROTATION_STEPS } from '../useOrganizationVaults.hook';

export const RECORD_TABS = Object.freeze({ items: 'items', access: 'access', activity: 'activity', data: 'data' });
const BODY_HEIGHT = 560;
const LEVEL_WIDTH = 170;

/**
 * Where something happened, and the country: the browser and system, the extension on its browser or
 * veripass.me on its system, as the device reported it. Never the address.
 */
export function whereOf(
  entry,
  { locale, unknown, on = '{browser} on {system}', extension = 'Extension on {browser}', app = 'veripass.me on {system}' },
) {
  const device = deviceOf(entry?.device);
  const both = device.browser && device.system ? fill(on, { browser: device.browser, system: device.system }) : '';
  const bySurface = {
    [VAULT_SURFACES.extension]: device.browser ? fill(extension, { browser: device.browser }) : '',
    [VAULT_SURFACES.veripassMe]: device.system ? fill(app, { system: device.system }) : '',
  };
  const name = bySurface[nameOf(entry?.surface)] || both || device.browser || device.system;
  const country = countryOf(entry?.country, locale);

  return [name || unknown, country].filter(Boolean).join(', ');
}

/** The name a group shows: the team, or the whole organization. */
const groupNameOf = (grant, organization, copy) =>
  grant.kind === GRANT_KINDS.organization ? copy.orgCreate.everyoneOption : organization.teamOf(grant.id)?.name || '';

/** The toolbar of a tab: a search of at most 320 px, a count, and the actions at the right. */
const Toolbar = ({ search, count = '', actions = null }) => (
  <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '12px' }}>
    <Box sx={{ flex: 1, minWidth: 200, maxWidth: 320 }}>{search}</Box>
    {count}
    <Box sx={{ flex: 1 }} />
    {actions}
  </Box>
);

/* -----------------------------------------------------
 * Elementos
 * ----------------------------------------------------- */

const ItemsTab = ({ record, organization, copy, colors, personal, onCopy, onShare, onGoAccess, onNotice }) => {
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState(null);
  const [editing, setEditing] = useState(null);
  const readable = sortedEntries(
    record.items.filter((entry) => entry.content),
    organization.locale,
  );
  const shown = readable.filter((entry) => !search || entry.content.name?.toLowerCase().includes(search.toLowerCase()));
  const open = readable.find((entry) => entry.id === openId);
  const count = readable.length;
  const readOnlyReason = record.canEdit ? '' : copy.record.readOnlyItems;
  const states = {
    [RECORD_CONTENT.loading]: () => <PeopleSkeleton label={copy.loading.label} rows={4} colors={colors} />,
    [RECORD_CONTENT.notMember]: () => (
      <PeopleEmpty
        icon={LockOutlinedIcon}
        title={copy.record.notMemberTitle}
        text={copy.record.notMemberText}
        colors={colors}
        action={
          <PeopleButton colors={colors} onClick={onGoAccess}>
            {copy.record.goAccess}
          </PeopleButton>
        }
      />
    ),
    [RECORD_CONTENT.waitingKey]: () => (
      <PeopleEmpty icon={KeyOutlinedIcon} title={copy.record.waitingKeyTitle} text={copy.record.waitingKeyText} colors={colors} />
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
          itemCount={personal.itemCount}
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

  const copyOf = ({ id, text, field }) => {
    onCopy({ text });
    organization.reportAction({ itemId: id, action: 'copied', field });
  };

  const editOnSave = async ({ id, content }) => {
    const answer = await organization.saveItem({ id, content });

    if (answer.ok) {
      setEditing(null);
      setOpenId(answer.id);
      onNotice(copy.item.saved);
    }

    return answer;
  };

  const body = open ? (
    <VeripassVaultItem
      entry={open}
      copy={copy}
      colors={colors}
      locale={organization.locale}
      vaultName={record.vault.name}
      canEdit={record.canEdit}
      readOnlyReason={readOnlyReason}
      onBack={() => setOpenId(null)}
      onEdit={() => setEditing({ entry: open })}
      onDelete={async (id) => {
        const answer = await organization.deleteItem(id);

        if (answer.ok) {
          setOpenId(null);
        }

        return answer;
      }}
      onCopy={({ text }) => onCopy({ text })}
      onReport={organization.reportAction}
    />
  ) : (
    <>
      <Toolbar
        search={<VaultSearch label={copy.record.search} value={search} onChange={setSearch} colors={colors} />}
        count={
          <VaultText colors={colors} size={13} role="status">
            {count === 1 ? copy.organization.itemsOne : fill(copy.organization.items, { count })}
          </VaultText>
        }
        actions={
          <PeopleButton
            kind="main"
            colors={colors}
            lead={<ShareOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={onShare}
            reason={personal.stage === VAULT_STAGES.ready ? readOnlyReason : copy.share.noPersonal}
          >
            {copy.record.share}
          </PeopleButton>
        }
      />
      {readable.length ? (
        <VaultList label={copy.record.tabs.items}>
          {shown.map((entry) => (
            <VaultRow
              key={entry.id}
              content={entry.content}
              {...rowTextsOf({ ...entry, report: null, copy })}
              tail={<VaultEntryTail entry={entry} copy={copy} colors={colors} onCopy={copyOf} />}
              onOpen={() => setOpenId(entry.id)}
              colors={colors}
            />
          ))}
        </VaultList>
      ) : (
        <VaultText colors={colors}>{copy.record.emptyItems}</VaultText>
      )}
      {search && !shown.length && <VaultText colors={colors}>{fill(copy.organization.noMatches, { search })}</VaultText>}
      <VaultText colors={colors} size={13}>
        {copy.record.memberNote}
      </VaultText>
    </>
  );

  return (
    <>
      {body}
      <VeripassVaultEdit
        isOpen={Boolean(editing)}
        entry={editing?.entry || null}
        kind={editing?.entry?.content.kind || ITEM_KINDS.password}
        copy={copy}
        colors={colors}
        locale={organization.locale}
        onClose={() => setEditing(null)}
        onSave={editOnSave}
      />
    </>
  );
};

/* -----------------------------------------------------
 * Acceso
 * ----------------------------------------------------- */

/** While the key changes, and once it changed: what the person who left used, to change it. */
const RotationPanel = ({ rotation, record, copy, colors, locale }) => {
  if (rotation.stage === ROTATION_STAGES.rotating) {
    const total = rotation.total || record.items.length;
    const width = total ? Math.round((rotation.done / total) * 100) : 0;

    return (
      <VaultCard colors={colors} gap={16} padding={24} aria-busy="true">
        <VaultCentre gap={10}>
          <VaultSpinner colors={colors} label={copy.remove.rotatingTitle} />
          <VaultTitle colors={colors}>{copy.remove.rotatingTitle}</VaultTitle>
        </VaultCentre>
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
          <VaultText colors={colors} role="status" color={colors.ink}>
            {fill(copy.remove.progress, { done: rotation.done, total })}
          </VaultText>
          <Box sx={{ height: 6, borderRadius: '3px', backgroundColor: 'var(--veripass-ui-border, #e2e8f0)' }}>
            <Box sx={{ width: `${width}%`, height: '100%', borderRadius: '3px', backgroundColor: colors.accent }} />
          </Box>
        </Box>
        <Box
          component="ul"
          className="veripass-d-flex veripass-flex-column"
          sx={{ margin: 0, padding: 0, listStyle: 'none', gap: '4px' }}
        >
          {copy.remove.steps.map((text, index) => {
            const isDone = rotation.step > index + 1;

            return (
              <Box
                key={text}
                component="li"
                className="veripass-d-flex veripass-align-items-center"
                sx={{
                  gap: '8px',
                  fontSize: 13,
                  lineHeight: '18px',
                  color: isDone ? 'var(--veripass-ui-done-fg, #0f5f59)' : colors.soft,
                }}
              >
                <CheckOutlinedIcon aria-hidden="true" sx={{ fontSize: 16, visibility: isDone ? 'visible' : 'hidden' }} />
                {fill(text, { people: rotation.people })}
              </Box>
            );
          })}
        </Box>
        <VaultText colors={colors} size={13}>
          {copy.remove.rotatingNote}
        </VaultText>
      </VaultCard>
    );
  }

  const names = new Map(record.items.filter((entry) => entry.content).map((entry) => [entry.id, entry]));
  const used = (rotation.usedBy || []).filter((entry) => names.has(entry.item_id));
  const usedText = {
    copied: copy.remove.usedCopied,
    filled: copy.remove.usedFilled,
    shown: copy.remove.usedRevealed,
  };

  return (
    <>
      <AccessNotice tone="done">{fill(copy.remove.rotated, { name: rotation.name, people: rotation.people })}</AccessNotice>
      {rotation.usedBy && (
        <>
          <VaultTitle colors={colors}>{fill(copy.remove.usedTitle, { name: firstNameOf(rotation.name) })}</VaultTitle>
          {used.length ? (
            <VaultList label={fill(copy.remove.usedTitle, { name: firstNameOf(rotation.name) })}>
              {used.map((entry) => {
                const item = names.get(entry.item_id);
                const site = item.content.sites?.[0];

                return (
                  <VaultRow
                    key={entry.item_id}
                    content={item.content}
                    sub={fill(usedText[nameOf(entry.last_action)] || copy.remove.usedRevealed, {
                      date: dayText(entry.last_at, locale),
                    })}
                    tail={
                      <PeopleButton
                        colors={colors}
                        onClick={() =>
                          site &&
                          globalThis.open?.(
                            /^https?:\/\//i.test(site) ? site : `https://${site}`,
                            '_blank',
                            'noopener,noreferrer',
                          )
                        }
                      >
                        {copy.remove.change}
                      </PeopleButton>
                    }
                    colors={colors}
                  />
                );
              })}
            </VaultList>
          ) : (
            <VaultText colors={colors}>{fill(copy.remove.usedNone, { name: firstNameOf(rotation.name) })}</VaultText>
          )}
          {used.length > 0 && (
            <VaultText colors={colors} size={13}>
              {copy.remove.usedNote}
            </VaultText>
          )}
        </>
      )}
    </>
  );
};

const firstNameOf = (name = '') => String(name).trim().split(/\s+/)[0] || name;

const AccessRow = ({ row, organization, record, copy, colors, userId, canManage, hasKey, onLevel, onRemove }) => {
  const isYou = row.userId === userId;
  const viaName = row.via ? groupNameOf(row.via, organization, copy) : '';
  let lead;

  if (row.grant) {
    const size = organization.grantSizeOf(row.grant);
    const isWhole = row.grant.kind === GRANT_KINDS.organization;

    lead = (
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '10px', minWidth: 0 }}>
        <VaultIconTile icon={GroupsOutlinedIcon} colors={colors} />
        <Box className="veripass-d-flex veripass-flex-column" sx={{ minWidth: 0 }}>
          <Box component="span" sx={{ fontSize: 14, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
            {groupNameOf(row.grant, organization, copy)}
          </Box>
          <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
            {isWhole
              ? fill(copy.organization.people, { count: size })
              : fill(size === 1 ? copy.record.memberOne : copy.record.member, { count: size })}
          </Box>
        </Box>
      </Box>
    );
  } else {
    const person = organization.personOf(row.userId);
    const sub = row.via ? fill(copy.record.viaTeam, { email: person.email, team: viaName }) : person.email;

    lead = <PeoplePerson person={{ ...person, email: sub }} fallbackName={copy.record.unknownPerson} colors={colors} />;
  }

  const flag = isYou ? copy.record.you : row.isPending ? copy.record.waiting : '';
  const levelReason = !canManage
    ? copy.record.readOnlyAccess
    : row.via
      ? fill(copy.record.viaGroupLevel, { group: viaName })
      : '';
  const removeReason = isYou
    ? copy.record.removeYourself
    : !canManage
      ? copy.record.readOnlyAccess
      : row.via
        ? fill(copy.record.viaGroupRemove, { group: viaName })
        : row.isMember && !hasKey
          ? copy.record.removeNeedsKey
          : '';

  return (
    <Box
      component="li"
      className="veripass-d-flex veripass-align-items-center"
      sx={{ gap: '12px', padding: '8px 12px', borderRadius: '8px', backgroundColor: colors.subtle, flexWrap: 'wrap' }}
    >
      <Box sx={{ flex: 1, minWidth: 200 }}>{lead}</Box>
      {flag && (
        <Box
          component="span"
          sx={{
            flex: 'none',
            fontSize: 13,
            lineHeight: '18px',
            fontWeight: 600,
            color: row.isPending ? 'var(--veripass-ui-warn-fg, #92400e)' : colors.accent,
          }}
        >
          {flag}
        </Box>
      )}
      <Box sx={{ width: LEVEL_WIDTH, flex: 'none' }}>
        <VaultLevelPicker
          ariaLabel={fill(copy.record.canOf, {
            name: row.grant ? groupNameOf(row.grant, organization, copy) : organization.personOf(row.userId).name,
          })}
          value={row.level}
          reason={levelReason}
          isDense
          copy={copy}
          colors={colors}
          onChange={(level) => onLevel(row, level)}
        />
      </Box>
      <PeopleButton kind="danger" colors={colors} reason={removeReason} onClick={() => onRemove(row)}>
        {copy.record.remove}
      </PeopleButton>
    </Box>
  );
};

const AccessTab = ({ record, organization, copy, colors, userId, onRemove }) => {
  const [chosen, setChosen] = useState([]);
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const isTeam = kindOf(record.vault) === VAULT_KINDS.team;
  const teamGrant = record.grants.find((grant) => grant.kind === GRANT_KINDS.team);
  const team = organization.teamOf(isTeam ? record.vault.team_id : teamGrant?.id) || null;
  const canManage = record.canManage;
  const hasKey = record.content === RECORD_CONTENT.ready;
  const rows = useMemo(() => accessRowsOf(record), [record]);
  const taken = useMemo(
    () => [
      ...record.grants.map((grant) => (grant.kind === GRANT_KINDS.organization ? 'organization' : `team-${grant.id}`)),
      ...record.members.map((member) => `person-${member.user_id}`),
      ...record.pending.map((entry) => `person-${entry.user_id}`),
      ...chosen.map((option) => option.key),
    ],
    [record, chosen],
  );
  const options = useMemo(
    () =>
      accessOptionsOf({
        teams: organization.teams,
        people: organization.people,
        teamMembersOf: organization.teamMembersOf,
        organizationSize: organization.people.length,
        copy,
        excludeKeys: taken,
        onlyUserIds: isTeam ? organization.teamMembersOf(record.vault.team_id) : null,
      }),
    [organization, copy, taken, isTeam, record.vault.team_id],
  );
  const addReason = !canManage ? copy.record.readOnlyAccess : chosen.length ? '' : copy.record.addReason;
  const departed = record.departed.map((entry) => organization.personOf(entry.user_id));

  const addOnClick = async () => {
    setIsBusy(true);

    const answer = await organization.addAccess({ options: chosen });

    setIsBusy(false);
    setChosen([]);
    setNotice(
      answer.failed.length
        ? { tone: 'error', text: copy.record.failed }
        : { tone: 'done', text: answer.waiting.length ? copy.record.accessWaiting : copy.record.accessChanged },
    );
  };

  const levelOnChange = async (row, level) => {
    const answer = await organization.changeLevel({ row, level });

    setNotice(answer.ok ? { tone: 'done', text: copy.record.accessChanged } : { tone: 'error', text: copy.record.failed });
  };

  if (organization.rotation?.vaultId === record.vault.id) {
    return (
      <RotationPanel rotation={organization.rotation} record={record} copy={copy} colors={colors} locale={organization.locale} />
    );
  }

  return (
    <>
      <Box className="veripass-d-flex veripass-align-items-end" sx={{ gap: '10px' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <PeopleAutocomplete
            multiple
            label={copy.record.add}
            placeholder={copy.orgCreate.whoPlaceholder}
            options={options}
            value={chosen}
            filterSelectedOptions
            disabled={!canManage}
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
        <PeopleButton
          kind="main"
          colors={colors}
          isBusy={isBusy}
          reason={addReason}
          lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
          onClick={addOnClick}
        >
          {copy.record.addAction}
        </PeopleButton>
      </Box>
      {notice && <AccessNotice tone={notice.tone}>{notice.text}</AccessNotice>}
      {departed.length > 0 && !(canManage && hasKey) && (
        <AccessNotice tone="warn">
          {fill(departed.length === 1 ? copy.record.departedOne : copy.record.departed, {
            name: departed[0].name || departed[0].email || copy.record.unknownPerson,
            count: departed.length,
          })}
        </AccessNotice>
      )}
      <Box
        component="ul"
        aria-label={copy.record.tabs.access}
        className="veripass-d-flex veripass-flex-column"
        sx={{ margin: 0, padding: 0, listStyle: 'none', gap: '4px' }}
      >
        {rows.map((row) => (
          <AccessRow
            key={row.key}
            row={row}
            organization={organization}
            record={record}
            copy={copy}
            colors={colors}
            userId={userId}
            canManage={canManage}
            hasKey={hasKey}
            onLevel={levelOnChange}
            onRemove={onRemove}
          />
        ))}
      </Box>
      <VaultText colors={colors} size={13}>
        {team ? fill(copy.record.accessNote, { team: team.name }) : copy.record.accessNoteNoTeam}
      </VaultText>
    </>
  );
};

/* -----------------------------------------------------
 * Actividad
 * ----------------------------------------------------- */

const ActivityTab = ({ record, organization, copy, colors }) => {
  const [search, setSearch] = useState('');
  const itemNames = useMemo(
    () => new Map(record.items.filter((entry) => entry.content).map((entry) => [entry.id, entry.content.name])),
    [record.items],
  );
  const all = activityRowsOf({
    activity: record.activity,
    itemNames,
    describeWhere: (entry) =>
      whereOf(entry, {
        locale: organization.locale,
        unknown: copy.record.unknownDevice,
        on: copy.record.deviceOn,
        extension: copy.record.deviceExtension,
        app: copy.record.deviceApp,
      }),
  }).map((row) => ({ ...row, person: organization.personOf(row.userId) }));
  const rows = all.filter(
    (row) => !search || `${row.person.name} ${row.person.email}`.toLowerCase().includes(search.toLowerCase()),
  );
  const itemText = (row) =>
    row.itemId ? row.itemName || fill(copy.common.unknownItem, { number: row.itemId.slice(-4) }) : copy.record.noItem;
  const whenText = (row) =>
    momentText(row.when, {
      locale: organization.locale,
      today: copy.common.today,
      yesterday: copy.common.yesterday,
      isPrecise: true,
    });
  const whatText = (row) =>
    fill(copy.record.actions[row.action] || '', {
      name: organization.personOf(row.subjectId).name || copy.record.unknownPerson,
    });

  const exportOnClick = () => {
    const columns = copy.record.activityColumns;
    const text = writeCsv([
      [columns.who, columns.what, columns.item, columns.where, columns.when],
      ...all.map((row) => [row.person.name || row.person.email, whatText(row), itemText(row), row.where, whenText(row)]),
    ]);

    saveFile({
      bytes: new TextEncoder().encode(text),
      name: fill(copy.record.activityFile, { name: record.vault.name }),
      type: 'text/csv',
    });
  };

  return (
    <>
      <Toolbar
        search={<VaultSearch label={copy.record.activitySearch} value={search} onChange={setSearch} colors={colors} />}
        count={
          <VaultText colors={colors} size={13}>
            {copy.record.activityRange}
          </VaultText>
        }
        actions={
          <PeopleButton
            colors={colors}
            lead={<FileDownloadOutlinedIcon sx={{ fontSize: 16 }} />}
            reason={all.length ? '' : copy.record.activityEmpty}
            onClick={exportOnClick}
          >
            {copy.record.activityExport}
          </PeopleButton>
        }
      />
      {all.length ? (
        <PeopleTable
          label={copy.record.activityLabel}
          columns={[
            { key: 'who', title: copy.record.activityColumns.who },
            { key: 'what', title: copy.record.activityColumns.what },
            { key: 'item', title: copy.record.activityColumns.item, isHiddenNarrow: true },
            { key: 'where', title: copy.record.activityColumns.where, isHiddenNarrow: true },
            { key: 'when', title: copy.record.activityColumns.when },
          ]}
          template="minmax(0, 1.1fr) minmax(0, 1.3fr) minmax(0, 1.2fr) minmax(0, 1.3fr) minmax(0, 0.9fr)"
          rows={rows.map((row) => ({
            key: row.id,
            cells: [
              <PeoplePerson
                key="who"
                person={{ ...row.person, email: '' }}
                size={28}
                fallbackName={copy.record.unknownPerson}
                colors={colors}
              />,
              whatText(row),
              <Box key="item" component="span" sx={{ color: colors.soft }}>
                {itemText(row)}
              </Box>,
              row.where,
              whenText(row),
            ],
          }))}
          colors={colors}
        />
      ) : (
        <VaultText colors={colors}>{copy.record.activityEmpty}</VaultText>
      )}
      <VaultText colors={colors} size={13}>
        {copy.record.activityNote}
      </VaultText>
    </>
  );
};

/* -----------------------------------------------------
 * Datos
 * ----------------------------------------------------- */

const VaultEditDataDialog = ({ isOpen, vault, copy, colors, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const reason = name.trim() ? '' : copy.orgCreate.reason;

  useEffect(() => {
    if (isOpen) {
      setName(vault?.name || '');
      setDescription(vault?.description || '');
      setFailure('');
    }
  }, [isOpen, vault]);

  const onSubmit = async () => {
    if (reason) {
      return;
    }

    setIsBusy(true);

    const answer = await onSave({ name: name.trim(), description: description.trim() });

    setIsBusy(false);

    if (answer.ok) {
      onClose(true);
      return;
    }

    if (!answer.isCancelled) {
      setFailure(copy.record.failed);
    }
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.record.editTitle}
      icon={EditOutlinedIcon}
      width={560}
      canClose={!isBusy}
      keepsTyped
      colors={colors}
      copy={copy}
      onClose={() => onClose(false)}
      onSubmit={onSubmit}
      actions={
        <>
          <PeopleButton colors={colors} onClick={() => onClose(false)}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton kind="main" type="submit" colors={colors} isBusy={isBusy} reason={reason}>
            {copy.common.save}
          </PeopleButton>
        </>
      }
    >
      <PeopleField label={copy.record.dataName} value={name} onChange={(event) => setName(event.target.value)} colors={colors} />
      <PeopleField
        label={copy.record.dataPurpose}
        value={description}
        isMultiline
        inputProps={{ maxLength: 500 }}
        onChange={(event) => setDescription(event.target.value)}
        colors={colors}
      />
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
    </PeopleDialog>
  );
};

/** Deleting a shared vault: the consequence in red and its name to type. It asks for a recent proof. */
export const VaultDeleteSharedDialog = ({ isOpen, vault, copy, colors, onClose, onDelete }) => {
  const [typed, setTyped] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const name = vault?.name || '';
  const isTyped = typed.trim().toLowerCase() === name.trim().toLowerCase();

  useEffect(() => {
    setTyped('');
    setFailure('');
  }, [isOpen]);

  const onSubmit = async () => {
    if (!isTyped) {
      return;
    }

    setIsBusy(true);

    const answer = await onDelete();

    setIsBusy(false);

    if (!answer.ok && !answer.isCancelled) {
      setFailure(copy.record.failed);
    }
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={fill(copy.record.deleteTitle, { name })}
      icon={DeleteForeverOutlinedIcon}
      width={560}
      canClose={!isBusy}
      colors={colors}
      copy={copy}
      onClose={onClose}
      onSubmit={onSubmit}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton
            kind="danger"
            type="submit"
            colors={colors}
            isBusy={isBusy}
            reason={isTyped ? '' : fill(copy.record.deleteType, { name })}
          >
            {copy.record.deleteVault}
          </PeopleButton>
        </>
      }
    >
      <VaultDanger colors={colors}>{copy.record.deleteNote}</VaultDanger>
      <PeopleField
        label={fill(copy.record.deleteType, { name })}
        value={typed}
        error={failure}
        onChange={(event) => setTyped(event.target.value)}
        colors={colors}
      />
    </PeopleDialog>
  );
};

const DataTab = ({ record, organization, copy, colors, onNotice }) => {
  const [dialog, setDialog] = useState(null);
  const vault = record.vault;
  const creator = organization.personOf(vault.created_by || vault.owner_user_id);
  const manageReason = record.canManage ? '' : copy.record.readOnlyAccess;
  const deleteReason = organization.isAdministrator ? '' : copy.record.deleteNeedsAdmin;

  return (
    <>
      <PeopleFacts
        colors={colors}
        emptyText={copy.record.noPurpose}
        facts={[
          { key: 'name', label: copy.record.dataName, value: vault.name },
          { key: 'purpose', label: copy.record.dataPurpose, value: vault.description || copy.record.noPurpose },
          {
            key: 'created',
            label: copy.record.dataCreated,
            value: fill(copy.record.dataCreatedBy, {
              date: dayText(vault.created, organization.locale),
              name: creator.name || copy.record.unknownPerson,
            }),
          },
          {
            key: 'key',
            label: copy.record.dataKey,
            value: vault.rotated_at
              ? fill(copy.record.dataKeyChanged, {
                  when: momentText(vault.rotated_at, {
                    locale: organization.locale,
                    today: copy.common.todayLower,
                    yesterday: copy.common.yesterdayLower,
                  }),
                })
              : copy.record.dataKeyNever,
          },
        ]}
      />
      <Box className="veripass-d-flex veripass-flex-wrap" sx={{ gap: '10px' }}>
        <PeopleButton
          colors={colors}
          reason={manageReason}
          lead={<EditOutlinedIcon sx={{ fontSize: 16 }} />}
          onClick={() => setDialog('edit')}
        >
          {copy.common.edit}
        </PeopleButton>
        <PeopleButton kind="danger" colors={colors} reason={deleteReason} onClick={() => setDialog('delete')}>
          {copy.record.deleteVault}
        </PeopleButton>
      </Box>
      <VaultText colors={colors} size={13}>
        {copy.record.deleteNote}
      </VaultText>
      <VaultEditDataDialog
        isOpen={dialog === 'edit'}
        vault={vault}
        copy={copy}
        colors={colors}
        onClose={(isSaved) => {
          setDialog(null);

          if (isSaved) {
            onNotice(copy.record.saved);
          }
        }}
        onSave={(changes) => organization.updateVault({ vaultId: vault.id, ...changes })}
      />
      <VaultDeleteSharedDialog
        isOpen={dialog === 'delete'}
        vault={vault}
        copy={copy}
        colors={colors}
        onClose={() => setDialog(null)}
        onDelete={async () => {
          const answer = await organization.deleteVault(vault.id);

          if (answer.ok) {
            onNotice(fill(copy.record.deleted, { name: vault.name }));
          }

          return answer;
        }}
      />
    </>
  );
};

/* -----------------------------------------------------
 * Quitar
 * ----------------------------------------------------- */

/**
 * Removing someone who holds the key, or a group: what it means in plain words, with the number of
 * items and of people who stay. Confirming changes the key on this device; the record shows it.
 */
export const VeripassOrganizationVaultRemove = ({ isOpen, record, name, leaving = 1, copy, colors, onClose, onRemove }) => {
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const people = Math.max(0, (record?.members.length || 0) - leaving);
  const items = record?.items.length || 0;

  useEffect(() => {
    if (isOpen) {
      setIsBusy(false);
      setFailure('');
    }
  }, [isOpen]);

  const removeOnClick = async () => {
    setIsBusy(true);
    setFailure('');

    const outcome = await onRemove();

    setIsBusy(false);

    if (outcome.ok || outcome.isCancelled) {
      return;
    }

    setFailure(
      outcome.isStale
        ? copy.remove.stale
        : outcome.error === 'without_key'
          ? copy.remove.withoutKey
          : fill(copy.remove.failed, { name }),
    );
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={fill(copy.remove.title, { name })}
      icon={PersonRemoveOutlinedIcon}
      width={560}
      canClose={!isBusy}
      colors={colors}
      copy={copy}
      onClose={onClose}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose} disabled={isBusy}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton kind="danger" colors={colors} isBusy={isBusy} onClick={removeOnClick}>
            {copy.remove.action}
          </PeopleButton>
        </>
      }
    >
      <VaultText colors={colors} color={colors.ink}>
        {fill(copy.remove.lead, { name })}
      </VaultText>
      <AccessNotice tone="warn">{fill(copy.remove.warn, { items, people })}</AccessNotice>
      <VaultText colors={colors} size={13}>
        {fill(copy.remove.after, { name: firstNameOf(name) })}
      </VaultText>
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
    </PeopleDialog>
  );
};

/* -----------------------------------------------------
 * The record
 * ----------------------------------------------------- */

/**
 * The record of a shared vault: its items for a member, who has access and what each can do, the
 * activity without content, and its details. The size of the dialog does not change between tabs.
 */
export const VeripassOrganizationVaultRecord = ({
  organization,
  personal,
  copy,
  colors,
  userId,
  onClose,
  onCopy,
  onShare,
  onNotice = () => {},
}) => {
  const [tab, setTab] = useState(RECORD_TABS.items);
  const [removing, setRemoving] = useState(null);
  const [failure, setFailure] = useState('');
  const record = organization.record;

  useEffect(() => {
    setTab(RECORD_TABS.items);
    setFailure('');
  }, [record?.vault?.id]);

  useEffect(() => {
    if (organization.rotation?.stage === ROTATION_STAGES.rotating) {
      setTab(RECORD_TABS.access);
    }
  }, [organization.rotation?.stage]);

  if (!record) {
    return null;
  }

  const tabOnChange = (next) => {
    if (organization.rotation?.stage === ROTATION_STAGES.rotated) {
      organization.dismissRotation();
    }

    setTab(next);
  };

  const removeOnClick = async (row) => {
    if (row.isPending && !row.via) {
      await organization.removePending(row.userId);
      return;
    }

    const isGroup = Boolean(row.grant);

    setRemoving({
      row,
      name: isGroup
        ? groupNameOf(row.grant, organization, copy)
        : organization.personOf(row.userId).name || copy.record.unknownPerson,
      leaving: isGroup ? Math.max(1, organization.grantSizeOf(row.grant)) : 1,
    });
  };

  const count = record.items.filter((entry) => entry.content).length || Number(record.vault.item_count) || 0;
  const lead = fill(copy.record.lead, {
    who: organization.summaryOf(record.vault),
    items: count === 1 ? copy.organization.itemsOne : fill(copy.organization.items, { count }),
  });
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
        organization={organization}
        copy={copy}
        colors={colors}
        personal={personal}
        onCopy={onCopy}
        onShare={onShare}
        onNotice={onNotice}
        onGoAccess={() => setTab(RECORD_TABS.access)}
      />
    ),
    [RECORD_TABS.access]: () => (
      <AccessTab
        record={record}
        organization={organization}
        copy={copy}
        colors={colors}
        userId={userId}
        onRemove={removeOnClick}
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
        onNotice={onNotice}
      />
    ),
  };
  const isRotating = organization.rotation?.stage === ROTATION_STAGES.rotating;

  return (
    <>
      <PeopleDialog
        isOpen
        title={record.vault.name}
        lead={lead}
        icon={LockOutlinedIcon}
        width="min(760px, 94vw)"
        bodyHeight={BODY_HEIGHT}
        canClose={!isRotating}
        colors={colors}
        copy={copy}
        onClose={onClose}
      >
        <PeopleTabs
          tabs={tabs}
          current={tab}
          onChange={tabOnChange}
          label={record.vault.name}
          colors={colors}
          idPrefix="veripass-vault-record"
        />
        {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
        <Box
          role="tabpanel"
          id={`veripass-vault-record-panel-${tab}`}
          aria-labelledby={`veripass-vault-record-tab-${tab}`}
          className="veripass-d-flex veripass-flex-column"
          sx={{ gap: '14px', overflowY: 'auto', minHeight: 0, flex: 1 }}
        >
          {record.isLoading && tab !== RECORD_TABS.items && !organization.rotation ? (
            <PeopleSkeleton label={copy.loading.label} rows={4} colors={colors} />
          ) : (
            panels[tab]()
          )}
        </Box>
      </PeopleDialog>
      <VeripassOrganizationVaultRemove
        isOpen={Boolean(removing)}
        record={record}
        name={removing?.name || ''}
        leaving={removing?.leaving || 1}
        copy={copy}
        colors={colors}
        onClose={() => setRemoving(null)}
        onRemove={async () => {
          const target = removing;

          setRemoving(null);
          setFailure('');
          setTab(RECORD_TABS.access);

          const outcome = await organization.removeAccess({ row: target.row, name: target.name });

          if (!outcome.ok && !outcome.isCancelled) {
            setFailure(
              outcome.isStale
                ? copy.remove.stale
                : outcome.error === 'without_key'
                  ? copy.remove.withoutKey
                  : fill(copy.remove.failed, { name: target.name }),
            );
          }

          return outcome;
        }}
      />
    </>
  );
};
