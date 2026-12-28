import React, { useId } from 'react';
import { Switch } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityActions,
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityFailure,
  SecurityHint,
  SecurityLoading,
  SecurityRow,
  SecurityToggle,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, sentencesOf } from '@components/security/account/shared/security-flow';
import { PeopleButton } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { ruleSummaryOf } from './rule-texts';
import { RULE_VIEWS } from './useOrganizationRules.hook';
import { OrganizationRuleDialog } from './VeripassOrganizationRuleDialog.component';

/** "3 rules, 1 off", leaving out the part that counts nothing. */
export function ruleCountsOf(rules, texts) {
  const off = rules.filter((rule) => !rule.isOn).length;
  const count = (total, one, many) => (total === 1 ? one : fill(many, { count: total }));

  return [count(rules.length, texts.countOne, texts.countMany), off ? count(off, texts.offOne, texts.offMany) : '']
    .filter(Boolean)
    .join(', ');
}

function summaryOf({ state, isOpen, texts }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (isOpen) {
    return texts.opened;
  }

  return state.rules.length ? sentencesOf([ruleCountsOf(state.rules, texts), texts.only]) : texts.none;
}

/**
 * The row of the access rules of an organization, opened in its place, with the record of a rule
 * and the dialog that deletes one. `state` is what `useOrganizationRules` answers.
 */
export const OrganizationRulesRow = ({ state, open, canManage, organizationName = '', copy, colors, locale, as = 'div' }) => {
  const regionId = useId();
  const texts = copy.organization.rules;
  const ruleTexts = copy.organization.rule;
  const reason = canManage ? '' : copy.organization.panel.noPermission;
  const isReady = state.state === LIST_STATES.ready;
  const isEmpty = isReady && !state.rules.length;
  const { dialog } = state;
  const addReason = reason || (state.isFull ? fill(texts.full, { count: state.catalogs.maxRules }) : '');
  const add = (
    <PeopleButton
      colors={colors}
      reason={addReason}
      onClick={() => state.open()}
      lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
    >
      {texts.add}
    </PeopleButton>
  );

  return (
    <>
      <SecurityRow
        as={as}
        icon={RuleOutlinedIcon}
        title={texts.title}
        summary={summaryOf({ state, isOpen: open.isOpen, texts })}
        summaryShort={isReady && !open.isOpen && state.rules.length ? ruleCountsOf(state.rules, texts) : ''}
        isOpen={open.isOpen && !isEmpty}
        regionId={regionId}
        colors={colors}
        action={
          isEmpty ? (
            add
          ) : (
            <SecurityToggle
              isOpen={open.isOpen}
              onToggle={open.toggle}
              controls={regionId}
              copy={copy}
              colors={colors}
              label={texts.title}
            />
          )
        }
      >
        {state.state === LIST_STATES.loading && <SecurityLoading label={copy.common.loading} colors={colors} />}
        {state.state === LIST_STATES.failed && (
          <SecurityFailure
            message={copy.common.loadFailed}
            retryLabel={copy.common.retry}
            onRetry={state.reload}
            colors={colors}
          />
        )}
        {isReady && state.switching.hasFailed && <AccessNotice tone="error">{texts.switchFailed}</AccessNotice>}
        {isReady &&
          state.rules.map((rule) => (
            <SecurityEntry
              key={rule.id}
              title={rule.name}
              summary={ruleSummaryOf(rule, { copy, locale })}
              colors={colors}
              action={
                <>
                  <Switch
                    checked={rule.isOn}
                    disabled={!canManage || state.switching.id === rule.id}
                    title={reason || undefined}
                    onChange={(event) => state.switchRule(rule, event.target.checked)}
                    inputProps={{ 'aria-label': fill(texts.switchNamed, { name: rule.name }), role: 'switch' }}
                    sx={{
                      flex: 'none',
                      '& .MuiSwitch-track': { backgroundColor: 'var(--veripass-ui-text-tertiary, #000)' },
                      '& .MuiSwitch-switchBase.Mui-checked': { color: colors.accent },
                      '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: colors.accent, opacity: 0.5 },
                    }}
                  />
                  <SecurityButton
                    colors={colors}
                    onClick={() => state.open(rule)}
                    aria-label={fill(texts.openNamed, { name: rule.name })}
                  >
                    {canManage ? copy.common.open : copy.common.view}
                  </SecurityButton>
                </>
              }
            />
          ))}
        {isReady && <SecurityActions>{add}</SecurityActions>}
        {isReady && state.catalogs.maxRules > 0 && (
          <SecurityHint colors={colors}>{fill(texts.note, { count: state.catalogs.maxRules })}</SecurityHint>
        )}
      </SecurityRow>
      {dialog.view === RULE_VIEWS.record && (
        <OrganizationRuleDialog
          state={state}
          organizationName={organizationName}
          canManage={canManage}
          copy={copy}
          colors={colors}
          locale={locale}
        />
      )}
      <SecurityDialog
        isOpen={dialog.view === RULE_VIEWS.remove}
        title={fill(ruleTexts.removeTitle, { name: dialog.rule?.name || '' })}
        lead={ruleTexts.removeLead}
        onClose={state.close}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" onClick={state.remove} isBusy={dialog.isBusy}>
              {ruleTexts.removeAction}
            </SecurityButton>
          </>
        }
      >
        {dialog.error && dialog.view === RULE_VIEWS.remove && (
          <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>
        )}
      </SecurityDialog>
    </>
  );
};
