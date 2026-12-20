import React, { useEffect, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PasswordOutlinedIcon from '@mui/icons-material/PasswordOutlined';
import QrCodeScannerOutlinedIcon from '@mui/icons-material/QrCodeScannerOutlined';

import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PeopleAutocomplete,
  PeopleButton,
  PeopleDialog,
  PeopleField,
  PeopleFormGrid,
  PeopleTabs,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { ITEM_KINDS, domainOf, newItemContent, readTotpSeed } from '@/utils/vault-crypto';

import { VaultField, VaultLiveCode, VaultText } from '../../shared/elements/VeripassVaultElements.component';
import { VeripassVaultQrScanner, canScanQr } from '../../shared/scanner/VeripassVaultQrScanner.component';
import { VeripassVaultGenerator } from '../generator/VeripassVaultGenerator.component';

export const EDIT_TABS = Object.freeze({ data: 'data', code: 'code' });

/** A typed setup key without spaces and in capitals; an `otpauth://` address as it is. */
const seedTextOf = (text) => (/^otpauth:/i.test(text.trim()) ? text.trim() : text.replace(/\s+/g, '').toUpperCase());

const titleOf = (copy, kind, isNew) =>
  !isNew
    ? copy.edit.title
    : { [ITEM_KINDS.note]: copy.edit.newNote, [ITEM_KINDS.code]: copy.edit.newCode }[kind] || copy.edit.newPassword;

/** The form of an item, as text the fields hold. */
const formOf = (content) => ({
  name: content.name || '',
  username: content.username || '',
  password: content.password || '',
  sites: content.sites || [],
  notes: content.notes || '',
  text: content.text || '',
  seed: '',
});

/**
 * Creating or editing an item, in a dialog that keeps its size on both tabs. A seed is read on this
 * device (a setup key or the `otpauth://` of a QR code) and is never shown in full again.
 */
export const VeripassVaultEdit = ({
  isOpen,
  entry = null,
  kind = ITEM_KINDS.password,
  copy,
  colors,
  locale,
  notice = '',
  onClose,
  onSave,
}) => {
  const isNew = !entry;
  const content = useMemo(() => entry?.content || newItemContent(kind), [entry, kind]);
  const itemKind = content.kind;
  const hasTabs = itemKind !== ITEM_KINDS.note;
  const [tab, setTab] = useState(itemKind === ITEM_KINDS.code ? EDIT_TABS.code : EDIT_TABS.data);
  const [form, setForm] = useState(() => formOf(content));
  const [isGenerating, setIsGenerating] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const seed = form.seed ? readTotpSeed(form.seed) : null;
  const totp = seed || content.totp;
  const isSeedWrong = Boolean(form.seed) && !seed;
  const reason = !form.name.trim() ? copy.edit.reason : isSeedWrong ? copy.edit.seedInvalid : '';
  const isTyped = JSON.stringify(form) !== JSON.stringify(formOf(content));

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setForm(formOf(content));
    setTab(content.kind === ITEM_KINDS.code ? EDIT_TABS.code : EDIT_TABS.data);
    setError('');
  }, [isOpen, content]);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async () => {
    if (reason) {
      return;
    }

    setIsBusy(true);
    setError('');

    const answer = await onSave({
      id: entry?.id || null,
      content: {
        ...content,
        name: form.name.trim(),
        username: form.username.trim(),
        password: form.password,
        sites: form.sites.map((site) => site.trim()).filter(Boolean),
        notes: form.notes,
        text: form.text,
        totp: totp ? { secret: totp.secret, digits: totp.digits, period: totp.period, algorithm: totp.algorithm } : null,
      },
    });

    setIsBusy(false);

    if (!answer?.ok && !answer?.isCancelled && !answer?.isStale) {
      setError(copy.edit.saveFailed);
    }
  };

  const dataPanel =
    itemKind === ITEM_KINDS.note ? (
      <>
        <PeopleField label={copy.edit.name} value={form.name} colors={colors} onChange={set('name')} autoFocus={isNew} />
        <PeopleField label={copy.edit.text} value={form.text} colors={colors} isMultiline minRows={8} onChange={set('text')} />
      </>
    ) : (
      <>
        <PeopleFormGrid>
          <PeopleField label={copy.edit.name} value={form.name} colors={colors} onChange={set('name')} autoFocus={isNew} />
          <PeopleField
            label={copy.edit.username}
            value={form.username}
            colors={colors}
            onChange={set('username')}
            autoComplete="off"
          />
        </PeopleFormGrid>
        {itemKind === ITEM_KINDS.password && (
          <Box className="veripass-d-flex veripass-align-items-start" sx={{ gap: '8px' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <VaultField
                id="veripass-vault-edit-password"
                label={copy.edit.password}
                value={form.password}
                isSecret
                isMono
                showLabel={copy.item.showPassword}
                hideLabel={copy.item.hidePassword}
                colors={colors}
                onChange={set('password')}
              />
            </Box>
            <SecurityButton
              colors={colors}
              lead={<PasswordOutlinedIcon sx={{ fontSize: 16 }} />}
              onClick={() => setIsGenerating(true)}
              sx={{ height: 46 }}
            >
              {copy.edit.generate}
            </SecurityButton>
          </Box>
        )}
        <PeopleAutocomplete
          multiple
          freeSolo
          options={[]}
          value={form.sites}
          label={copy.edit.sites}
          placeholder={copy.edit.sitesPlaceholder}
          colors={colors}
          copy={copy}
          onChange={(event, value) => setForm((current) => ({ ...current, sites: value.map((site) => domainOf(site) || site) }))}
        />
        <PeopleField label={copy.edit.notes} value={form.notes} colors={colors} isMultiline onChange={set('notes')} />
      </>
    );

  const codePanel = (
    <>
      <VaultText colors={colors}>{copy.edit.codeLead}</VaultText>
      <SecurityButton
        colors={colors}
        lead={<QrCodeScannerOutlinedIcon sx={{ fontSize: 16 }} />}
        disabled={!canScanQr()}
        title={canScanQr() ? undefined : copy.recover.scanUnsupported}
        onClick={() => setIsScanning(true)}
        sx={{ alignSelf: 'flex-start' }}
      >
        {copy.edit.scan}
      </SecurityButton>
      {!canScanQr() && (
        <VaultText colors={colors} size={13}>
          {copy.recover.scanUnsupported}
        </VaultText>
      )}
      <VaultText colors={colors} size={13}>
        {copy.edit.or}
      </VaultText>
      {itemKind === ITEM_KINDS.code && (
        <PeopleFormGrid>
          <PeopleField label={copy.edit.name} value={form.name} colors={colors} onChange={set('name')} autoFocus={isNew} />
          <PeopleField label={copy.edit.username} value={form.username} colors={colors} onChange={set('username')} />
        </PeopleFormGrid>
      )}
      <VaultField
        id="veripass-vault-edit-seed"
        label={copy.edit.seed}
        value={form.seed}
        isMono
        error={isSeedWrong ? copy.edit.seedInvalid : ''}
        hint={!form.seed && content.totp ? copy.edit.seedKept : ''}
        colors={colors}
        onChange={(event) => setForm((current) => ({ ...current, seed: seedTextOf(event.target.value) }))}
      />
      {totp?.secret && (
        <Box
          className="veripass-d-flex veripass-align-items-center"
          sx={{ gap: '12px', padding: '10px 12px', borderRadius: '8px', backgroundColor: colors.subtle }}
        >
          <Box component="span" sx={{ flex: 1, fontSize: 13, color: colors.soft }}>
            {copy.edit.preview}
          </Box>
          <VaultLiveCode totp={totp} copy={copy} colors={colors} />
        </Box>
      )}
      <VaultText colors={colors} size={13}>
        {copy.edit.seedNote}
      </VaultText>
    </>
  );

  return (
    <>
      <PeopleDialog
        isOpen={isOpen}
        title={titleOf(copy, itemKind, isNew)}
        icon={EditOutlinedIcon}
        width="min(760px, 94vw)"
        bodyHeight={620}
        keepsTyped={isTyped}
        colors={colors}
        copy={copy}
        onClose={onClose}
        onSubmit={submit}
        actions={
          <>
            <PeopleButton colors={colors} onClick={onClose}>
              {copy.common.cancel}
            </PeopleButton>
            <PeopleButton kind="main" type="submit" colors={colors} isBusy={isBusy} reason={reason}>
              {copy.common.save}
            </PeopleButton>
          </>
        }
      >
        {notice && <AccessNotice tone="warn">{notice}</AccessNotice>}
        {error && <AccessNotice tone="error">{error}</AccessNotice>}
        {hasTabs && (
          <PeopleTabs
            label={titleOf(copy, itemKind, isNew)}
            idPrefix="veripass-vault-edit"
            colors={colors}
            current={tab}
            onChange={setTab}
            tabs={Object.values(EDIT_TABS).map((key) => ({ key, label: copy.edit.tabs[key] }))}
          />
        )}
        <Box
          role={hasTabs ? 'tabpanel' : undefined}
          id={hasTabs ? `veripass-vault-edit-panel-${tab}` : undefined}
          aria-labelledby={hasTabs ? `veripass-vault-edit-tab-${tab}` : undefined}
          className="veripass-d-flex veripass-flex-column"
          sx={{ gap: '14px', flex: 1, minHeight: 0, overflowY: 'auto', paddingTop: '4px' }}
        >
          {tab === EDIT_TABS.code && hasTabs ? codePanel : dataPanel}
        </Box>
      </PeopleDialog>
      <VeripassVaultGenerator
        isOpen={isGenerating}
        copy={copy}
        colors={colors}
        locale={locale}
        onClose={() => setIsGenerating(false)}
        onUse={(value) => {
          setForm((current) => ({ ...current, password: value }));
          setIsGenerating(false);
        }}
      />
      <VeripassVaultQrScanner
        isOpen={isScanning}
        title={copy.edit.scan}
        lead={copy.edit.codeLead}
        failedText={copy.recover.scanUnsupported}
        copy={copy}
        colors={colors}
        onClose={() => setIsScanning(false)}
        onRead={(text) => {
          setIsScanning(false);
          setForm((current) => ({ ...current, seed: text }));
        }}
      />
    </>
  );
};
