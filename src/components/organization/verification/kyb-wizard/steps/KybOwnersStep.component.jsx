import React from 'react';
import { Box, IconButton, InputAdornment } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';

import { GUIDED_PHONE } from '@components/shared/guided/VeripassGuidedDialog.component';
import {
  PeopleButton,
  PeopleEmpty,
  PeopleField,
} from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

import { KybBlock, KybError, KybGrid, KybWhy } from '../shared/KybElements.component';
import { KybPersonDocument } from './KybRepresentativeStep.component';
import { filled, isDocumentNumberValid, ownersTotal, shareOf } from '../kyb-wizard.helpers';

const OWNER_COLUMNS = 'minmax(0, 1fr) minmax(0, 1fr) 124px';

const emptyOwner = () => ({ first_name: '', last_name: '', document_type: '', document_number: '', percentage: '' });

export const totalTextOf = (total, locale) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(Math.round(total * 100) / 100);

export const KybOwnersStep = ({ draft, update, pack, locale, t, showErrors, touched, touch, look }) => {
  const { colors } = look;
  const owners = draft.owners;
  const threshold = pack?.ubo_threshold_percent ?? 25;
  const total = ownersTotal(owners);
  const isOver = total > 100.0001;

  const setOwners = (next) => update('owners', next);
  const setOwner = (index, patch) =>
    setOwners(owners.map((owner, position) => (position === index ? { ...owner, ...patch } : owner)));
  const removeOwner = (index) => setOwners(owners.filter((owner, position) => position !== index));
  const addOwner = () => setOwners([...owners, emptyOwner()]);
  const addMe = () =>
    setOwners([
      ...owners,
      {
        ...emptyOwner(),
        first_name: draft.representative.first_name,
        last_name: draft.representative.last_name,
        document_type: draft.representative.document_type,
        document_number: draft.representative.document_number,
      },
    ]);
  const isRepresentativeListed = owners.some(
    (owner) => filled(owner.document_number) && owner.document_number === draft.representative.document_number,
  );
  const canAddMe = !isRepresentativeListed && filled(draft.representative.first_name);

  if (!owners.length) {
    return (
      <>
        <Box sx={{ border: `1px solid ${colors.hair}`, borderRadius: '10px' }}>
          <PeopleEmpty
            icon={GroupOutlinedIcon}
            title={t('ownersEmptyTitle')}
            text={t('ownersEmpty', { threshold })}
            colors={colors}
            action={
              <Box
                className="veripass-d-flex veripass-flex-column veripass-align-items-center"
                sx={{ gap: '8px', paddingTop: '4px' }}
              >
                <PeopleButton kind="main" colors={colors} lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />} onClick={addOwner}>
                  {t('ownerAddLabel')}
                </PeopleButton>
                {canAddMe && (
                  <PeopleButton colors={colors} onClick={addMe}>
                    {t('ownerAddMeLabel')}
                  </PeopleButton>
                )}
              </Box>
            }
          />
        </Box>
        {showErrors && <KybError colors={colors}>{t('ownersNoneError')}</KybError>}
        <KybWhy colors={colors}>{t('ownersWhy')}</KybWhy>
      </>
    );
  }

  return (
    <>
      <Box
        component="ul"
        className="veripass-d-flex veripass-flex-column"
        sx={{ listStyle: 'none', margin: 0, padding: 0, gap: '8px' }}
      >
        {owners.map((owner, index) => {
          const shows = (key) => showErrors || touched.has(`owners.${index}.${key}`);
          const touchField = (key) => touch(`owners.${index}.${key}`);
          const percentage = Number(owner.percentage);
          const errors = {
            first_name: shows('first_name') && !filled(owner.first_name),
            last_name: shows('last_name') && !filled(owner.last_name),
            document_type: shows('document_type') && !filled(owner.document_type),
            document_number: shows('document_number') && !isDocumentNumberValid(owner.document_number),
            percentage: shows('percentage') && (!filled(owner.percentage) || percentage < threshold || percentage > 100),
          };

          return (
            <KybBlock key={index} as="li" colors={colors}>
              <Box className="veripass-d-flex veripass-align-items-center" sx={{ gap: '10px' }}>
                <Box
                  component="h2"
                  sx={{ flex: 1, margin: 0, fontSize: 14, lineHeight: '20px', fontWeight: 700, color: colors.ink }}
                >
                  {t('ownerLabel', { number: index + 1 })}
                </Box>
                <IconButton
                  aria-label={t('ownerRemoveLabel', { number: index + 1 })}
                  title={t('ownerRemoveLabel', { number: index + 1 })}
                  onClick={() => removeOwner(index)}
                  sx={{ width: 36, height: 36, borderRadius: '8px', color: colors.soft }}
                >
                  <DeleteOutlineOutlinedIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Box>
              <KybGrid>
                <PeopleField
                  id={`kyb-owner-${index}-first-name`}
                  label={t('firstNameLabel')}
                  value={owner.first_name}
                  error={errors.first_name ? t('nameError') : ''}
                  colors={colors}
                  onChange={(event) => setOwner(index, { first_name: event.target.value })}
                  onBlur={() => touchField('first_name')}
                  autoFocus={index === owners.length - 1 && !filled(owner.first_name)}
                />
                <PeopleField
                  id={`kyb-owner-${index}-last-name`}
                  label={t('lastNameLabel')}
                  value={owner.last_name}
                  error={errors.last_name ? t('nameError') : ''}
                  colors={colors}
                  onChange={(event) => setOwner(index, { last_name: event.target.value })}
                  onBlur={() => touchField('last_name')}
                />
              </KybGrid>
              <KybGrid columns={OWNER_COLUMNS}>
                <KybPersonDocument
                  idPrefix={`kyb-owner-${index}`}
                  value={owner}
                  onChange={(patch) => setOwner(index, patch)}
                  countryCode={draft.location.country_code}
                  t={t}
                  look={look}
                  errors={errors}
                  onBlur={touchField}
                />
                <PeopleField
                  id={`kyb-owner-${index}-share`}
                  label={t('ownerPercentageLabel')}
                  value={owner.percentage}
                  error={errors.percentage ? t('ownerPercentageError', { threshold }) : ''}
                  colors={colors}
                  onChange={(event) => setOwner(index, { percentage: shareOf(event.target.value) })}
                  onBlur={() => touchField('percentage')}
                  inputProps={{ inputMode: 'decimal', autoComplete: 'off' }}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end" disableTypography sx={{ color: colors.soft }}>
                        %
                      </InputAdornment>
                    ),
                  }}
                />
              </KybGrid>
            </KybBlock>
          );
        })}
      </Box>

      <Box className="veripass-d-flex veripass-align-items-center veripass-flex-wrap" sx={{ gap: '10px' }}>
        <PeopleButton colors={colors} lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />} onClick={addOwner}>
          {t('ownerAddLabel')}
        </PeopleButton>
        {canAddMe && (
          <PeopleButton kind="quiet" colors={colors} onClick={addMe}>
            {t('ownerAddMeLabel')}
          </PeopleButton>
        )}
        <Box
          component="span"
          role="status"
          sx={{
            marginLeft: 'auto',
            fontSize: 14,
            lineHeight: '20px',
            fontWeight: 600,
            color: isOver ? colors.danger : colors.soft,
            [GUIDED_PHONE]: { marginLeft: 0, flexBasis: '100%' },
          }}
        >
          {t('ownersTotalLabel', { total: totalTextOf(total, locale) })}
        </Box>
      </Box>

      {isOver ? <KybError colors={colors}>{t('ownersTotalOver')}</KybError> : <KybWhy colors={colors}>{t('ownersWhy')}</KybWhy>}
    </>
  );
};
