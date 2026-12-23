import React, { useEffect, useId, useMemo, useState } from 'react';
import { Box } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import {
  SecurityButton,
  SecurityFieldError,
  SecurityHint,
} from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  PEOPLE_DIALOG_NARROW,
  PeopleButton,
  PeopleDialog,
  PeopleField,
  PeopleFormActions,
  PeopleFormGrid,
  PeopleSwitchRow,
  PeopleTabs,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { OrganizationChoice, OrganizationTags } from '../shared/elements/VeripassOrganizationSecurityElements.component';
import {
  CONDITION_KINDS,
  COUNTRY_CODES,
  MATCHES,
  RULE_EFFECTS,
  RULE_EVENTS,
  RULE_TABS,
  conditionKindsLeft,
  newCondition,
  ruleProblemsOf,
  tabOfRuleProblems,
  timezonesOf,
} from '../shared/organization-security-flow';
import { countryNameOf, dayNameOf } from './rule-texts';
import { RULE_ERRORS } from './useOrganizationRules.hook';

const DIALOG_WIDTH = 760;
const DIALOG_HEIGHT = 640;
const NAME_LENGTH = 80;
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const WITH_MATCH = [CONDITION_KINDS.networks, CONDITION_KINDS.countries, CONDITION_KINDS.schedule];

const WhatTab = ({ form, choices, copy, colors }) => {
  const texts = copy.organization.rule;
  const { rule, set, problems } = form;
  const isAboutActions = rule.events.includes(RULE_EVENTS.action);
  const remove = (name) => fill(copy.organization.connector.removeNamed, { name });
  // A role or a permission already on the rule stays listed even when the organization no longer offers it.
  const withStored = (options, stored) => [
    ...options,
    ...stored.filter((value) => !options.some((option) => option.value === value)).map((value) => ({ value, label: value })),
  ];

  return (
    <>
      <PeopleFormGrid>
        <PeopleField
          label={texts.name}
          placeholder={texts.namePlaceholder}
          value={rule.name}
          onChange={(event) => set({ name: event.target.value.slice(0, NAME_LENGTH) })}
          error={problems.name ? copy.common.required : ''}
          autoComplete="off"
          colors={colors}
        />
        <OrganizationChoice
          label={texts.effect}
          value={rule.effect}
          options={Object.values(RULE_EFFECTS).map((value) => ({ value, label: texts.effects[value] }))}
          onChange={(effect) => set({ effect })}
          colors={colors}
          copy={copy}
        />
      </PeopleFormGrid>
      <OrganizationTags
        label={texts.events}
        values={rule.events}
        options={Object.values(RULE_EVENTS).map((value) => ({ value, label: texts.eventOptions[value] }))}
        onChange={(events) => set({ events })}
        placeholder={texts.eventsPlaceholder}
        error={problems.events ? texts.eventsRequired : ''}
        removeLabel={remove}
        colors={colors}
        copy={copy}
      />
      <OrganizationTags
        label={texts.roles}
        values={rule.roles}
        options={withStored(choices.roles, rule.roles)}
        onChange={(roles) => set({ roles })}
        placeholder={texts.rolesPlaceholder}
        hint={texts.rolesHint}
        removeLabel={remove}
        colors={colors}
        copy={copy}
      />
      {isAboutActions && (
        <OrganizationTags
          label={texts.permissions}
          values={rule.permissions}
          options={withStored(choices.permissions, rule.permissions)}
          onChange={(permissions) => set({ permissions })}
          placeholder={texts.permissionsPlaceholder}
          hint={texts.permissionsHint}
          removeLabel={remove}
          colors={colors}
          copy={copy}
        />
      )}
      <PeopleSwitchRow
        title={texts.exceptAdministrators}
        summary={rule.effect === RULE_EFFECTS.deny ? texts.exceptHintDeny : texts.exceptHint}
        isOn={rule.exceptAdministrators}
        onChange={(exceptAdministrators) => set({ exceptAdministrators })}
        colors={colors}
      />
    </>
  );
};

