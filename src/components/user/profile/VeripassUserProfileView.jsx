import React from 'react';
import { Box } from '@mui/material';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';

import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

import { fill } from '@components/auth/access/shared/access.copy';
import { SecurityRoot, useCopied } from '@components/security/account/shared/elements/VeripassSecurityElements.component';
import {
  NAVIGATION_TARGETS,
  PUBLIC_PROFILE_ORIGIN,
  personOf,
  publicProfileUrlOf,
} from '@components/user/user-management/manager/user-manager-flow';
import { userManagerCopyOf } from '@components/user/user-management/manager/user-manager.copy';
import {
  PEOPLE_NARROW,
  PeopleAvatar,
  PeopleButton,
  PeopleCard,
  PeopleFacts,
  PeopleVerificationMark,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';
import { documentEndOf, personNameOf, phoneTextOf, verificationOf } from '@components/user/user-management/shared/people-flow';
import { usePeopleLook } from '@components/user/user-management/shared/usePeopleBase.hook';

const CARD_WIDTH = 720;
const AVATAR_SIZE = 64;

/**
 * The card of a person: who they are, how far they were verified and their public address. It
 * shows what the host hands and asks the services for nothing.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.veripassIdentity The person: `{ id, identity, profile }`, as the session keeps them.
 * @param {Function} [props.onNavigate] Called with `('profile-edit', id)` for "Edit my profile". Without it the button says why it cannot.
 * @param {{ theme: Object, copy: Object }} [props.ui]
 * @param {string} [props.locale='en'] `en`, `es` or `zh`.
 * @param {string} [props.publicProfileOrigin] Where public profiles live.
 */
export const VeripassUserProfileView = ({
  veripassIdentity = {},
  onNavigate = null,
  ui = null,
  locale = 'en',
  publicProfileOrigin = PUBLIC_PROFILE_ORIGIN,
}) => {
  const { copy, colors } = usePeopleLook({ ui, locale, copyOf: userManagerCopyOf });
  const [isCopied, copyText] = useCopied();
  const person = personOf(veripassIdentity);
  const { profile } = person;
  const name = personNameOf(profile) || copy.shell.nameless;
  const documentEnd = documentEndOf(profile.primary_national_id);
  const documentType = String(profile.primary_national_id?.type || '').trim();
  const documentText = documentType
    ? fill(copy.card.documentTypeEnds, { type: documentType, end: documentEnd })
    : fill(copy.card.documentEnds, { end: documentEnd });
  const publicUrl = publicProfileUrlOf(profile.username, publicProfileOrigin);

  return (
    <SecurityRoot colors={colors}>
      <PeopleCard colors={colors} aria-label={name} sx={{ maxWidth: CARD_WIDTH, gap: '18px', padding: '20px' }}>
        <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '16px', [PEOPLE_NARROW]: { flexWrap: 'wrap' } }}>
          <PeopleAvatar
            name={name}
            id={person.id}
            src={profile.profile_ui_settings?.profile_picture_url || ''}
            size={AVATAR_SIZE}
            colors={colors}
          />
          <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0, gap: '2px' }}>
            <Box component="h2" sx={{ margin: 0, fontSize: 20, lineHeight: '26px', fontWeight: 700, color: colors.ink }}>
              {name}
            </Box>
            <Box component="span" sx={{ fontSize: 14, lineHeight: '20px', color: colors.soft, overflowWrap: 'anywhere' }}>
              {profile.primary_email_address}
            </Box>
            <PeopleVerificationMark level={verificationOf(profile)} copy={copy} colors={colors} />
          </Box>
          <PeopleButton
            colors={colors}
            reason={onNavigate ? '' : copy.card.editReason}
            lead={<EditOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => onNavigate(NAVIGATION_TARGETS.profileEdit, person.id)}
            sx={{ [PEOPLE_NARROW]: { width: '100%' } }}
          >
            {copy.card.edit}
          </PeopleButton>
        </Box>
        <PeopleFacts
          colors={colors}
          columns={3}
          emptyText={copy.common.empty}
          facts={[
            { key: 'user', label: copy.card.user, value: profile.username },
            { key: 'phone', label: copy.card.phone, value: phoneTextOf(profile.primary_phone_number) },
            { key: 'document', label: copy.card.document, value: documentEnd ? documentText : '' },
          ]}
        />
        <Box
          className="veripass-d-flex"
          sx={{
            // In `sx`, not as a class: the class is `!important` and would win over the narrow rule.
            alignItems: 'center',
            gap: '12px',
            padding: '10px 12px',
            borderRadius: '8px',
            backgroundColor: colors.subtle,
            [PEOPLE_NARROW]: { flexDirection: 'column', alignItems: 'stretch', gap: '8px' },
          }}
        >
          <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
            <Box component="span" sx={{ fontSize: 12, lineHeight: '16px', color: colors.soft }}>
              {copy.card.publicProfile}
            </Box>
            <Box
              component="span"
              sx={{ fontSize: 14, lineHeight: '20px', color: publicUrl ? colors.ink : colors.soft, overflowWrap: 'anywhere' }}
            >
              {publicUrl || copy.common.empty}
            </Box>
          </Box>
          <PeopleButton
            colors={colors}
            reason={publicUrl ? '' : copy.card.copyReason}
            lead={<ContentCopyOutlinedIcon sx={{ fontSize: 16 }} />}
            onClick={() => copyText(publicUrl)}
          >
            <span aria-live="polite">{isCopied ? copy.common.copied : copy.card.copyLink}</span>
          </PeopleButton>
        </Box>
      </PeopleCard>
    </SecurityRoot>
  );
};
