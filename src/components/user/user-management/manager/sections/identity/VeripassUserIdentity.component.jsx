import React from 'react';
import { Box } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';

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
  PeopleTable,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { pluralOf } from '../../../shared/people-flow';
import { failureTextOf } from '../../shell/VeripassUserManagerShell.component';
import { CONTACT_GROUPS } from '../../user-manager-flow';
import { useUserIdentity } from './useUserIdentity.hook';

const DOCUMENT_COLUMNS = ['columnDocument', 'columnCountry', 'columnNumber'];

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
        <PeopleTable
          label={copy.identity.table}
          colors={colors}
          template="1.3fr 0.8fr 1fr 120px"
          columns={[
            ...DOCUMENT_COLUMNS.map((key) => ({ key, title: copy.identity[key] })),
            { key: 'status', title: '', hiddenTitle: copy.identity.columnStatus },
          ]}
          rows={[
            {
              key: 'primary',
              cells: [
                <Box component="span" sx={{ fontWeight: 600 }}>
                  {document.type || copy.identity.documentFallback}
                </Box>,
                countryOf(document.countryCode, locale) || document.country || copy.common.empty,
                fill(copy.identity.endsIn, { end: document.end }),
                document.isVerified ? copy.identity.verified : copy.identity.notVerified,
              ],
            },
          ]}
        />
      ) : (
        <Box component="p" sx={{ margin: 0, fontSize: 14, lineHeight: '20px', color: colors.soft }}>
          {copy.identity.noDocument}
        </Box>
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
    <Box
      className="veripass-d-flex veripass-flex-column"
      sx={{ gap: '10px', padding: '10px 12px', borderRadius: '8px', backgroundColor: colors.subtle }}
    >
      <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '12px' }}>
        <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 160 }}>
          <Box component="h3" sx={{ margin: 0, fontSize: 15, lineHeight: '20px', fontWeight: 600, color: colors.ink }}>
            {title}
          </Box>
          <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft, overflowWrap: 'anywhere' }}>
            {isOpen || !entries.length
              ? pluralOf(entries.length, {
                  none: copy.identity.countNone,
                  one: copy.identity.countOne,
                  many: fill(copy.identity.countMany, { count: entries.length }),
                })
              : entries.map((entry) => entry.text).join(', ')}
          </Box>
        </Box>
        <PeopleButton
          colors={colors}
          aria-label={isOpen ? undefined : fill(copy.identity.manageLabel, { list: title })}
          aria-expanded={isOpen}
          reason={manageReasonOf({ account, section, list, copy })}
          onClick={() => section.toggle(list)}
        >
          {isOpen ? copy.common.collapse : copy.common.manage}
        </PeopleButton>
      </Box>
      {isOpen && (
        <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px' }}>
          {failure && <AccessNotice tone="error">{failure}</AccessNotice>}
          {entries.map((entry) => (
            <Box key={entry.index} className="veripass-d-flex veripass-align-items-center" sx={{ gap: '12px' }}>
              <Box
                component="span"
                sx={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: '20px', color: colors.ink, overflowWrap: 'anywhere' }}
              >
                {entry.text}
                {entry.isPrimary && (
                  <Box component="span" sx={{ marginLeft: '8px', fontSize: 13, color: colors.soft }}>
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
    </Box>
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
      <Documents section={section} account={account} look={look} />
      {CONTACT_GROUPS.map((group) => (
        <PeopleCard key={group.key} colors={colors} aria-label={copy.identity.groups[group.key]}>
          <PeopleSmallTitle colors={colors}>{copy.identity.groups[group.key]}</PeopleSmallTitle>
          <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
            {group.lists.map((list) => (
              <ContactList key={list} list={list} section={section} account={account} look={look} />
            ))}
          </Box>
        </PeopleCard>
      ))}
    </>
  );
};
