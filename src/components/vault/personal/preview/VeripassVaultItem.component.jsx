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
import { PeopleButton, PeopleDialog } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { ITEM_KINDS, domainOf, hasCode } from '@/utils/vault-crypto';

import {
  VaultBack,
  VaultCard,
  VaultDetailLine,
  VaultIconButton,
  VaultLiveCode,
  VaultText,
  VaultTile,
  useTotpCode,
} from '../../shared/elements/VeripassVaultElements.component';
import { dayText, subdomainExampleOf } from '../../shared/vault-flow';

const MASK = '••••••••••••';
const NOTE_PREVIEW_LINES = 6;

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

/**
 * An open item: each value on its line with its actions. The password is shown only on «Mostrar»
 * and is hidden again when another item opens.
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
  onBack,
  onEdit,
  onDelete,
  onCopy,
}) => {
  const [isShown, setIsShown] = useState(false);
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { id, content } = entry;
  const kind = copy.item.kinds[content.kind] || copy.item.kinds.password;
  const where = vaultName ? fill(copy.item.whereShared, { kind, vault: vaultName }) : fill(copy.item.where, { kind });
  const site = content.sites?.[0] || '';
  const domain = domainOf(site);
  const noteLines = String(content.text || '').split('\n');
  const isLongNote = noteLines.length > NOTE_PREVIEW_LINES;
  const history = content.created_at
    ? fill(copy.item.history, {
        changed: dayText(content.changed_at || content.created_at, locale),
        created: dayText(content.created_at, locale),
      })
    : content.changed_at
      ? fill(copy.item.changed, { changed: dayText(content.changed_at, locale) })
      : '';

  useEffect(() => {
    setIsShown(false);
    setIsNoteOpen(false);
  }, [id]);

  const copyButton = (label, text) => (
    <VaultIconButton
      icon={ContentCopyOutlinedIcon}
      label={label}
      tone="quiet"
      size={34}
      colors={colors}
      onClick={() => onCopy({ id, text })}
    />
  );

  const revealOnClick = () => setIsShown(!isShown);

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '14px', minWidth: 0 }}>
      {showBack && (
        <VaultBack colors={colors} onClick={onBack}>
          {copy.item.back}
        </VaultBack>
      )}
      <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '12px' }}>
        <VaultTile content={content} size={44} colors={colors} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            component="h2"
            sx={{ margin: 0, fontSize: 20, lineHeight: '26px', fontWeight: 700, color: colors.ink, overflowWrap: 'anywhere' }}
          >
            {content.name}
          </Box>
          <VaultText colors={colors} size={13}>
            {where}
          </VaultText>
        </Box>
        {canEdit && (
          <Box className="veripass-d-flex" sx={{ gap: '6px', flex: 'none' }}>
            <VaultIconButton icon={EditOutlinedIcon} label={copy.common.edit} colors={colors} onClick={() => onEdit(id)} />
            <VaultIconButton
              icon={DeleteOutlineOutlinedIcon}
              label={copy.common.delete}
              colors={colors}
              onClick={() => setIsDeleting(true)}
            />
          </Box>
        )}
      </Box>
      {notice && <AccessNotice tone={notice.tone || 'done'}>{notice.text || notice}</AccessNotice>}
      <VaultCard colors={colors} gap={8} padding={12}>
        {content.kind === ITEM_KINDS.note ? (
          <Box
            className="veripass-d-flex veripass-flex-column"
            sx={{ gap: '6px', padding: '8px 12px', borderRadius: '8px', backgroundColor: colors.subtle }}
          >
            <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '8px' }}>
              <Box component="span" sx={{ flex: 1, fontSize: 12, lineHeight: '16px', color: colors.soft }}>
                {copy.edit.text}
              </Box>
              {copyButton(copy.list.copyNote, content.text)}
            </Box>
            <Box
              component="p"
              sx={{
                margin: 0,
                fontSize: 15,
                lineHeight: '22px',
                color: colors.ink,
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
              }}
            >
              {isLongNote && !isNoteOpen ? noteLines.slice(0, NOTE_PREVIEW_LINES).join('\n') : content.text}
            </Box>
            {isLongNote && (
              <Box
                component="button"
                type="button"
                onClick={() => setIsNoteOpen(!isNoteOpen)}
                sx={{
                  alignSelf: 'flex-start',
                  padding: 0,
                  border: 0,
                  background: 'none',
                  font: 'inherit',
                  fontSize: 14,
                  fontWeight: 600,
                  color: colors.link,
                  cursor: 'pointer',
                }}
              >
                {isNoteOpen ? copy.item.hideAll : copy.item.showAll}
              </Box>
            )}
          </Box>
        ) : (
          <>
            {content.username && (
              <VaultDetailLine
                label={copy.item.username}
                value={content.username}
                colors={colors}
                actions={copyButton(copy.common.copy, content.username)}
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
                      size={34}
                      colors={colors}
                      onClick={revealOnClick}
                    />
                    {copyButton(copy.list.copyPassword, content.password)}
                  </>
                }
              />
            )}
            {hasCode(content) && (
              <VaultDetailLine
                label={copy.item.code}
                value={<VaultLiveCode totp={content.totp} copy={copy} colors={colors} />}
                colors={colors}
                actions={
                  <VaultLiveCodeCopy
                    totp={content.totp}
                    copy={copy}
                    colors={colors}
                    onCopy={(code) => onCopy({ id, text: code })}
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
                  <>
                    <VaultIconButton
                      icon={OpenInNewOutlinedIcon}
                      label={copy.item.openSite}
                      tone="quiet"
                      size={34}
                      colors={colors}
                      onClick={() => globalThis.open?.(siteUrlOf(site), '_blank', 'noopener,noreferrer')}
                    />
                    {copyButton(copy.common.copy, site)}
                  </>
                }
              />
            )}
            {domain && content.kind === ITEM_KINDS.password && (
              <VaultText colors={colors} size={13} sx={{ padding: '0 4px' }}>
                {fill(copy.item.fills, { domain, example: subdomainExampleOf(content.sites) })}
              </VaultText>
            )}
            {content.notes && <VaultDetailLine label={copy.item.notes} value={content.notes} colors={colors} />}
          </>
        )}
      </VaultCard>
      {history && (
        <VaultText colors={colors} size={13}>
          {history}
        </VaultText>
      )}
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
      size={34}
      colors={colors}
      onClick={() => onCopy(code)}
    />
  );
};
