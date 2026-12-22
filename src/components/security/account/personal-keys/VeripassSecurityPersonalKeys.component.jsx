import React, { useEffect, useId, useState } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import TerminalOutlinedIcon from '@mui/icons-material/TerminalOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessField, AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { AccessPicker } from '@components/auth/access/shared/picker/VeripassAccessPicker.component';

import { whenTextOf } from '../sessions/VeripassSecuritySessions.component';
import {
  SecurityActions,
  SecurityButton,
  SecurityDialog,
  SecurityEntry,
  SecurityFailure,
  SecurityHint,
  SecurityLoading,
  SecurityRow,
  SecuritySecret,
  SecurityToggle,
} from '../shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, dayOf, keyLifetimesOf, sentencesOf } from '../shared/security-flow';
import { useSecurityBase, useSecurityLook, useSecurityOpen } from '../shared/useSecurityBase.hook';
import { SecurityStandalone } from '../shared/VeripassSecurityStandalone.component';
import { KEY_VIEWS, useSecurityPersonalKeys } from './useSecurityPersonalKeys.hook';

const NAME_LENGTH = 80;
const YEAR_DAYS = 365;

function summaryOf({ state, isOpen, copy }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (isOpen) {
    return copy.keys.opened;
  }

  if (!state.keys.length) {
    return copy.keys.none;
  }

  return state.keys.length === 1 ? copy.keys.summaryOne : fill(copy.keys.summary, { count: state.keys.length });
}

function entrySummaryOf({ key, copy, locale }) {
  const used = whenTextOf(key.lastUsedAt, { copy, locale });

  return sentencesOf([
    key.hint,
    key.organizationName,
    key.expiresAt ? fill(copy.keys.expires, { day: dayOf(key.expiresAt, locale) }) : '',
    used ? fill(copy.keys.used, { when: used }) : copy.keys.neverUsed,
  ]);
}

const lifeLabelOf = (days, copy) => (days === YEAR_DAYS ? copy.keys.lifeYear : fill(copy.keys.lifeDays, { count: days }));

const CreateDialog = ({ state, copy, colors }) => {
  const { dialog } = state;
  const { options } = dialog;
  const isOpen = dialog.view === KEY_VIEWS.create;
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState([]);
  const [days, setDays] = useState(options.lifetime.defaultDays);
  const lifetimes = keyLifetimesOf({ maxDays: options.lifetime.maxDays });
  const isReady = options.state === LIST_STATES.ready;
  const canCreate = isReady && name.trim() && options.organizationId && scopes.length > 0;

  useEffect(() => {
    setName('');
    setScopes([]);
  }, [isOpen]);

  useEffect(() => {
    setScopes([]);
  }, [options.organizationId]);

  useEffect(() => {
    setDays(options.lifetime.defaultDays);
  }, [options.lifetime.defaultDays]);

  return (
    <SecurityDialog
      isOpen={isOpen}
      title={copy.keys.createTitle}
      lead={copy.keys.createLead}
      width={480}
      onClose={state.close}
      onSubmit={() =>
        canCreate && !dialog.isBusy && state.create({ name: name.trim(), organizationId: options.organizationId, scopes, days })
      }
      colors={colors}
      copy={copy}
      actions={
        <>
          <SecurityButton colors={colors} onClick={state.close}>
            {copy.common.cancel}
          </SecurityButton>
          <SecurityButton colors={colors} kind="main" type="submit" isBusy={dialog.isBusy} disabled={!canCreate}>
            {copy.keys.createAction}
          </SecurityButton>
        </>
      }
    >
      <AccessStack gap={14}>
        {dialog.error && <AccessNotice tone="error">{copy.keys.createFailed}</AccessNotice>}
        {options.state === LIST_STATES.failed && <AccessNotice tone="error">{copy.common.loadFailed}</AccessNotice>}
        <AccessField
          id="veripass-security-key-name"
          label={copy.keys.name}
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, NAME_LENGTH))}
          autoComplete="off"
          autoFocus
          colors={colors}
          copy={copy}
        />
        <AccessPicker
          id="veripass-security-key-organization"
          label={copy.keys.organization}
          value={options.organizationId}
          options={options.organizations}
          onChange={state.chooseOrganization}
          noOptionsText={copy.common.noOptions}
          colors={colors}
        />
        <AccessPicker
          id="veripass-security-key-scopes"
          label={copy.keys.scopes}
          multiple
          value={scopes}
          options={options.scopes}
          onChange={setScopes}
          placeholder={copy.keys.scopesPlaceholder}
          removeLabel={(label) => fill(copy.keys.removeScope, { name: label })}
          noOptionsText={copy.common.noOptions}
          hint={isReady && !options.scopes.length ? copy.keys.noScopes : ''}
          disabled={!isReady}
          colors={colors}
        />
        <AccessPicker
          id="veripass-security-key-life"
          label={copy.keys.life}
          value={days}
          options={lifetimes.map((value) => ({ value, label: lifeLabelOf(value, copy) }))}
          onChange={setDays}
          hint={
            options.lifetime.maxDays === YEAR_DAYS
              ? copy.keys.lifeHint
              : fill(copy.keys.lifeHintDays, { count: options.lifetime.maxDays })
          }
          noOptionsText={copy.common.noOptions}
          colors={colors}
        />
      </AccessStack>
    </SecurityDialog>
  );
};

