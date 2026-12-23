import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import { useAuth } from '@hooks/useAuth.hook';
import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton, SecurityLoading } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import { emailOf, firstNameOf } from '@components/organization/start/shared/organization-flow';
import {
  PeopleEmpty,
  PeopleSkeleton,
  PeopleTabs,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { ITEM_KINDS } from '@/utils/vault-crypto';

import {
  VAULT_WIDE,
  VaultCard,
  VaultCentre,
  VaultHeading,
  VaultIconButton,
  VaultRoot,
  VaultText,
  VaultTitle,
  useVaultClipboard,
} from '../shared/elements/VeripassVaultElements.component';
import { useVaultBase, useVaultLook } from '../shared/useVaultServices.hook';
import { ITEM_TABS, VAULT_EVENTS, VAULT_STAGES, VAULT_SURFACES, VAULT_VIEWS } from '../shared/vault-flow';
import { useVault } from './useVault.hook';
import { VeripassVaultCreate } from './create/VeripassVaultCreate.component';
import { VeripassVaultEdit } from './edit/VeripassVaultEdit.component';
import { VeripassVaultImport } from './import/VeripassVaultImport.component';
import { VaultAddButton, VaultSearch, VeripassVaultList } from './list/VeripassVaultList.component';
import { VeripassVaultItem } from './preview/VeripassVaultItem.component';
import { VeripassVaultReport } from './report/VeripassVaultReport.component';
import { VeripassVaultSettings } from './settings/VeripassVaultSettings.component';
import { VeripassVaultRecover, VeripassVaultUnlock } from './unlock/VeripassVaultUnlock.component';

const NOTICE_SECONDS = 6;

/** A column of a fixed measure, centred: the create steps (720) and the unlock card (420). */
const Column = ({ width, children }) => (
  <Box
    className="veripass-d-flex veripass-flex-column"
    sx={{ gap: '16px', width: '100%', maxWidth: width, marginInline: 'auto' }}
  >
    {children}
  </Box>
);

/** A short notice that goes away by itself: «Copiado», «Guardado». */
function useVaultNotice() {
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timer = setTimeout(() => setNotice(''), NOTICE_SECONDS * 1000);

    return () => clearTimeout(timer);
  }, [notice]);

  return [notice, setNotice];
}

/**
 * The personal vault of veripass.me: passwords, secure notes and 6-digit codes, encrypted and
 * decrypted on this device. Narrow it is one column that moves between the list and an item; from
 * 1040 px of its own width it shows the list and the open item side by side.
 *
 * @param {Object} [props.ui] `{ copy, theme, securityCopy }` to change texts and colours.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.surface] Where actions of the device are reported from (`VAULT_SURFACES`).
 * @param {Function} [props.onEvent] Receives `(name, payload)` of `VAULT_EVENTS`; never a secret.
 */
