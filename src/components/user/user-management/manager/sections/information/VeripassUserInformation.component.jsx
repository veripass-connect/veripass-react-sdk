import React from 'react';

import { fill } from '@components/auth/access/shared/access.copy';

import {
  PeopleAutocomplete,
  PeopleFacts,
  PeopleField,
  PeopleFormGrid,
} from '../../../shared/elements/VeripassPeopleElements.component';
import { findCountry } from '../../../shared/people-countries';
import { dateInputToMoment, longDayOf } from '../../../shared/people-flow';
import { UserEditableCard, editReasonOf } from '../../shell/VeripassUserManagerShell.component';
import { PanelSectionHeading } from '../../shell/VeripassUserPanelElements.component';
import { ADDRESS_FIELDS, GENDERS, USER_SECTIONS } from '../../user-manager-flow';
import { INFORMATION_CARDS, useUserInformation } from './useUserInformation.hook';

const ADDRESS_TEXT_FIELDS = ADDRESS_FIELDS.filter((field) => field !== 'country');

const genderTextOf = (gender, copy) => copy.information.genders[gender] || gender;

/**
 * Section "Information" of an account: personal data and address.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {{ copy: Object, colors: Object, locale: string }} props.look
 */
export const VeripassUserInformation = ({ account, look }) => {
  const { copy, colors, locale } = look;
  const section = useUserInformation({ account, locale });
  const { editor, personal, address, countries } = section;
  const { fields, placeholders } = copy.information;
  const draft = editor.draft || {};
  const nationality = findCountry(countries, personal.principal_nationality);
  const country = findCountry(countries, { code: address.country_code, name: address.country });
  const cardProps = (cardKey, title) => ({
    cardKey,
    title,
    editLabel: fill(copy.information.editLabel, { card: title }),
    editor,
    editReason: editReasonOf({ account, editor, cardKey, copy }),
    look,
    onEdit: () => section.edit(cardKey),
    onSave: () => section.save(cardKey),
    saveReason: section.hasChanges(cardKey) ? '' : copy.common.noChanges,
  });

  return (
    <>
      <PanelSectionHeading section={USER_SECTIONS.information} account={account} look={look} />
      <UserEditableCard
        {...cardProps(INFORMATION_CARDS.personal, copy.information.personalTitle)}
        view={
          <PeopleFacts
            colors={colors}
            emptyText={copy.common.empty}
            facts={[
              { key: 'birthdate', label: fields.birthdate, value: longDayOf(dateInputToMoment(personal.birthdate), locale) },
              { key: 'gender', label: fields.gender, value: genderTextOf(personal.gender, copy) },
              { key: 'principal_nationality', label: fields.principal_nationality, value: nationality?.name || '' },
            ]}
          />
        }
        form={
          <PeopleFormGrid>
            <PeopleField
              isDense
              type="date"
              label={fields.birthdate}
              value={draft.birthdate ?? ''}
              colors={colors}
              onChange={(event) => editor.change({ birthdate: event.target.value })}
            />
            <PeopleAutocomplete
              isDense
              label={fields.gender}
              placeholder={placeholders.gender}
              options={GENDERS}
              value={draft.gender || null}
              colors={colors}
              copy={copy}
              getOptionLabel={(gender) => genderTextOf(gender, copy)}
              onChange={(event, gender) => editor.change({ gender: gender || '' })}
            />
            <PeopleAutocomplete
              isDense
              label={fields.principal_nationality}
              placeholder={placeholders.principal_nationality}
              options={countries}
              value={findCountry(countries, draft.principal_nationality)}
              colors={colors}
              copy={copy}
              getOptionLabel={(option) => option.name}
              isOptionEqualToValue={(option, value) => option.code === value.code}
              onChange={(event, option) => editor.change({ principal_nationality: option || { code: '', name: '' } })}
            />
          </PeopleFormGrid>
        }
      />
      <UserEditableCard
        {...cardProps(INFORMATION_CARDS.address, copy.information.addressTitle)}
        view={
          <PeopleFacts
            colors={colors}
            emptyText={copy.common.empty}
            facts={ADDRESS_FIELDS.map((field) => ({
              key: field,
              label: fields[field],
              value: field === 'country' ? country?.name || '' : address[field],
            }))}
          />
        }
        form={
          <PeopleFormGrid>
            <PeopleAutocomplete
              isDense
              label={fields.country}
              placeholder={placeholders.country}
              options={countries}
              value={findCountry(countries, { code: draft.country_code, name: draft.country })}
              colors={colors}
              copy={copy}
              getOptionLabel={(option) => option.name}
              isOptionEqualToValue={(option, value) => option.code === value.code}
              onChange={(event, option) => editor.change({ country: option?.name || '', country_code: option?.code || '' })}
            />
            {ADDRESS_TEXT_FIELDS.map((field) => (
              <PeopleField
                isDense
                key={field}
                label={fields[field]}
                placeholder={placeholders[field]}
                value={draft[field] ?? ''}
                colors={colors}
                onChange={(event) => editor.change({ [field]: event.target.value })}
              />
            ))}
          </PeopleFormGrid>
        }
      />
    </>
  );
};