/** The row of the personal keys, opened in its place, with its dialogs. `state` is what `useSecurityPersonalKeys` answers. */
export const SecurityPersonalKeysRow = ({ state, open, copy, colors, locale, as = 'div' }) => {
  const regionId = useId();
  const isReady = state.state === LIST_STATES.ready;
  const { dialog } = state;

  return (
    <>
      <SecurityRow
        as={as}
        icon={TerminalOutlinedIcon}
        title={copy.keys.title}
        summary={summaryOf({ state, isOpen: open.isOpen, copy })}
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
            label={copy.keys.title}
          />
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
        {isReady &&
          state.keys.map((key) => (
            <SecurityEntry
              key={key.id}
              title={key.name}
              summary={entrySummaryOf({ key, copy, locale })}
              colors={colors}
              action={
                <SecurityButton
                  colors={colors}
                  kind="danger"
                  onClick={() => state.openRevoke(key)}
                  aria-label={fill(copy.keys.revokeNamed, { name: key.name })}
                >
                  {copy.keys.revoke}
                </SecurityButton>
              }
            />
          ))}
        {isReady && (
          <SecurityActions>
            <SecurityButton colors={colors} onClick={state.openCreate} lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}>
              {copy.keys.create}
            </SecurityButton>
          </SecurityActions>
        )}
        {isReady && <SecurityHint colors={colors}>{copy.keys.note}</SecurityHint>}
      </SecurityRow>
      <CreateDialog state={state} copy={copy} colors={colors} />
      <SecurityDialog
        isOpen={dialog.view === KEY_VIEWS.created}
        title={copy.keys.createdTitle}
        lead={copy.keys.createdLead}
        canClose={false}
        width={480}
        colors={colors}
        copy={copy}
        actions={
          <SecurityButton colors={colors} kind="main" onClick={state.close}>
            {copy.common.done}
          </SecurityButton>
        }
      >
        <SecuritySecret value={dialog.key} label={copy.keys.keyLabel} colors={colors} copy={copy} />
        <AccessNotice tone="warn">{fill(copy.keys.createdWarn, { organization: dialog.organizationName })}</AccessNotice>
      </SecurityDialog>
      <SecurityDialog
        isOpen={dialog.view === KEY_VIEWS.revoke}
        title={fill(copy.keys.revokeTitle, { name: dialog.target?.name || '' })}
        lead={copy.keys.revokeLead}
        onClose={state.close}
        colors={colors}
        copy={copy}
        actions={
          <>
            <SecurityButton colors={colors} onClick={state.close}>
              {copy.common.cancel}
            </SecurityButton>
            <SecurityButton colors={colors} kind="danger" onClick={state.revoke} isBusy={dialog.isBusy}>
              {copy.keys.revoke}
            </SecurityButton>
          </>
        }
      >
        {dialog.error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      </SecurityDialog>
    </>
  );
};

/**
 * The personal keys of the signed-in person, as one row that any product mounts.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.defaultOpen=false] Starts with the list opened.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called with `'created'` or `'revoked'`.
 */
export const VeripassSecurityPersonalKeys = ({ ui = null, locale = 'en', defaultOpen = false, onChanged = null, ...args }) => {
  const look = useSecurityLook({ ui, locale });
  const base = useSecurityBase(args);
  const open = useSecurityOpen(defaultOpen);
  const state = useSecurityPersonalKeys({ services: base.services, proof: { guard: base.guard }, onChanged });

  return (
    <SecurityStandalone look={look} proofDialog={base.proofDialog}>
      <SecurityPersonalKeysRow state={state} open={open} {...look} />
    </SecurityStandalone>
  );
};
