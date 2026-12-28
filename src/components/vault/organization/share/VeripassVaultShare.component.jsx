import React, { useEffect, useMemo, useState } from 'react';
import { Box, Checkbox, FormControlLabel } from '@mui/material';
import ShareOutlinedIcon from '@mui/icons-material/ShareOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  PeopleAutocomplete,
  PeopleButton,
  PeopleDialog,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

/**
 * «Share an item with a team»: an item of the personal vault and a shared vault where the person can
 * edit (`edit` or `manage`). An encrypted copy is made with the key of that vault; the personal one stays unless
 * the person asks to remove it.
 */
export const VeripassVaultShare = ({ isOpen, entries, vaults, initialVaultId = '', copy, colors, onClose, onShare }) => {
  const [entry, setEntry] = useState(null);
  const [vault, setVault] = useState(null);
  const [removeAfter, setRemoveAfter] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const memberVaults = useMemo(() => vaults.filter((option) => option.is_member), [vaults]);
  const reason = entry && vault ? '' : copy.share.reason;
  const count = (Number(vault?.member_count) || 0) + (Number(vault?.pending_count) || 0);

  useEffect(() => {
    if (isOpen) {
      setEntry(null);
      setVault(memberVaults.find((option) => option.id === initialVaultId) || null);
      setRemoveAfter(false);
      setFailure('');
    }
  }, [isOpen, initialVaultId, memberVaults]);

  const onSubmit = async () => {
    if (reason || isBusy) {
      return;
    }

    setIsBusy(true);
    setFailure('');

    const answer = await onShare({ entry, vaultId: vault.id, removeAfter });

    setIsBusy(false);

    if (!answer.ok) {
      setFailure(copy.share.failed);
      return;
    }

    onClose(fill(copy.share.done, { item: entry.content.name, vault: vault.name }));
  };

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={copy.share.title}
      icon={ShareOutlinedIcon}
      width={560}
      bodyHeight={380}
      canClose={!isBusy}
      colors={colors}
      copy={copy}
      onClose={() => onClose('')}
      onSubmit={onSubmit}
      actions={
        <>
          <PeopleButton colors={colors} onClick={() => onClose('')} disabled={isBusy}>
            {copy.common.cancel}
          </PeopleButton>
          <PeopleButton kind="main" type="submit" colors={colors} isBusy={isBusy} reason={reason}>
            {copy.share.action}
          </PeopleButton>
        </>
      }
    >
      <PeopleAutocomplete
        label={copy.share.item}
        options={entries}
        value={entry}
        getOptionLabel={(option) => option.content?.name || ''}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        onChange={(event, value) => setEntry(value)}
        colors={colors}
        copy={copy}
      />
      <PeopleAutocomplete
        label={copy.share.vault}
        options={memberVaults}
        value={vault}
        getOptionLabel={(option) => option.name || ''}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        onChange={(event, value) => setVault(value)}
        colors={colors}
        copy={copy}
      />
      {vault && (
        <AccessNotice tone="info">
          {fill(count === 1 ? copy.share.infoOne : copy.share.info, { vault: vault.name, count })}
        </AccessNotice>
      )}
      <Box>
        <FormControlLabel
          control={
            <Checkbox
              checked={removeAfter}
              onChange={(event) => setRemoveAfter(event.target.checked)}
              size="small"
              sx={{ color: colors.soft, '&.Mui-checked': { color: colors.accent } }}
            />
          }
          label={copy.share.removeAfter}
          sx={{ '& .MuiFormControlLabel-label': { fontSize: 14, fontFamily: 'inherit' } }}
        />
      </Box>
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
    </PeopleDialog>
  );
};
