import React from 'react';
import { Box } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { VeripassSecurityProof } from '@components/security/account/proof/VeripassSecurityProof.component';
import { useSecurityBase, useSecurityLook } from '@components/security/account/shared/useSecurityBase.hook';

import {
  PEOPLE_NARROW,
  PeopleButton,
  PeopleCard,
  PeopleFacts,
  PeopleField,
  PeopleFormActions,
  PeopleFormGrid,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { failureTextOf } from '../../shell/VeripassUserManagerShell.component';
import { SENSITIVE_GROUPS } from '../../user-sensitive-groups';
import { useUserSensitive } from './useUserSensitive.hook';

const GroupHeading = ({ group, isOpen, look, action }) => {
  const { copy, colors } = look;
  const count = { count: group.fields.length };

  return (
    <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '12px' }}>
      <LockOutlinedIcon aria-hidden="true" sx={{ fontSize: 18, flex: 'none', color: colors.soft }} />
      <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
        <Box component="h3" sx={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
          {copy.sensitive.groups[group.key]}
        </Box>
        <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {fill(isOpen ? copy.sensitive.count : copy.sensitive.countHidden, count)}
        </Box>
      </Box>
      {action}
    </Box>
  );
};

const groupSx = (colors) => ({ gap: '12px', padding: '12px', borderRadius: '8px', backgroundColor: colors.subtle });

const OpenGroup = ({ group, section, look }) => {
  const { copy, colors } = look;
  const { editor } = section;
  const isEditing = editor.key === group.key;
  const failure = isEditing ? failureTextOf(editor.failure, copy) : '';

  if (!isEditing) {
    return (
      <PeopleFacts
        colors={colors}
        columns={3}
        emptyText={copy.common.empty}
        facts={group.fields.map((field) => ({
          key: field,
          label: copy.sensitive.fields[field],
          value: section.information[field],
        }))}
      />
    );
  }

  return (
    <Box
      component="form"
      noValidate
      className="veripass-d-flex veripass-flex-column"
      sx={{ gap: '14px' }}
      onSubmit={(event) => {
        event.preventDefault();

        if (section.hasChanges(group.key)) {
          section.save(group.key);
        }
      }}
    >
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
      <PeopleFormGrid>
        {group.fields.map((field) => (
          <PeopleField
            key={field}
            label={copy.sensitive.fields[field]}
            placeholder={copy.sensitive.placeholders[field]}
            value={editor.draft[field] ?? ''}
            colors={colors}
            onChange={(event) => editor.change({ [field]: event.target.value })}
          />
        ))}
      </PeopleFormGrid>
      <PeopleFormActions>
        <PeopleButton colors={colors} onClick={editor.cancel} disabled={editor.isSaving}>
          {copy.common.cancel}
        </PeopleButton>
        <PeopleButton
          colors={colors}
          kind="main"
          type="submit"
          reason={section.hasChanges(group.key) ? '' : copy.common.noChanges}
          isBusy={editor.isSaving}
        >
          {copy.common.save}
        </PeopleButton>
      </PeopleFormActions>
    </Box>
  );
};

const OwnSensitive = ({ account, look, host }) => {
  const { copy, colors } = look;
  const security = useSecurityBase({ services: host.services, apiKey: host.apiKey, environment: host.environment });
  const securityLook = useSecurityLook({ ui: { theme: host.ui?.theme }, locale: host.locale });
  const section = useUserSensitive({ account, guard: security.guard });

  return (
    <>
      <AccessNotice tone="info">{section.hasOpened ? copy.sensitive.shownNotice : copy.sensitive.hiddenNotice}</AccessNotice>
      <PeopleCard colors={colors} aria-label={copy.sections['sensitive-information']}>
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
          {SENSITIVE_GROUPS.map((group) => {
            const isOpen = section.isOpen(group.key);
            const title = copy.sensitive.groups[group.key];

            return (
              <Box key={group.key} className="veripass-d-flex veripass-flex-column" sx={groupSx(colors)}>
                <GroupHeading
                  group={group}
                  isOpen={isOpen}
                  look={look}
                  action={
                    <Box
                      className="veripass-d-flex"
                      sx={{ gap: '8px', flex: 'none', [PEOPLE_NARROW]: { flexDirection: 'column' } }}
                    >
                      {isOpen && (
                        <PeopleButton
                          colors={colors}
                          aria-label={fill(copy.sensitive.editLabel, { group: title })}
                          reason={section.editor.key ? copy.common.editingOther : ''}
                          onClick={() => section.edit(group.key)}
                        >
                          {copy.common.edit}
                        </PeopleButton>
                      )}
                      <PeopleButton
                        colors={colors}
                        aria-expanded={isOpen}
                        aria-label={fill(isOpen ? copy.sensitive.hideLabel : copy.sensitive.showLabel, { group: title })}
                        reason={section.editor.key === group.key ? copy.common.editingOther : ''}
                        onClick={() => (isOpen ? section.hide(group.key) : section.show(group.key))}
                      >
                        {isOpen ? copy.common.hide : copy.common.show}
                      </PeopleButton>
                    </Box>
                  }
                />
                {isOpen && <OpenGroup group={group} section={section} look={look} />}
              </Box>
            );
          })}
        </Box>
      </PeopleCard>
      <VeripassSecurityProof proof={security.proofDialog} copy={securityLook.copy} colors={securityLook.colors} />
    </>
  );
};

/**
 * Section "Sensitive information" of an account: 31 data in eight groups, hidden until the person
 * confirms who they are and hidden again when they leave. On somebody else's account nothing is
 * shown: only its owner sees it.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {{ ui: Object, locale: string, services: Object, apiKey: string, environment: string }} props.host
 *   What the host handed the manager, for "Confirm it is you".
 */
export const VeripassUserSensitive = ({ account, look, host }) => {
  const { copy, colors } = look;

  if (account.isOwn) {
    return <OwnSensitive account={account} look={look} host={host} />;
  }

  return (
    <>
      <AccessNotice tone="info">{copy.sensitive.otherNotice}</AccessNotice>
      <PeopleCard colors={colors} aria-label={copy.sections['sensitive-information']}>
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
          {SENSITIVE_GROUPS.map((group) => (
            <Box key={group.key} className="veripass-d-flex veripass-flex-column" sx={groupSx(colors)}>
              <GroupHeading
                group={group}
                isOpen={false}
                look={look}
                action={
                  <PeopleButton
                    colors={colors}
                    reason={copy.sensitive.ownerReason}
                    aria-label={fill(copy.sensitive.showLabel, { group: copy.sensitive.groups[group.key] })}
                  >
                    {copy.common.show}
                  </PeopleButton>
                }
              />
            </Box>
          ))}
        </Box>
      </PeopleCard>
    </>
  );
};
