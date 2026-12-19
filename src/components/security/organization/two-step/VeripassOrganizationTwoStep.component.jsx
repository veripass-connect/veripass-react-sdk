import React, { useEffect, useId, useState } from 'react';
import { Box } from '@mui/material';
import PhonelinkLockOutlinedIcon from '@mui/icons-material/PhonelinkLockOutlined';

import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityActions,
  SecurityFailure,
  SecurityHint,
  SecurityLoading,
  SecurityRow,
  SecurityToggle,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES } from '@components/security/account/shared/security-flow';
import { PeopleButton } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { OrganizationRadio } from '../shared/elements/VeripassOrganizationSecurityElements.component';
import { REQUIREMENTS } from '../shared/organization-security-flow';

function summaryOf({ state, isOpen, texts }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (isOpen) {
    return texts.opened;
  }

  return state.isRequired ? texts.summaryRequired : texts.summaryOptional;
}

/**
 * The row that says who must use a second step in an organization, opened in its place.
 * `state` is what `useOrganizationTwoStep` answers.
 */
export const OrganizationTwoStepRow = ({ state, open, canManage, copy, colors, as = 'div' }) => {
  const regionId = useId();
  const groupName = useId();
  const texts = copy.organization.twoStep;
  const isReady = state.state === LIST_STATES.ready;
  const [chosen, setChosen] = useState(state.requirement);
  const reason = canManage ? '' : copy.organization.panel.noPermission;
  const saveReason = reason || (chosen === state.requirement ? copy.common.unsaved : '');

  useEffect(() => {
    setChosen(state.requirement);
  }, [state.requirement, open.isOpen]);

  return (
    <SecurityRow
      as={as}
      icon={PhonelinkLockOutlinedIcon}
      title={texts.title}
      summary={summaryOf({ state, isOpen: open.isOpen, texts })}
      summaryShort={isReady && !open.isOpen ? (state.isRequired ? texts.summaryShortRequired : texts.summaryShortOptional) : ''}
      isOpen={open.isOpen}
      regionId={regionId}
      colors={colors}
      action={
        <SecurityToggle
          isOpen={open.isOpen}
          onToggle={open.toggle}
          controls={regionId}
          copy={copy}
          colors={colors}
          label={texts.title}
        />
      }
    >
      {state.state === LIST_STATES.loading && <SecurityLoading label={copy.common.loading} colors={colors} rows={1} />}
      {state.state === LIST_STATES.failed && (
        <SecurityFailure message={copy.common.loadFailed} retryLabel={copy.common.retry} onRetry={state.reload} colors={colors} />
      )}
      {isReady && (
        <>
          {state.error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
          <Box role="radiogroup" aria-label={texts.choice} className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
            <OrganizationRadio
              name={groupName}
              title={texts.optional}
              summary={texts.optionalHint}
              isOn={chosen === REQUIREMENTS.optional}
              onChange={() => setChosen(REQUIREMENTS.optional)}
              disabled={!canManage}
              reason={reason}
              colors={colors}
            />
            <OrganizationRadio
              name={groupName}
              title={texts.required}
              summary={texts.requiredHint}
              isOn={chosen === REQUIREMENTS.required}
              onChange={() => setChosen(REQUIREMENTS.required)}
              disabled={!canManage}
              reason={reason}
              colors={colors}
            />
          </Box>
          <AccessNotice tone="info">{texts.notice}</AccessNotice>
          <SecurityActions>
            <PeopleButton
              colors={colors}
              kind="main"
              reason={saveReason}
              isBusy={state.isBusy}
              onClick={() => state.save(chosen)}
            >
              {copy.common.save}
            </PeopleButton>
            <SecurityHint colors={colors}>{texts.applies}</SecurityHint>
          </SecurityActions>
        </>
      )}
    </SecurityRow>
  );
};
