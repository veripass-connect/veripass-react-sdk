import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';

import { useAuth } from '@hooks/useAuth.hook';
import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityButton,
  SecurityFailure,
  SecurityLoading,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import { emailOf, firstNameOf } from '@components/organization/start/shared/organization-flow';
import { ITEM_KINDS } from '@/utils/vault-crypto';

import {
  VAULT_WIDE,
  VaultCard,
  VaultCentre,
  VaultHeading,
  VaultIconButton,
  VaultRoot,
  VaultSpinner,
  VaultText,
  VaultTitle,
  useVaultClipboard,
} from '../shared/elements/VeripassVaultElements.component';
import { useVaultBase, useVaultLook } from '../shared/useVaultServices.hook';
import { VAULT_EVENTS, VAULT_STAGES, VAULT_VIEWS } from '../shared/vault-flow';
import { useVault } from './useVault.hook';
import { VeripassVaultCreate } from './create/VeripassVaultCreate.component';
import { VeripassVaultEdit } from './edit/VeripassVaultEdit.component';
import { VeripassVaultImport } from './import/VeripassVaultImport.component';
import { VaultAddButton, VeripassVaultList } from './list/VeripassVaultList.component';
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
 * @param {string} [props.locale='en'] `en` or `es`.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {Function} [props.onEvent] Receives `(name, payload)` of `VAULT_EVENTS`; never a secret.
 */
export const VeripassVault = ({
  ui = null,
  locale = 'en',
  services = null,
  apiKey = '',
  environment = undefined,
  person = null,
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
  const heading = (
    <VaultHeading
      title={copy.heading.title}
      lead={copy.heading.lead}
      colors={colors}
      actions={
        isReady ? (
          <>
            <VaultIconButton
              icon={FileUploadOutlinedIcon}
              label={copy.common.import}
              colors={colors}
              onClick={() => setIsImporting(true)}
            />
            <VaultIconButton
              icon={SettingsOutlinedIcon}
              label={copy.heading.settings}
              colors={colors}
              onClick={() => setView(VAULT_VIEWS.settings)}
            />
            <VaultIconButton icon={LockOutlinedIcon} label={copy.heading.lock} colors={colors} onClick={() => vault.lock()} />
          </>
        ) : null
      }
    />
  );

  const stages = {
    [VAULT_STAGES.checking]: () => <SecurityLoading label={copy.loading.label} colors={colors} rows={3} />,
    [VAULT_STAGES.opening]: () => (
      <VaultCard colors={colors} padding={28} aria-busy="true">
        <VaultCentre>
          <VaultSpinner colors={colors} label={copy.loading.label} />
          <VaultText colors={colors} align="center">
            {copy.loading.text}
          </VaultText>
        </VaultCentre>
      </VaultCard>
    ),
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
      <VaultCard colors={colors} padding={20}>
        <VaultTitle colors={colors}>{copy.failed.title}</VaultTitle>
        <SecurityFailure message={copy.failed.text} retryLabel={copy.common.retry} onRetry={vault.retry} colors={colors} />
      </VaultCard>
    ),
    [VAULT_STAGES.none]: () => (
      <Column width={720}>
        <VeripassVaultCreate copy={copy} colors={colors} locale={locale} person={owner} onCreate={vault.create} />
        <VaultText colors={colors} size={13}>
          {copy.device}
        </VaultText>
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
        <VaultText colors={colors} size={13} align="center">
          {copy.device}
        </VaultText>
      </Column>
    ),
  };

  const list = (
    <VeripassVaultList
      entries={vault.entries}
      report={vault.report}
      copy={copy}
      colors={colors}
      lockMinutes={vault.lockMinutes}
      selectedId={openId}
      onAdd={(kind) => setEditing({ kind })}
      onOpen={openItem}
      onCopy={({ text }) => copyText(text)}
      onReport={() => setView(VAULT_VIEWS.report)}
    />
  );

  const empty = (
    <VaultCard colors={colors} padding={24}>
      <VaultCentre>
        <VaultTitle colors={colors}>{copy.empty.title}</VaultTitle>
        <VaultText colors={colors} align="center" sx={{ maxWidth: 380 }}>
          {copy.empty.text}
        </VaultText>
        <Box className="veripass-d-flex veripass-flex-wrap veripass-justify-content-center" sx={{ gap: '8px' }}>
          <VaultAddButton copy={copy} colors={colors} onAdd={(kind) => setEditing({ kind })} />
          <SecurityButton
            colors={colors}
            lead={<FileUploadOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => setIsImporting(true)}
          >
            {copy.common.import}
          </SecurityButton>
        </Box>
      </VaultCentre>
    </VaultCard>
  );

  const detailOf = (isWide) => {
    const back = { showBack: !isWide, onBack: showList };
    const details = {
      [VAULT_VIEWS.item]: () =>
        openEntry && (
          <VeripassVaultItem
            entry={openEntry}
            copy={copy}
            colors={colors}
            locale={locale}
            notice={itemNotice}
            {...back}
            onEdit={() => setEditing({ entry: openEntry })}
            onDelete={itemOnDelete}
            onCopy={({ text }) => copyText(text)}
          />
        ),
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

    return details[view]?.() || null;
  };

  const ready = () => {
    if (!vault.entries.length && view === VAULT_VIEWS.list) {
      return empty;
    }

    const detail = detailOf(true);

    return (
      <>
        <Box
          sx={{
            display: 'none',
            [VAULT_WIDE]: { display: 'grid' },
            gridTemplateColumns: '400px minmax(0, 1fr)',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          <VaultCard colors={colors} gap={12} padding={14}>
            {vault.entries.length ? list : empty}
          </VaultCard>
          {detail ? (
            <VaultCard colors={colors} gap={12} padding={18}>
              {detail}
            </VaultCard>
          ) : (
            <VaultCard colors={colors} padding={24}>
              <VaultText colors={colors} align="center">
                {copy.device}
              </VaultText>
            </VaultCard>
          )}
        </Box>
        <Box sx={{ [VAULT_WIDE]: { display: 'none' } }}>{view === VAULT_VIEWS.list ? list : detailOf(false)}</Box>
      </>
    );
  };

  // -----------------------------------------------------
  // 6. Render
  // -----------------------------------------------------
  return (
    <VaultRoot colors={colors} className="veripass veripass-vault">
      <Box
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '18px', padding: '20px 16px', [VAULT_WIDE]: { padding: '28px 32px' } }}
      >
        {heading}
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
