import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { PeopleButton, PeopleDialog } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { ITEM_KINDS, domainOf, hasCode } from '@/utils/vault-crypto';

import {
  VaultBack,
  VaultDetailLine,
  VaultIconButton,
  VaultLiveCode,
  VaultText,
  VaultTile,
  useTotpCode,
} from '../../shared/elements/VeripassVaultElements.component';
import { DEVICE_ACTIONS, DEVICE_FIELDS, dayText, subdomainExampleOf } from '../../shared/vault-flow';

const MASK = '●●●●●●●●●●●●●●';

const siteUrlOf = (site) => (/^https?:\/\//i.test(site) ? site : `https://${site}`);

/** Asks before deleting an item, saying it is deleted everywhere. */
export const VaultDeleteItemDialog = ({ isOpen, name, copy, colors, onClose, onConfirm }) => {
  const [isBusy, setIsBusy] = useState(false);
  const [isFailed, setIsFailed] = useState(false);

  const confirm = async () => {
    setIsBusy(true);
    setIsFailed(false);

    const answer = await onConfirm();

    setIsBusy(false);
    setIsFailed(!answer?.ok && !answer?.isCancelled);
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={fill(copy.item.deleteTitle, { name })}
      lead={copy.item.deleteText}
      icon={DeleteOutlineOutlinedIcon}
      width={440}
      colors={colors}
      copy={copy}
      onClose={onClose}
      actions={
        <>
          <PeopleButton colors={colors} onClick={onClose}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton kind="danger" colors={colors} isBusy={isBusy} onClick={confirm}>
            {copy.item.deleteAction}
          </PeopleButton>
        </>
      }
    >
      {isFailed && <AccessNotice tone="error">{copy.edit.saveFailed}</AccessNotice>}
    </PeopleDialog>
  );
};

/** Lines of a note that look like a secret («Clave: …»), masked until «Mostrar todo». */
const SECRET_LINE = /^(\s*(?:clave|contraseña|password|passcode|pin|key|code|código|token|secret|secreto)\s*[:=]\s*)(.+)$/i;

export const maskedNoteOf = (text = '') =>
  String(text)
    .split('\n')
    .map((line) => line.replace(SECRET_LINE, (match, lead, value) => `${lead}${'●'.repeat(Math.min(12, value.length))}`))
    .join('\n');

/**
 * An open item, in the page itself (no drawer): each value on its line with its actions, where it is
 * filled, the notes, its history, then «Eliminar» and «Editar». The password is shown only on
 * «Mostrar» and hidden again when another item opens. What the device shows or copies is reported
 * through `onReport({ itemId, action, field })`, never with the value.
 */
export const VeripassVaultItem = ({
  entry,
  copy,
  colors,
  locale,
  vaultName = '',
  notice = '',
  showBack = true,
  canEdit = true,
  readOnlyReason = '',
  onBack,
  onEdit,
  onDelete,
  onCopy,
  onReport = null,
}) => {
  const [isShown, setIsShown] = useState(false);
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { id, content } = entry;
  const kind = copy.item.kinds[content.kind] || copy.item.kinds.password;
  const where = vaultName ? fill(copy.item.whereShared, { kind, vault: vaultName }) : fill(copy.item.where, { kind });
  const site = content.sites?.[0] || '';
  const domain = domainOf(site);
  const isNote = content.kind === ITEM_KINDS.note;
  const changedAt = content.changed_at || content.created_at;
  const history =
    content.created_at && !isNote
      ? fill(copy.item.history, { changed: dayText(changedAt, locale), created: dayText(content.created_at, locale) })
      : changedAt
        ? fill(copy.item.changed, { changed: dayText(changedAt, locale) })
        : '';
  const report = (action, field) => onReport?.({ itemId: id, action, field });

  useEffect(() => {
    setIsShown(false);
    setIsNoteOpen(false);

    if (hasCode(content)) {
      onReport?.({ itemId: id, action: DEVICE_ACTIONS.shown, field: DEVICE_FIELDS.code });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const copyOf = (text, field) => {
    onCopy({ id, text });
    report(DEVICE_ACTIONS.copied, field);
  };

  const copyButton = (label, text, field) => (
    <VaultIconButton
      icon={ContentCopyOutlinedIcon}
      label={label}
      tone="quiet"
      size={30}
      colors={colors}
      onClick={() => copyOf(text, field)}
    />
  );

  const revealOnClick = () => {
    if (!isShown) {
      report(DEVICE_ACTIONS.shown, DEVICE_FIELDS.password);
    }

    setIsShown(!isShown);
  };

  const noteOnToggle = () => {
    if (!isNoteOpen) {
      report(DEVICE_ACTIONS.shown, DEVICE_FIELDS.note);
    }

    setIsNoteOpen(!isNoteOpen);
  };

  const editReason = canEdit ? '' : readOnlyReason;

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '14px', minWidth: 0 }}>
      {showBack && (
        <VaultBack colors={colors} onClick={onBack}>
          {vaultName || copy.item.back}
        </VaultBack>
      )}
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '10px' }}>
        <VaultTile content={content} size={36} colors={colors} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            component="h2"
            sx={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: 700, color: colors.ink, overflowWrap: 'anywhere' }}
          >
            {content.name}
          </Box>
          <VaultText colors={colors} size={13} sx={{ marginTop: '2px' }}>
            {where}
          </VaultText>
        </Box>
      </Box>
      {notice && <AccessNotice tone={notice.tone || 'done'}>{notice.text || notice}</AccessNotice>}
      {isNote ? (
        <>
          <Box
            component="p"
            sx={{
              margin: 0,
              padding: '12px',
              borderRadius: '8px',
              backgroundColor: colors.subtle,
              fontSize: 15,
              lineHeight: '23px',
              color: colors.ink,
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
            }}
          >
            {isNoteOpen ? content.text : maskedNoteOf(content.text)}
          </Box>
          <Box className="veripass-d-flex veripass-flex-wrap veripass-justify-content-between" sx={{ gap: '12px' }}>
            <SecurityButton
              colors={colors}
              lead={
                isNoteOpen ? (
                  <VisibilityOffOutlinedIcon sx={{ fontSize: 16 }} />
                ) : (
                  <VisibilityOutlinedIcon sx={{ fontSize: 16 }} />
                )
              }
              onClick={noteOnToggle}
            >
              {isNoteOpen ? copy.item.hideAll : copy.item.showAll}
            </SecurityButton>
            <SecurityButton
              colors={colors}
              lead={<ContentCopyOutlinedIcon sx={{ fontSize: 16 }} />}
              onClick={() => copyOf(content.text, DEVICE_FIELDS.note)}
            >
              {copy.common.copy}
            </SecurityButton>
          </Box>
        </>
      ) : (
        <>
          <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
            {content.username && (
              <VaultDetailLine
                label={copy.item.username}
                value={content.username}
                colors={colors}
                actions={copyButton(copy.common.copy, content.username, DEVICE_FIELDS.username)}
              />
            )}
            {content.kind === ITEM_KINDS.password && (
              <VaultDetailLine
                label={copy.item.password}
                value={isShown ? content.password : MASK}
                isMono
                colors={colors}
                actions={
                  <>
                    <VaultIconButton
                      icon={isShown ? VisibilityOffOutlinedIcon : VisibilityOutlinedIcon}
                      label={isShown ? copy.item.hidePassword : copy.item.showPassword}
                      tone="quiet"
                      size={30}
                      colors={colors}
                      onClick={revealOnClick}
                    />
                    {copyButton(copy.common.copy, content.password, DEVICE_FIELDS.password)}
                  </>
                }
              />
            )}
            {hasCode(content) && (
              <VaultDetailLine
                label={copy.item.code}
                value={<VaultLiveCode totp={content.totp} copy={copy} colors={colors} size={15} />}
                colors={colors}
                actions={
                  <VaultLiveCodeCopy
                    totp={content.totp}
                    copy={copy}
                    colors={colors}
                    onCopy={(code) => copyOf(code, DEVICE_FIELDS.code)}
                  />
                }
              />
            )}
            {site && (
              <VaultDetailLine
                label={copy.item.site}
                value={site}
                colors={colors}
                actions={
                  <VaultIconButton
                    icon={OpenInNewOutlinedIcon}
                    label={copy.item.openSite}
                    tone="quiet"
                    size={30}
                    colors={colors}
                    onClick={() => globalThis.open?.(siteUrlOf(site), '_blank', 'noopener,noreferrer')}
                  />
                }
              />
            )}
          </Box>
          {domain && (
            <VaultText colors={colors} size={13}>
              {fill(copy.item.fills, { domain, example: subdomainExampleOf(content.sites) })}
            </VaultText>
          )}
          {content.notes && <VaultDetailLine label={copy.item.notes} value={content.notes} colors={colors} />}
        </>
      )}
      {history && (
        <VaultText colors={colors} size={13}>
          {history}
        </VaultText>
      )}
      <Box className="veripass-d-flex veripass-flex-wrap veripass-justify-content-between" sx={{ gap: '12px' }}>
        <PeopleButton
          kind="danger"
          colors={colors}
          reason={editReason}
          lead={<DeleteOutlineOutlinedIcon sx={{ fontSize: 16 }} />}
          onClick={() => setIsDeleting(true)}
        >
          {copy.common.delete}
        </PeopleButton>
        <PeopleButton
          kind="main"
          colors={colors}
          reason={editReason}
          lead={<EditOutlinedIcon sx={{ fontSize: 16 }} />}
          onClick={() => onEdit(id)}
        >
          {copy.common.edit}
        </PeopleButton>
      </Box>
      <VaultDeleteItemDialog
        isOpen={isDeleting}
        name={content.name}
        copy={copy}
        colors={colors}
        onClose={() => setIsDeleting(false)}
        onConfirm={async () => {
          const answer = await onDelete(id);

          if (answer?.ok) {
            setIsDeleting(false);
          }

          return answer;
        }}
      />
    </Box>
  );
};

/** The copy button of a code line: it copies the code shown right now. */
const VaultLiveCodeCopy = ({ totp, copy, colors, onCopy }) => {
  const { code } = useTotpCode(totp);

  return (
    <VaultIconButton
      icon={ContentCopyOutlinedIcon}
      label={copy.common.copy}
      tone="quiet"
      size={30}
      colors={colors}
      onClick={() => onCopy(code)}
    />
  );
};
