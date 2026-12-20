import React from 'react';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SecurityButton } from '@components/security/account/shared/elements/VeripassSecurityElements.component';

import {
  VaultBack,
  VaultCard,
  VaultList,
  VaultRow,
  VaultText,
  VaultTitle,
} from '../../shared/elements/VeripassVaultElements.component';

const ReportGroup = ({ title, text, entries, copy, colors, onChange }) => (
  <VaultCard colors={colors} gap={8} padding={12}>
    <Box sx={{ padding: '4px 8px' }}>
      <VaultTitle colors={colors} as="h3" size={15}>
        {title}
      </VaultTitle>
      <VaultText colors={colors} size={13}>
        {text}
      </VaultText>
    </Box>
    <VaultList label={title}>
      {entries.map((entry) => (
        <VaultRow
          key={entry.id}
          content={entry.content}
          sub={entry.content.username || entry.content.sites?.[0] || ''}
          colors={colors}
          tail={
            <SecurityButton colors={colors} onClick={() => onChange(entry)}>
              {copy.report.change}
            </SecurityButton>
          }
        />
      ))}
    </VaultList>
  </VaultCard>
);

/**
 * Passwords to change: the reused ones in groups and the weak ones, computed on this device. No
 * password nor any hash of one is sent anywhere, and no breach service is asked.
 */
export const VeripassVaultReport = ({ entries, report, copy, colors, showBack = true, onBack, onChange }) => {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const weak = report.weak.map((id) => byId.get(id)).filter(Boolean);
  const footer = report.okCount === 1 ? copy.report.footerOne : fill(copy.report.footer, { count: report.okCount });

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '14px', minWidth: 0 }}>
      {showBack && (
        <VaultBack colors={colors} onClick={onBack}>
          {copy.report.back}
        </VaultBack>
      )}
      <VaultTitle colors={colors} size={20}>
        {copy.report.title}
      </VaultTitle>
      <AccessNotice tone="info">{copy.report.info}</AccessNotice>
      {!report.flagged.size && <VaultText colors={colors}>{copy.report.none}</VaultText>}
      {report.reused.map((group) => (
        <ReportGroup
          key={group.ids.join('|')}
          title={copy.report.reusedTitle}
          text={fill(copy.report.reusedText, { count: group.count, others: group.count - 1 })}
          entries={group.ids.map((id) => byId.get(id)).filter(Boolean)}
          copy={copy}
          colors={colors}
          onChange={onChange}
        />
      ))}
      {weak.length > 0 && (
        <ReportGroup
          title={copy.report.weakTitle}
          text={copy.report.weakText}
          entries={weak}
          copy={copy}
          colors={colors}
          onChange={onChange}
        />
      )}
      {report.flagged.size > 0 && (
        <VaultText colors={colors} size={13}>
          {footer}
        </VaultText>
      )}
    </Box>
  );
};
