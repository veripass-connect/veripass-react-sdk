import React from 'react';
import { Box } from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import AlternateEmailOutlinedIcon from '@mui/icons-material/AlternateEmailOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import MailOutlinedIcon from '@mui/icons-material/MailOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import SportsEsportsOutlinedIcon from '@mui/icons-material/SportsEsportsOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';

import { fill } from '@components/auth/access/shared/access.copy';
import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { countryOf } from '@components/security/account/shared/security-flow';

import {
  PEOPLE_NARROW,
  PeopleButton,
  PeopleCard,
  PeopleCardHeading,
  PeopleField,
  PeopleSmallTitle,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { pluralOf } from '../../../shared/people-flow';
import { failureTextOf } from '../../shell/VeripassUserManagerShell.component';
import { PanelRow, PanelRows, PanelSectionHeading, PanelText } from '../../shell/VeripassUserPanelElements.component';
import { CONTACT_GROUPS, USER_SECTIONS } from '../../user-manager-flow';
import { useUserIdentity } from './useUserIdentity.hook';

const LIST_ICONS = Object.freeze({
  email_addresses: MailOutlinedIcon,
  phone_numbers: PhoneOutlinedIcon,
  addresses: PlaceOutlinedIcon,
  social_media_profiles: AlternateEmailOutlinedIcon,
  personal_websites: LanguageOutlinedIcon,
  professional_portfolios: WorkOutlineOutlinedIcon,
  web3_wallets: AccountBalanceWalletOutlinedIcon,
  gaming_usernames: SportsEsportsOutlinedIcon,
  online_marketplace_usernames: StorefrontOutlinedIcon,
});

const Documents = ({ section, account, look }) => {
  const { copy, colors, locale } = look;
  const { document } = section;

  return (
    <PeopleCard colors={colors} aria-label={copy.identity.documentsTitle}>
      <PeopleCardHeading
        title={copy.identity.documentsTitle}
        lead={account.isOwn ? copy.identity.documentsLead : copy.identity.documentsLeadOther}
        colors={colors}
        action={
          <PeopleButton
            colors={colors}
            reason={copy.identity.addDocumentReason}
            lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />}
            sx={{ [PEOPLE_NARROW]: { width: '100%' } }}
          >
            {copy.identity.addDocument}
          </PeopleButton>
        }
      />
      {document ? (
        <PanelRow
          as="div"
          icon={BadgeOutlinedIcon}
          title={document.type || copy.identity.documentFallback}
          summary={[
            countryOf(document.countryCode, locale) || document.country,
            fill(copy.identity.endsIn, { end: document.end }),
          ]
            .filter(Boolean)
            .join('. ')}
          state={document.isVerified ? copy.identity.verified : copy.identity.notVerified}
          tone={document.isVerified ? 'done' : 'warn'}
          colors={colors}
        />
      ) : (
        <PanelText colors={colors}>{copy.identity.noDocument}</PanelText>
      )}
    </PeopleCard>
  );
};

const manageReasonOf = ({ account, section, list, copy }) => {
  if (!account.canEdit) {
    return fill(copy.common.ownerOnly, { name: account.firstName || account.name || copy.shell.nameless });
  }

  return section.openList && section.openList !== list ? copy.common.editingOther : '';
};

const ContactList = ({ list, section, account, look }) => {
  const { copy, colors } = look;
  const title = copy.identity.lists[list];
  const entries = section.entriesOf(list);
  const isOpen = section.openList === list;
  const failure = isOpen ? failureTextOf(section.failure, copy) : '';

  return (
    <PanelRow
      icon={LIST_ICONS[list]}
      title={title}
      summary={
        isOpen || !entries.length
          ? pluralOf(entries.length, {
              none: copy.identity.countNone,
              one: copy.identity.countOne,
              many: fill(copy.identity.countMany, { count: entries.length }),
            })
          : entries.map((entry) => entry.text).join(', ')
      }
      toggle={{
        isOpen,
        label: fill(isOpen ? copy.identity.closeLabel : copy.identity.manageLabel, { list: title }),
        reason: manageReasonOf({ account, section, list, copy }),
        onToggle: () => section.toggle(list),
      }}
      colors={colors}
    >
      {isOpen && (
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
          {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
          {entries.map((entry) => (
            <Box key={entry.index} className="veripass-d-flex veripass-align-items-center" sx={{ gap: '12px' }}>
              <Box
                component="span"
                sx={{ flex: 1, minWidth: 0, fontSize: 15, lineHeight: '22px', color: colors.ink, overflowWrap: 'anywhere' }}
              >
                {entry.text}
                {entry.isPrimary && (
                  <Box component="span" sx={{ marginLeft: '8px', fontSize: 14, color: colors.soft }}>
                    {copy.identity.primary}
                  </Box>
                )}
              </Box>
              <PeopleButton
                colors={colors}
                kind="quiet"
                aria-label={fill(copy.identity.removeLabel, { entry: entry.text })}
                disabled={section.isSaving}
                onClick={() => section.remove(list, entry.index)}
              >
                {copy.common.remove}
              </PeopleButton>
            </Box>
          ))}
          <Box
            component="form"
            noValidate
            className="veripass-d-flex"
            sx={{
              // In `sx`, not as a class: the class is `!important` and would win over the narrow rule.
              alignItems: 'flex-start',
              gap: '10px',
              [PEOPLE_NARROW]: { flexDirection: 'column', alignItems: 'stretch' },
            }}
            onSubmit={(event) => {
              event.preventDefault();

              if (section.typed.trim()) {
                section.add(list);
              }
            }}
          >
            <PeopleField
              isDense
              label={fill(copy.identity.addTo, { list: title })}
              placeholder={copy.identity.placeholders[list]}
              value={section.typed}
              colors={colors}
              onChange={(event) => section.type(event.target.value)}
            />
            <PeopleButton
              colors={colors}
              kind="main"
              type="submit"
              reason={section.typed.trim() ? '' : copy.identity.addReason}
              isBusy={section.isSaving}
              sx={{ flex: 'none', marginTop: '0' }}
            >
              {copy.common.add}
            </PeopleButton>
          </Box>
        </Box>
      )}
    </PanelRow>
  );
};

/**
 * Section "Identity" of an account: the document the person was verified with and the ways to
 * reach them, in three groups.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {{ copy: Object, colors: Object, locale: string }} props.look
 */
export const VeripassUserIdentity = ({ account, look }) => {
  const { copy, colors } = look;
  const section = useUserIdentity({ account });

  return (
    <>
      <PanelSectionHeading section={USER_SECTIONS.identity} account={account} look={look} />
      <Documents section={section} account={account} look={look} />
      {CONTACT_GROUPS.map((group) => (
        <PeopleCard key={group.key} colors={colors} aria-label={copy.identity.groups[group.key]}>
          <PeopleSmallTitle colors={colors}>{copy.identity.groups[group.key]}</PeopleSmallTitle>
          <PanelRows>
            {group.lists.map((list) => (
              <ContactList key={list} list={list} section={section} account={account} look={look} />
            ))}
          </PanelRows>
        </PeopleCard>
      ))}
    </>
  );
};
