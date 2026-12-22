import React, { useId } from 'react';
import DesktopWindowsOutlinedIcon from '@mui/icons-material/DesktopWindowsOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';

import { deviceNameOf, whenTextOf } from '../sessions/VeripassSecuritySessions.component';
import {
  SecurityButton,
  SecurityEntry,
  SecurityFailure,
  SecurityHint,
  SecurityLoading,
  SecurityRow,
  SecurityToggle,
} from '../shared/elements/VeripassSecurityElements.component';
import { LIST_STATES, dayOf } from '../shared/security-flow';
import { useSecurityBase, useSecurityLook, useSecurityOpen } from '../shared/useSecurityBase.hook';
import { SecurityStandalone } from '../shared/VeripassSecurityStandalone.component';
import { useSecurityDevices } from './useSecurityDevices.hook';

const nameOf = (device, copy) =>
  device.browser || device.system ? deviceNameOf(device, copy) : device.label || copy.common.unknownDevice;

function summaryOf({ state, isOpen, copy }) {
  if (state.state !== LIST_STATES.ready) {
    return '';
  }

  if (!state.devices.length) {
    return copy.devices.none;
  }

  if (isOpen) {
    return copy.devices.opened;
  }

  return state.devices.length === 1 ? copy.devices.summaryOne : fill(copy.devices.summary, { count: state.devices.length });
}

function entrySummaryOf({ device, copy, locale }) {
  const since = fill(copy.devices.since, { day: dayOf(device.firstSeenAt, locale) });
  const seen = whenTextOf(device.lastSeenAt, { copy, locale });

  return seen ? `${since}. ${fill(copy.devices.seen, { when: seen })}` : since;
}

/** The row of the remembered devices, opened in its place. `state` is what `useSecurityDevices` answers. */
export const SecurityDevicesRow = ({ state, open, copy, colors, locale, as = 'div' }) => {
  const regionId = useId();
  const isReady = state.state === LIST_STATES.ready;

  return (
    <SecurityRow
      as={as}
      icon={DesktopWindowsOutlinedIcon}
      title={copy.devices.title}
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
          label={copy.devices.title}
        />
      }
    >
      {state.state === LIST_STATES.loading && <SecurityLoading label={copy.common.loading} colors={colors} />}
      {state.state === LIST_STATES.failed && (
        <SecurityFailure message={copy.common.loadFailed} retryLabel={copy.common.retry} onRetry={state.reload} colors={colors} />
      )}
      {isReady && state.action.error && <AccessNotice tone="error">{copy.common.actionFailed}</AccessNotice>}
      {isReady && !state.devices.length && <SecurityHint colors={colors}>{copy.devices.empty}</SecurityHint>}
      {isReady &&
        state.devices.map((device) => (
          <SecurityEntry
            key={device.id}
            title={nameOf(device, copy)}
            summary={entrySummaryOf({ device, copy, locale })}
            strong={device.isCurrent ? copy.devices.current : ''}
            colors={colors}
            action={
              <SecurityButton
                colors={colors}
                onClick={() => state.forget(device)}
                isBusy={state.action.busyId === device.id}
                aria-label={fill(copy.devices.forgetNamed, { device: nameOf(device, copy) })}
              >
                {copy.devices.forget}
              </SecurityButton>
            }
          />
        ))}
      {isReady && <SecurityHint colors={colors}>{copy.devices.note}</SecurityHint>}
    </SecurityRow>
  );
};

/**
 * The remembered devices of the signed-in person, as one row that any product mounts.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `{ theme, copy }`.
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {boolean} [props.defaultOpen=false] Starts with the list opened.
 * @param {Object} [props.services] Stand-ins of the services (tests, stories).
 * @param {string} [props.apiKey] Key of the product, when its services ask for one.
 * @param {string} [props.environment] Environment of the services.
 * @param {Function} [props.onChanged] Called once a device was forgotten.
 */
export const VeripassSecurityDevices = ({ ui = null, locale = 'en', defaultOpen = false, onChanged = null, ...args }) => {
  const look = useSecurityLook({ ui, locale });
  const base = useSecurityBase(args);
  const open = useSecurityOpen(defaultOpen);
  const state = useSecurityDevices({ services: base.services, proof: { guard: base.guard }, onChanged });

  return (
    <SecurityStandalone look={look} proofDialog={base.proofDialog}>
      <SecurityDevicesRow state={state} open={open} {...look} />
    </SecurityStandalone>
  );
};
