import React, { useMemo, useState } from 'react';
import { Box, InputAdornment, Menu, MenuItem } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

import { floatingPaperOf } from '@components/auth/access/shared/access-theme';
import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { PeopleField, PeopleTabs } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { ITEM_KINDS, hasCode, itemMatches } from '@/utils/vault-crypto';

import {
  VAULT_TONES,
  VaultIconButton,
  VaultList,
  VaultLiveCode,
  VaultRow,
  VaultText,
} from '../../shared/elements/VeripassVaultElements.component';
import { DEVICE_FIELDS, ITEM_TABS, entriesOfTab, tabCountsOf } from '../../shared/vault-flow';

/** What a row says under the name and what it warns about. */
export function rowTextsOf({ content, id, report, copy }) {
  const reason = report?.reasonOf(id);
  const warn =
    reason === 'reused' ? fill(copy.list.reused, { count: report.reusedCountOf(id) }) : reason === 'weak' ? copy.list.weak : '';

  return { sub: content.kind === ITEM_KINDS.note ? copy.list.secureNote : content.username || content.sites?.[0] || '', warn };
}

/** «Agregar» and its menu: a password, a secure note or a 6-digit code; with `onImport`, also importing. */
export const VaultAddButton = ({ copy, colors, onAdd, onImport = null, sx = null }) => {
  const [anchor, setAnchor] = useState(null);
  const choose = (kind) => {
    setAnchor(null);
    onAdd(kind);
  };

  return (
    <>
      <SecurityButton
        kind="main"
        colors={colors}
        lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor) || undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={sx}
      >
        {copy.list.add}
      </SecurityButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            className: 'veripass',
            sx: { ...floatingPaperOf(colors), marginTop: '4px', borderRadius: '10px', fontFamily: 'inherit', minWidth: 200 },
          },
        }}
      >
        <MenuItem onClick={() => choose(ITEM_KINDS.password)}>{copy.list.addPassword}</MenuItem>
        <MenuItem onClick={() => choose(ITEM_KINDS.note)}>{copy.list.addNote}</MenuItem>
        <MenuItem onClick={() => choose(ITEM_KINDS.code)}>{copy.list.addCode}</MenuItem>
        {onImport && (
          <MenuItem
            onClick={() => {
              setAnchor(null);
              onImport();
            }}
          >
            {copy.list.addImport}
          </MenuItem>
        )}
      </Menu>
    </>
  );
};

/**
 * The right end of a row: a code item shows its code live (tapping copies it); a password or a note
 * has its copy button. `onCopy({ id, text, field })` gets which part was copied, never more.
 */
export const VaultEntryTail = ({ entry, copy, colors, onCopy }) => {
  const { id, content } = entry;

  if (content.kind === ITEM_KINDS.code && hasCode(content)) {
    return (
      <VaultLiveCode
        totp={content.totp}
        copy={copy}
        colors={colors}
        onCopy={(code) => onCopy({ id, text: code, field: DEVICE_FIELDS.code })}
      />
    );
  }

  const isNote = content.kind === ITEM_KINDS.note;

  return (
    <VaultIconButton
      icon={ContentCopyOutlinedIcon}
      label={isNote ? copy.list.copyNote : copy.list.copyPassword}
      tone="quiet"
      size={30}
      colors={colors}
      onClick={() =>
        onCopy({
          id,
          text: isNote ? content.text : content.password,
          field: isNote ? DEVICE_FIELDS.note : DEVICE_FIELDS.password,
        })
      }
    />
  );
};

/** The search field of the vault. */
export const VaultSearch = ({ label, value, onChange, colors }) => (
  <PeopleField
    isDense
    type="search"
    placeholder={label}
    value={value}
    colors={colors}
    inputProps={{ 'aria-label': label }}
    InputProps={{
      startAdornment: (
        <InputAdornment position="start">
          <SearchOutlinedIcon sx={{ fontSize: 16, color: colors.soft }} />
        </InputAdornment>
      ),
    }}
    onChange={(event) => onChange(event.target.value)}
    sx={{ flex: 1, minWidth: 0 }}
  />
);

