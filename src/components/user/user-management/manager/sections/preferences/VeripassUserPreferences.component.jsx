import React from 'react';
import { Box } from '@mui/material';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';

import {
  PeopleAutocomplete,
  PeopleCard,
  PeopleCardHeading,
  PeopleSwitchRow,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { failureTextOf } from '../../shell/VeripassUserManagerShell.component';
import { PanelSectionHeading } from '../../shell/VeripassUserPanelElements.component';
import { ACCOUNT_LANGUAGES, USER_SECTIONS } from '../../user-manager-flow';
import { useUserPreferences } from './useUserPreferences.hook';

const LANGUAGE_WIDTH = 320;

/**
 * Section "Preferences" of an account: its language and the notices the person wants.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {{ copy: Object, colors: Object }} props.look
 */
export const VeripassUserPreferences = ({ account, look }) => {
  const { copy, colors } = look;
  const preferences = useUserPreferences({ account });
  const reason = account.canEdit
    ? ''
    : fill(copy.common.ownerOnly, { name: account.firstName || account.name || copy.shell.nameless });
  const failure = failureTextOf(preferences.failure, copy);

  return (
    <>
      <PanelSectionHeading section={USER_SECTIONS.settings} account={account} look={look} />
      {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
      <PeopleCard colors={colors} aria-label={copy.preferences.languageTitle}>
        <PeopleCardHeading title={copy.preferences.languageTitle} colors={colors} />
        <Box sx={{ maxWidth: LANGUAGE_WIDTH }}>
          <PeopleAutocomplete
            isDense
            disableClearable
            label={copy.preferences.language}
            placeholder={copy.preferences.languagePlaceholder}
            options={ACCOUNT_LANGUAGES}
            value={ACCOUNT_LANGUAGES.includes(preferences.language) ? preferences.language : null}
            disabled={Boolean(reason) || preferences.saving === 'language'}
            hint={reason}
            colors={colors}
            copy={copy}
            getOptionLabel={(language) => copy.preferences.languages[language] || language}
            onChange={(event, language) => preferences.chooseLanguage(language)}
          />
        </Box>
      </PeopleCard>
      <PeopleCard colors={colors} aria-label={copy.preferences.noticesTitle}>
        <PeopleCardHeading title={copy.preferences.noticesTitle} lead={copy.preferences.noticesLead} colors={colors} />
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '2px' }}>
          {preferences.notices.map((notice) => (
            <PeopleSwitchRow
              key={notice.key}
              title={copy.preferences[notice.key]}
              summary={copy.preferences[`${notice.key}Text`]}
              isOn={notice.isOn}
              reason={reason}
              isBusy={preferences.saving === notice.key}
              colors={colors}
              onChange={(isOn) => preferences.switchNotice(notice, isOn)}
            />
          ))}
        </Box>
      </PeopleCard>
    </>
  );
};