export const VeripassVault = ({
  ui = null,
  locale = 'en',
  services = null,
  apiKey = '',
  environment = undefined,
  person = null,
  surface = VAULT_SURFACES.veripassMe,
  onEvent = null,
}) => {
  // -----------------------------------------------------
  // 1. Hooks
  // -----------------------------------------------------
  const auth = useAuth();
  const { copy, colors, securityCopy } = useVaultLook({ ui, locale });
  const base = useVaultBase({ services, apiKey, environment });
  const vault = useVault({
    services: base.services,
    guard: base.guard,
    surface,
    onEvent: useCallback((action, payload) => onEvent?.(VAULT_EVENTS[action] || action, payload), [onEvent]),
  });
  const [notice, setNotice] = useVaultNotice();
  const copyText = useVaultClipboard({ onCopied: () => setNotice(copy.list.clipboard) });

  // -----------------------------------------------------
  // 2. Models / State
  // -----------------------------------------------------
  const [view, setView] = useState(VAULT_VIEWS.list);
  const [openId, setOpenId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);
  const [itemNotice, setItemNotice] = useState('');
  const owner = useMemo(() => person || { email: emailOf(auth?.user), name: firstNameOf(auth?.user) }, [person, auth?.user]);
  const openEntry = vault.entries.find((entry) => entry.id === openId) || null;

  // -----------------------------------------------------
  // 3. Component Functions
  // -----------------------------------------------------
  const showList = () => {
    setView(VAULT_VIEWS.list);
    setOpenId(null);
  };

  const openItem = (id) => {
    setOpenId(id);
    setItemNotice('');
    setView(VAULT_VIEWS.item);
  };

  const itemOnSave = async ({ id, content }) => {
    const answer = await vault.saveItem({ id, content });

    if (answer.isStale) {
      setEditing(null);
      setItemNotice({ tone: 'warn', text: copy.item.stale });
      openItem(id);
      return answer;
    }

    if (answer.ok) {
      setEditing(null);
      openItem(answer.id);
      setItemNotice({ tone: 'done', text: copy.item.saved });
    }

    return answer;
  };

  const itemOnDelete = async (id) => {
    const name = vault.entries.find((entry) => entry.id === id)?.content.name || '';
    const answer = await vault.deleteItem(id);

    if (answer.ok) {
      showList();
      setNotice(fill(copy.item.deleted, { name }));
    }

    return answer;
  };

  const listOnCopy = ({ id, text, field }) => {
    copyText(text);
    vault.reportAction({ itemId: id, action: 'copied', field });
  };

  const reportOnChange = (entry) => {
    const site = entry.content.sites?.[0];

    if (site) {
      globalThis.open?.(/^https?:\/\//i.test(site) ? site : `https://${site}`, '_blank', 'noopener,noreferrer');
    }

    setEditing({ entry });
  };

  // -----------------------------------------------------
  // 4. Lifecycle
  // -----------------------------------------------------
  useEffect(() => {
    if (vault.stage !== VAULT_STAGES.ready) {
      setView(VAULT_VIEWS.list);
      setOpenId(null);
      setEditing(null);
      setIsImporting(false);
    }

    if (vault.stage !== VAULT_STAGES.locked) {
      setIsRecovering(false);
    }
  }, [vault.stage]);

  // -----------------------------------------------------
  // 5. UI States
  // -----------------------------------------------------
  const isReady = vault.stage === VAULT_STAGES.ready;
  const isList = view === VAULT_VIEWS.list || view === VAULT_VIEWS.item;
  const lockButton = (
    <VaultIconButton icon={LockOutlinedIcon} label={copy.heading.lock} colors={colors} onClick={() => vault.lock()} />
  );
  const settingsButton = (
    <VaultIconButton
      icon={SettingsOutlinedIcon}
      label={copy.heading.settings}
      colors={colors}
      onClick={() => setView(VAULT_VIEWS.settings)}
    />
  );
  const addButton = (withImport) => (
    <VaultAddButton
      copy={copy}
      colors={colors}
      onAdd={(kind) => setEditing({ kind })}
      onImport={withImport ? () => setIsImporting(true) : null}
    />
  );
  const importButton = (
    <SecurityButton colors={colors} lead={<FileUploadOutlinedIcon sx={{ fontSize: 16 }} />} onClick={() => setIsImporting(true)}>
      {copy.common.import}
    </SecurityButton>
  );
  const isEmpty = isReady && !vault.entries.length;
  const heading = (
    <VaultHeading
      title={copy.heading.title}
      lead={copy.heading.lead}
      colors={colors}
      actions={
        isReady ? (
          <>
            {!isEmpty && (
              <Box sx={{ gap: '8px', display: 'none', [VAULT_WIDE]: { display: 'flex' } }}>
                {importButton}
                {addButton(false)}
              </Box>
            )}
            {settingsButton}
            {lockButton}
          </>
        ) : null
      }
    />
  );
  const decrypting = (
    <>
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '8px' }}>
        <VaultSearch label={copy.list.search} value="" onChange={() => {}} colors={colors} />
        <SecurityButton kind="main" colors={colors} disabled lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}>
          {copy.list.add}
        </SecurityButton>
      </Box>
      <PeopleTabs
        label={copy.list.label}
        idPrefix="veripass-vault-loading"
        colors={colors}
        current={ITEM_TABS.all}
        onChange={() => {}}
        tabs={Object.values(ITEM_TABS).map((key) => ({ key, label: copy.list.tabs[key] }))}
      />
      <VaultText colors={colors} size={13}>
        {copy.loading.text}
      </VaultText>
      <PeopleSkeleton label={copy.loading.label} rows={6} height={42} colors={colors} />
    </>
  );

  const stages = {
    [VAULT_STAGES.checking]: () => <SecurityLoading label={copy.loading.label} colors={colors} rows={3} />,
    [VAULT_STAGES.opening]: () => decrypting,
    [VAULT_STAGES.unsupported]: () => (
      <VaultCard colors={colors} padding={24}>
        <VaultCentre>
          <ShieldOutlinedIcon aria-hidden="true" sx={{ fontSize: 28, color: colors.soft }} />
          <VaultTitle colors={colors}>{copy.unsupported.title}</VaultTitle>
          <VaultText colors={colors} align="center" sx={{ maxWidth: 420 }}>
            {copy.unsupported.text}
          </VaultText>
        </VaultCentre>
      </VaultCard>
    ),
    [VAULT_STAGES.failed]: () => (
      <VaultCard colors={colors} padding={28}>
        <PeopleEmpty
          icon={ReportProblemOutlinedIcon}
          title={copy.failed.title}
          text={copy.failed.text}
          colors={colors}
          action={
            <SecurityButton kind="main" colors={colors} onClick={vault.retry}>
              {copy.common.retry}
            </SecurityButton>
          }
        />
      </VaultCard>
    ),
    [VAULT_STAGES.none]: () => (
      <Column width={720}>
        <VeripassVaultCreate copy={copy} colors={colors} locale={locale} person={owner} onCreate={vault.create} />
      </Column>
    ),
    [VAULT_STAGES.recovering]: () => (
      <Column width={720}>
        <VeripassVaultCreate
          copy={copy}
          colors={colors}
          locale={locale}
          person={owner}
          isRecovery
          onCreate={vault.finishRecovery}
          onCancel={vault.cancelRecovery}
        />
      </Column>
    ),
    [VAULT_STAGES.locked]: () => (
      <Column width={420}>
        {isRecovering ? (
          <VeripassVaultRecover copy={copy} colors={colors} onRecover={vault.recover} onBack={() => setIsRecovering(false)} />
        ) : (
          <VeripassVaultUnlock
            copy={copy}
            colors={colors}
            itemCount={vault.itemCount}
            canUsePasskey={vault.canUsePasskey}
            lockReason={vault.lockReason}
            lockMinutes={vault.lockMinutes}
            waitSeconds={vault.waitSeconds}
            onUnlock={vault.unlock}
            onUnlockWithPasskey={vault.unlockWithPasskey}
            onRecover={() => setIsRecovering(true)}
          />
        )}
      </Column>
    ),
  };

  const listOf = (isWide) => (
    <VeripassVaultList
      entries={vault.entries}
      report={vault.report}
      copy={copy}
      colors={colors}
      lockMinutes={vault.lockMinutes}
      selectedId={isWide ? shownId : null}
      showAdd={!isWide}
      onAdd={(kind) => setEditing({ kind })}
      onImport={() => setIsImporting(true)}
      onOpen={openItem}
      onCopy={listOnCopy}
      onReport={() => setView(VAULT_VIEWS.report)}
    />
  );

  const empty = (
    <>
      <VaultCard colors={colors} padding={28}>
        <PeopleEmpty
          icon={LockOutlinedIcon}
          title={copy.empty.title}
          text={copy.empty.text}
          colors={colors}
          action={
            <Box className="veripass-d-flex veripass-flex-wrap veripass-justify-content-center" sx={{ gap: '8px' }}>
              {addButton(false)}
              {importButton}
            </Box>
          }
        />
      </VaultCard>
      <VaultText colors={colors} size={13}>
        {copy.device}
      </VaultText>
    </>
  );

  const itemOf = (entry, isWide) =>
    entry && (
      <VeripassVaultItem
        entry={entry}
        copy={copy}
        colors={colors}
        locale={locale}
        notice={itemNotice}
        showBack={!isWide}
        onBack={showList}
        onEdit={() => setEditing({ entry })}
        onDelete={itemOnDelete}
        onCopy={({ text }) => copyText(text)}
        onReport={vault.reportAction}
      />
    );

  const pageOf = (isWide) => {
    const back = { showBack: !isWide, onBack: showList };
    const pages = {
      [VAULT_VIEWS.report]: () => (
        <VeripassVaultReport
          entries={vault.entries}
          report={vault.report}
          copy={copy}
          colors={colors}
          {...back}
          onChange={reportOnChange}
        />
      ),
      [VAULT_VIEWS.settings]: () => (
        <VeripassVaultSettings
          vault={vault}
          copy={copy}
          colors={colors}
          locale={locale}
          person={owner}
          {...back}
          onNotice={setNotice}
        />
      ),
    };

    return pages[view]?.() || null;
  };

  const shownEntry = openEntry || vault.entries[0] || null;
  const shownId = shownEntry?.id || null;

  const ready = () => {
    if (isEmpty && isList) {
      return empty;
    }

    return (
      <>
        <Box sx={{ display: 'none', [VAULT_WIDE]: { display: 'block' } }}>
          {isList ? (
            <Box sx={{ display: 'grid', gridTemplateColumns: '380px minmax(0, 1fr)', gap: '16px', alignItems: 'start' }}>
              {listOf(true)}
              <VaultCard colors={colors} gap={12} padding={16}>
                {itemOf(shownEntry, true)}
              </VaultCard>
            </Box>
          ) : (
            <Column width={720}>
              {view === VAULT_VIEWS.settings ? (
                pageOf(true)
              ) : (
                <VaultCard colors={colors} gap={16} padding={24}>
                  {pageOf(true)}
                </VaultCard>
              )}
            </Column>
          )}
        </Box>
        <Box sx={{ [VAULT_WIDE]: { display: 'none' } }}>
          {view === VAULT_VIEWS.list ? (
            listOf(false)
          ) : view === VAULT_VIEWS.settings ? (
            pageOf(false)
          ) : (
            <VaultCard colors={colors} gap={14} padding={16}>
              {view === VAULT_VIEWS.item ? itemOf(openEntry, false) : pageOf(false)}
            </VaultCard>
          )}
        </Box>
      </>
    );
  };

  const isPhoneDetail = isReady && view !== VAULT_VIEWS.list;

  // -----------------------------------------------------
  // 6. Render
  // -----------------------------------------------------
  return (
    <VaultRoot colors={colors} className="veripass veripass-vault">
      <Box
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '18px', padding: '20px 16px', [VAULT_WIDE]: { padding: '28px 32px' } }}
      >
        <Box sx={isPhoneDetail ? { display: 'none', [VAULT_WIDE]: { display: 'block' } } : null}>{heading}</Box>
        {vault.secondsToLock !== null && isReady && (
          <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '10px' }}>
            <Box sx={{ flex: 1, minWidth: 220 }}>
              <AccessNotice tone="warn">{fill(copy.autolock.warning, { seconds: vault.secondsToLock })}</AccessNotice>
            </Box>
            <SecurityButton colors={colors} onClick={vault.keepOpen}>
              {copy.autolock.keepOpen}
            </SecurityButton>
          </Box>
        )}
        {notice && <AccessNotice tone="done">{notice}</AccessNotice>}
        {isReady ? ready() : stages[vault.stage]?.()}
      </Box>
      <VeripassVaultEdit
        isOpen={Boolean(editing)}
        entry={editing?.entry || null}
        kind={editing?.kind || ITEM_KINDS.password}
        copy={copy}
        colors={colors}
        locale={locale}
        onClose={() => setEditing(null)}
        onSave={itemOnSave}
      />
      <VeripassVaultImport
        isOpen={isImporting}
        entries={vault.entries}
        copy={copy}
        colors={colors}
        onClose={() => setIsImporting(false)}
        onImport={vault.importItems}
        onDone={(text) => {
          setIsImporting(false);
          setNotice(text);
        }}
      />
      <VeripassSecurityProof proof={base.proofDialog} copy={securityCopy} colors={colors} />
    </VaultRoot>
  );
};