/**
 * The list of the vault: search, tabs by kind with their count, the warning that leads to the
 * report, a dense list and how long it stays open. A password is copied with the button at its right
 * and the clipboard is cleared after 30 seconds; a code is shown live and copied by tapping it.
 */
export const VeripassVaultList = ({
  entries,
  report,
  copy,
  colors,
  lockMinutes,
  selectedId = null,
  showAdd = true,
  onAdd,
  onImport = null,
  onOpen,
  onCopy,
  onReport,
}) => {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState(ITEM_TABS.all);
  const counts = useMemo(() => tabCountsOf(entries), [entries]);
  const shown = useMemo(
    () => entriesOfTab(entries, tab).filter(({ content }) => itemMatches(content, search)),
    [entries, tab, search],
  );
  const flagged = report.flagged.size;
  const footer = fill(entries.length === 1 ? copy.list.footerOne : copy.list.footer, {
    count: entries.length,
    minutes: lockMinutes,
  });

  const tailOf = (entry) => <VaultEntryTail entry={entry} copy={copy} colors={colors} onCopy={onCopy} />;

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '12px', minWidth: 0 }}>
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '8px' }}>
        <VaultSearch label={copy.list.search} value={search} onChange={setSearch} colors={colors} />
        {showAdd && <VaultAddButton copy={copy} colors={colors} onAdd={onAdd} onImport={onImport} />}
      </Box>
      <PeopleTabs
        label={copy.list.label}
        idPrefix="veripass-vault-list"
        colors={colors}
        current={tab}
        onChange={setTab}
        tabs={Object.values(ITEM_TABS).map((key) => ({
          key,
          label: fill(copy.list.tab, { label: copy.list.tabs[key], count: counts[key] }),
        }))}
      />
      {flagged > 0 && (
        <Box
          role="status"
          className="veripass-d-flex veripass-align-items-start"
          sx={{
            gap: '10px',
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: 'var(--veripass-ui-warn-bg, #fffbeb)',
            color: VAULT_TONES.warn,
            fontSize: 14,
            lineHeight: '20px',
          }}
        >
          <ReportProblemOutlinedIcon aria-hidden="true" sx={{ fontSize: 18, marginTop: '1px' }} />
          <Box component="span" sx={{ flex: 1 }}>
            {flagged === 1 ? copy.list.reportOne : fill(copy.list.report, { count: flagged })}{' '}
            <Box
              component="button"
              type="button"
              onClick={onReport}
              sx={{
                padding: 0,
                border: 0,
                background: 'none',
                font: 'inherit',
                fontWeight: 700,
                color: VAULT_TONES.warn,
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              {copy.list.reportLink}
            </Box>
          </Box>
        </Box>
      )}
      <Box
        role="tabpanel"
        id={`veripass-vault-list-panel-${tab}`}
        aria-labelledby={`veripass-vault-list-tab-${tab}`}
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '12px' }}
      >
        {shown.length ? (
          <VaultList label={copy.list.label}>
            {shown.map((entry) => (
              <VaultRow
                key={entry.id}
                content={entry.content}
                {...rowTextsOf({ ...entry, report, copy })}
                isSelected={entry.id === selectedId}
                tail={tailOf(entry)}
                colors={colors}
                onOpen={() => onOpen(entry.id)}
              />
            ))}
          </VaultList>
        ) : (
          search.trim() && (
            <VaultText colors={colors} role="status" sx={{ padding: '12px 8px' }}>
              {fill(copy.list.noMatches, { search: search.trim() })}
            </VaultText>
          )
        )}
        <VaultText colors={colors} size={13}>
          {tab === ITEM_TABS.codes ? copy.list.codesHint : footer}
        </VaultText>
      </Box>
    </Box>
  );
};
