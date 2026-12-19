import React, { useId } from 'react';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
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

import { viewCopyOf } from './VeripassOrganizationApplicationsElements.component';

/** How many there are, in the words of a section: `summaryOne` for one, `summary` with `{count}` for more. */
export function countTextOf(count, texts, { isShort = false } = {}) {
  const [one, many] = isShort ? [texts.summaryShortOne, texts.summaryShort] : [texts.summaryOne, texts.summary];

  return count === 1 ? one : fill(many, { count });
}

/**
 * A row of the applications of an organization: its icon, its name, how many it holds and, opened,
 * its entries with the action that adds one and a sentence about them. With nothing in it the row
 * offers the action at once. A person who may only read sees "View" and a short count.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.texts The texts of the section: `title`, `summary`, `none`, `opened`, `note`.
 * @param {string} props.listState A value of `LIST_STATES`.
 * @param {number} props.count How many entries there are.
 * @param {Object} props.open What `useSecurityOpen` answers.
 * @param {boolean} props.canManage Whether the person may change the section.
 * @param {boolean} props.isReadOnly Whether the person may change nothing in the panel.
 * @param {string} [props.addLabel] The action that adds one. Without it the row has none.
 * @param {Function} [props.onAdd] What it does.
 * @param {boolean} [props.isAddMain] Whether it is the main action of the panel.
 * @param {string} [props.emptyOpen] What an opened row says with nothing in it.
 */
export const ApplicationsRow = ({
  as = 'div',
  icon,
  texts,
  listState,
  count,
  open,
  canManage,
  isReadOnly,
  addLabel = '',
  onAdd = null,
  isAddMain = false,
  emptyOpen = '',
  onRetry,
  children = null,
  copy,
  colors,
}) => {
  const regionId = useId();
  const isReady = listState === LIST_STATES.ready;
  const isEmpty = isReady && !count;
  const isOffering = isEmpty && Boolean(addLabel) && !open.isOpen;
  const isShut = isEmpty && !addLabel && !open.isOpen;
  const noPermission = copy.applications.panel.noPermission;
  const add = (isMain, hasIcon) =>
    addLabel ? (
      <PeopleButton
        colors={colors}
        kind={isMain ? 'main' : 'plain'}
        lead={hasIcon ? <AddOutlinedIcon sx={{ fontSize: 16 }} /> : null}
        reason={canManage ? '' : noPermission}
        onClick={onAdd}
      >
        {addLabel}
      </PeopleButton>
    ) : null;
  const toggle = (
    <SecurityToggle
      isOpen={open.isOpen}
      onToggle={open.toggle}
      controls={regionId}
      copy={isReadOnly ? viewCopyOf(copy) : copy}
      colors={colors}
      label={texts.title}
    />
  );

  let summary = '';

  if (isReady) {
    summary = (open.isOpen && texts.opened) || (isEmpty && texts.none) || countTextOf(count, texts, { isShort: isReadOnly });
  }

  return (
    <SecurityRow
      as={as}
      icon={icon}
      title={texts.title}
      summary={summary}
      summaryShort={isReady && !open.isOpen && count ? countTextOf(count, texts, { isShort: true }) : ''}
      isOpen={open.isOpen && !isOffering}
      regionId={regionId}
      colors={colors}
      action={(isOffering && add(isAddMain, false)) || (isShut ? null : toggle)}
    >
      {listState === LIST_STATES.loading && <SecurityLoading label={copy.common.loading} colors={colors} />}
      {listState === LIST_STATES.failed && (
        <SecurityFailure message={copy.common.loadFailed} retryLabel={copy.common.retry} onRetry={onRetry} colors={colors} />
      )}
      {isReady && children}
      {isEmpty && emptyOpen && <SecurityHint colors={colors}>{emptyOpen}</SecurityHint>}
      {isReady && addLabel && (
        <SecurityActions>
          {add(isAddMain, true)}
          {texts.note && <SecurityHint colors={colors}>{texts.note}</SecurityHint>}
        </SecurityActions>
      )}
      {isReady && !addLabel && Boolean(count) && texts.note && <SecurityHint colors={colors}>{texts.note}</SecurityHint>}
    </SecurityRow>
  );
};