const ConditionValue = ({ condition, change, catalogs, timezones, copy, colors, locale }) => {
  const texts = copy.organization.rule;
  const remove = (name) => fill(copy.organization.connector.removeNamed, { name });

  if (condition.kind === CONDITION_KINDS.networks) {
    return (
      <OrganizationTags
        label={texts.networks}
        values={condition.values}
        onChange={(values) => change({ values })}
        placeholder={texts.networksPlaceholder}
        removeLabel={remove}
        colors={colors}
        copy={copy}
      />
    );
  }

  if (condition.kind === CONDITION_KINDS.countries) {
    return (
      <OrganizationTags
        label={texts.countries}
        values={condition.values}
        options={COUNTRY_CODES.map((code) => ({ value: code, label: countryNameOf(code, locale) })).sort((first, second) =>
          first.label.localeCompare(second.label, locale),
        )}
        onChange={(values) => change({ values })}
        placeholder={texts.countriesPlaceholder}
        removeLabel={remove}
        colors={colors}
        copy={copy}
      />
    );
  }

  if (condition.kind === CONDITION_KINDS.schedule) {
    return (
      <>
        <OrganizationTags
          label={texts.days}
          values={condition.days}
          options={WEEK.map((day) => ({ value: day, label: dayNameOf(day, locale) }))}
          onChange={(days) => change({ days })}
          placeholder={texts.daysPlaceholder}
          removeLabel={remove}
          colors={colors}
          copy={copy}
        />
        <PeopleFormGrid columns={3}>
          <PeopleField
            label={texts.from}
            type="time"
            value={condition.from}
            onChange={(event) => change({ from: event.target.value })}
            colors={colors}
          />
          <PeopleField
            label={texts.to}
            type="time"
            value={condition.to}
            onChange={(event) => change({ to: event.target.value })}
            colors={colors}
          />
          <OrganizationChoice
            label={texts.timezone}
            value={condition.timezone}
            options={[...new Set([condition.timezone, ...timezones.all])].map((value) => ({ value, label: value }))}
            onChange={(timezone) => change({ timezone })}
            colors={colors}
            copy={copy}
          />
        </PeopleFormGrid>
      </>
    );
  }

  if (condition.kind === CONDITION_KINDS.device) {
    return (
      <OrganizationChoice
        label={texts.device}
        value={condition.value}
        options={(catalogs.devices.length ? catalogs.devices : ['known', 'unknown']).map((value) => ({
          value,
          label: texts.devices[value] || value,
        }))}
        onChange={(value) => change({ value })}
        colors={colors}
        copy={copy}
      />
    );
  }

  if (condition.kind === CONDITION_KINDS.risk) {
    return (
      <OrganizationChoice
        label={texts.risk}
        value={condition.value}
        options={(catalogs.risks.length ? catalogs.risks : ['medium', 'high']).map((value) => ({
          value,
          label: texts.risks[value] || value,
        }))}
        onChange={(value) => change({ value })}
        colors={colors}
        copy={copy}
      />
    );
  }

  return (
    <OrganizationTags
      label={texts.methods}
      values={condition.values}
      options={catalogs.methods.map((value) => ({ value, label: texts.methodOptions[value] || value }))}
      onChange={(values) => change({ values })}
      placeholder={texts.methodsPlaceholder}
      removeLabel={remove}
      colors={colors}
      copy={copy}
    />
  );
};

const WhenTab = ({ form, catalogs, timezones, copy, colors, locale }) => {
  const texts = copy.organization.rule;
  const { rule, set, problems } = form;
  const left = conditionKindsLeft(rule);
  const problemTexts = { required: texts.listRequired, network: texts.networkInvalid, schedule: texts.scheduleInvalid };
  const replace = (index, condition) =>
    set({ conditions: rule.conditions.map((entry, at) => (at === index ? condition : entry)) });

  return (
    <>
      <SecurityHint colors={colors}>{texts.whenLead}</SecurityHint>
      {problems.conditions && <AccessNotice tone="warn">{texts.conditionsRequired}</AccessNotice>}
      {rule.conditions.map((condition, index) => (
        <Box
          key={condition.kind}
          className="veripass-d-flex veripass-flex-column"
          sx={{ gap: '10px', padding: '10px', borderRadius: '6px', backgroundColor: colors.subtle }}
        >
          <Box
            className="veripass-d-flex veripass-align-items-center"
            sx={{ gap: '10px', [PEOPLE_DIALOG_NARROW]: { flexWrap: 'wrap' } }}
          >
            <OrganizationChoice
              ariaLabel={texts.condition}
              value={condition.kind}
              options={[condition.kind, ...left].map((kind) => ({ value: kind, label: texts.kinds[kind] }))}
              onChange={(kind) => replace(index, newCondition(kind, { timezone: timezones.own }))}
              isDense
              sx={{ width: 190, flex: 'none' }}
              colors={colors}
              copy={copy}
            />
            <OrganizationChoice
              ariaLabel={texts.match}
              value={WITH_MATCH.includes(condition.kind) ? condition.match : 'is'}
              options={
                WITH_MATCH.includes(condition.kind)
                  ? Object.values(MATCHES).map((match) => ({ value: match, label: texts.matches[match] }))
                  : [{ value: 'is', label: texts.is }]
              }
              onChange={(match) => replace(index, { ...condition, match })}
              disabled={!WITH_MATCH.includes(condition.kind)}
              isDense
              sx={{ width: 150, flex: 'none' }}
              colors={colors}
              copy={copy}
            />
            <SecurityButton
              colors={colors}
              kind="danger"
              onClick={() => set({ conditions: rule.conditions.filter((entry, at) => at !== index) })}
              aria-label={fill(texts.removeCondition, { name: texts.kinds[condition.kind] })}
              sx={{ marginLeft: 'auto' }}
            >
              {copy.common.remove}
            </SecurityButton>
          </Box>
          <ConditionValue
            condition={condition}
            change={(changes) => replace(index, { ...condition, ...changes })}
            catalogs={catalogs}
            timezones={timezones}
            copy={copy}
            colors={colors}
            locale={locale}
          />
          <SecurityFieldError colors={colors}>{problemTexts[problems[index]] || ''}</SecurityFieldError>
        </Box>
      ))}
      <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '12px' }}>
        <SecurityButton
          colors={colors}
          disabled={!left.length}
          onClick={() => set({ conditions: [...rule.conditions, newCondition(left[0], { timezone: timezones.own })] })}
          lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
        >
          {texts.addCondition}
        </SecurityButton>
        <SecurityHint colors={colors}>{texts.conditionKinds}</SecurityHint>
      </Box>
    </>
  );
};

