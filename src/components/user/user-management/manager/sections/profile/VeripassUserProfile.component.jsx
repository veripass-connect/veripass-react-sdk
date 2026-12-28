import React from 'react';

import { fill } from '@components/auth/access/shared/access.copy';

import { PeopleFacts, PeopleField, PeopleFormGrid } from '../../../shared/elements/VeripassPeopleElements.component';
import { phoneTextOf } from '../../../shared/people-flow';
import { UserEditableCard, editReasonOf } from '../../shell/VeripassUserManagerShell.component';
import { PanelSectionHeading } from '../../shell/VeripassUserPanelElements.component';
import { PROFILE_CARDS, PROFILE_LOCKED_FIELDS, USER_SECTIONS } from '../../user-manager-flow';
import { useUserProfile } from './useUserProfile.hook';

const CARDS = [
  { key: 'name', title: 'nameTitle' },
  { key: 'contact', title: 'contactTitle' },
];

const valueOf = (profile, field) => (field === 'primary_phone_number' ? phoneTextOf(profile[field]) : profile[field] || '');

/**
 * Section "Profile" of an account: the name products show and how to reach the person.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {{ copy: Object, colors: Object }} props.look
 */
export const VeripassUserProfile = ({ account, look }) => {
  const { copy, colors } = look;
  const section = useUserProfile({ account });
  const { editor, profile } = section;

  const cards = CARDS.map((card) => {
    const title = copy.profile[card.title];
    const fields = PROFILE_CARDS[card.key];

    return (
      <UserEditableCard
        key={card.key}
        cardKey={card.key}
        title={title}
        editLabel={fill(copy.profile.editLabel, { card: title })}
        editor={editor}
        editReason={editReasonOf({ account, editor, cardKey: card.key, copy })}
        look={look}
        onEdit={() => section.edit(card.key)}
        onSave={() => section.save(card.key)}
        saveReason={section.hasChanges(card.key) ? '' : copy.common.noChanges}
        view={
          <PeopleFacts
            colors={colors}
            emptyText={copy.common.empty}
            facts={fields.map((field) => ({ key: field, label: copy.profile.fields[field], value: valueOf(profile, field) }))}
          />
        }
        form={
          <PeopleFormGrid>
            {fields.map((field) => {
              const isLocked = PROFILE_LOCKED_FIELDS.includes(field);

              return (
                <PeopleField
                  isDense
                  key={field}
                  label={copy.profile.fields[field]}
                  placeholder={copy.profile.placeholders[field]}
                  value={editor.draft?.[field] ?? ''}
                  disabled={isLocked}
                  hint={isLocked ? copy.profile.emailHint : ''}
                  colors={colors}
                  onChange={(event) => editor.change({ [field]: event.target.value })}
                />
              );
            })}
          </PeopleFormGrid>
        }
      />
    );
  });

  return (
    <>
      <PanelSectionHeading section={USER_SECTIONS.profile} account={account} look={look} />
      {cards}
    </>
  );
};