/**
 * The record of an access rule: what it does (refuse or ask to verify, at which moment, for whom)
 * and when it applies (its conditions, all at once). The same record adds a new one.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.state What `useOrganizationRules` answers.
 * @param {string} props.organizationName The organization, for the sentence of a new rule.
 * @param {boolean} props.canManage Whether the person may change it.
 */
export const OrganizationRuleDialog = ({ state, organizationName, canManage, copy, colors, locale }) => {
  const texts = copy.organization.rule;
  const idPrefix = useId();
  const { dialog } = state;
  const stored = dialog.rule;
  const isNew = !stored.id;
  const timezones = useMemo(() => timezonesOf(), []);
  const [rule, setRule] = useState(stored);
  const [tab, setTab] = useState(RULE_TABS.what);
  const [problems, setProblems] = useState({});

  useEffect(() => {
    setRule(stored);
    setTab(RULE_TABS.what);
    setProblems({});
  }, [stored]);

  const hasChanges = JSON.stringify(rule) !== JSON.stringify(stored);
  const form = {
    rule,
    problems,
    set: (changes) => {
      setRule((current) => {
        const next = { ...current, ...changes };

        // What only a sign-in knows cannot stay on a rule that also applies to actions.
        return changes.events ? { ...next, conditions: next.conditions.filter((entry) => conditionAllowed(entry, next)) } : next;
      });
      setProblems({});
    },
  };

  const save = () => {
    const found = ruleProblemsOf(rule);

    if (Object.keys(found).length) {
      setProblems(found);
      setTab(tabOfRuleProblems(found) || tab);
      return;
    }

    state.save(rule);
  };

  const saveReason = canManage ? (hasChanges ? '' : copy.common.unsaved) : copy.organization.panel.noPermission;
  const error = {
    [RULE_ERRORS.lockOut]: texts.lockOut,
    [RULE_ERRORS.refused]: texts.refusedPlain,
    [RULE_ERRORS.failed]: copy.common.saveFailed,
  }[dialog.error];
  const lead = isNew ? fill(texts.newLead, { organization: organizationName }) : stored.isOn ? texts.isOn : texts.isOff;
  const tabs = Object.values(RULE_TABS).map((key) => ({ key, label: texts.tabs[key] }));

  return (
    <PeopleDialog
      isOpen
      title={isNew ? texts.newTitle : stored.name}
      lead={lead}
      icon={RuleOutlinedIcon}
      width={DIALOG_WIDTH}
      bodyHeight={DIALOG_HEIGHT}
      colors={colors}
      copy={copy}
      onClose={state.close}
      onSubmit={save}
      actions={
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <PeopleFormActions
            lead={
              !isNew && (
                <PeopleButton
                  colors={colors}
                  kind="danger"
                  reason={canManage ? '' : copy.organization.panel.noPermission}
                  onClick={() => state.openRemove(stored)}
                >
                  {texts.remove}
                </PeopleButton>
              )
            }
          >
            <PeopleButton colors={colors} onClick={state.close} disabled={dialog.isBusy}>
              {copy.common.cancel}
            </PeopleButton>
            <PeopleButton colors={colors} kind="main" type="submit" reason={saveReason} isBusy={dialog.isBusy}>
              {copy.common.save}
            </PeopleButton>
          </PeopleFormActions>
        </Box>
      }
    >
      <PeopleTabs tabs={tabs} current={tab} onChange={setTab} label={texts.tabsLabel} colors={colors} idPrefix={idPrefix} />
      <Box
        role="tabpanel"
        id={`${idPrefix}-panel-${tab}`}
        aria-labelledby={`${idPrefix}-tab-${tab}`}
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '14px', flex: 1, minHeight: 0, overflowY: 'auto', padding: '6px 2px 2px 0' }}
      >
        {error && <AccessNotice tone="error">{error}</AccessNotice>}
        {tab === RULE_TABS.what ? (
          <WhatTab form={form} choices={state.choices} copy={copy} colors={colors} />
        ) : (
          <WhenTab form={form} catalogs={state.catalogs} timezones={timezones} copy={copy} colors={colors} locale={locale} />
        )}
      </Box>
    </PeopleDialog>
  );
};

function conditionAllowed(condition, rule) {
  return conditionKindsLeft({ conditions: [], events: rule.events }).includes(condition.kind);
}
