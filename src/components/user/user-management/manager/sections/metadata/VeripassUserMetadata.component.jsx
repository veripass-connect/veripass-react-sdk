import React from 'react';
import { Box } from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';

import { fill } from '@components/auth/access/shared/access.copy';

import { PEOPLE_NARROW, PeopleButton, PeopleField, PeopleMono } from '../../../shared/elements/VeripassPeopleElements.component';
import { UserEditableCard, editReasonOf } from '../../shell/VeripassUserManagerShell.component';
import { PanelSectionHeading, PanelText } from '../../shell/VeripassUserPanelElements.component';
import { USER_SECTIONS } from '../../user-manager-flow';
import { METADATA_BAGS, METADATA_ERRORS } from '../../user-metadata-values';
import { useUserMetadata } from './useUserMetadata.hook';
import { TYPE_WEIGHTS } from '@constants/compact-look';

const BAGS = Object.values(METADATA_BAGS);
const VIEW_TEMPLATE = '220px minmax(0, 1fr)';
const ROW_TEMPLATE = '220px minmax(0, 1fr) auto';

const errorTextOf = (error, copy) =>
  ({ [METADATA_ERRORS.nameRequired]: copy.metadata.nameRequired, [METADATA_ERRORS.nameRepeated]: copy.metadata.nameRepeated })[
    error
  ] || '';

const BagView = ({ rows, look }) => {
  const { copy, colors } = look;

  if (!rows.length) {
    return <PanelText colors={colors}>{copy.metadata.empty}</PanelText>;
  }

  return (
    <Box component="dl" className="veripass-d-flex veripass-flex-column" sx={{ gap: '8px', margin: 0 }}>
      {rows.map((row) => (
        <Box
          key={row.id}
          sx={{
            display: 'grid',
            gridTemplateColumns: VIEW_TEMPLATE,
            gap: '12px',
            [PEOPLE_NARROW]: { gridTemplateColumns: '1fr', gap: '2px' },
          }}
        >
          <Box component="dt" sx={{ fontWeight: 400 }}>
            <PeopleMono colors={colors}>{row.name}</PeopleMono>
          </Box>
          <Box
            component="dd"
            sx={{
              margin: 0,
              fontSize: 13,
              lineHeight: '18px',
              fontWeight: TYPE_WEIGHTS.strong,
              color: colors.ink,
              overflowWrap: 'anywhere',
            }}
          >
            {row.text}
          </Box>
        </Box>
      ))}
    </Box>
  );
};

const BagForm = ({ section, look }) => {
  const { copy, colors } = look;

  return (
    <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '12px', paddingTop: '4px' }}>
      {section.rows.map((row) => (
        <Box
          key={row.id}
          sx={{
            display: 'grid',
            gridTemplateColumns: ROW_TEMPLATE,
            gap: '10px',
            alignItems: 'start',
            [PEOPLE_NARROW]: { gridTemplateColumns: '1fr' },
          }}
        >
          <PeopleField
            isDense
            label={copy.metadata.name}
            placeholder={copy.metadata.namePlaceholder}
            value={row.name}
            disabled={row.isLocked}
            error={errorTextOf(section.errors[row.id], copy)}
            colors={colors}
            onChange={(event) => section.changeRow(row.id, { name: event.target.value })}
          />
          <PeopleField
            isDense
            label={copy.metadata.value}
            placeholder={copy.metadata.valuePlaceholder}
            value={row.text}
            disabled={row.isLocked}
            hint={row.isLocked ? copy.metadata.locked : ''}
            colors={colors}
            onChange={(event) => section.changeRow(row.id, { text: event.target.value })}
          />
          <PeopleButton
            colors={colors}
            kind="quiet"
            aria-label={
              row.name.trim() ? fill(copy.metadata.removeLabel, { name: row.name.trim() }) : copy.metadata.removeUnnamed
            }
            onClick={() => section.removeRow(row.id)}
          >
            {copy.common.remove}
          </PeopleButton>
        </Box>
      ))}
      <PanelText colors={colors}>{copy.metadata.hint}</PanelText>
    </Box>
  );
};

/**
 * Section "Metadata" of an account: the public, the private and the not validated data, each a
 * list of names and values edited in its place. Never raw JSON.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {{ copy: Object, colors: Object }} props.look
 */
export const VeripassUserMetadata = ({ account, look }) => {
  const { copy, colors } = look;
  const section = useUserMetadata({ account });
  const { editor } = section;

  const bags = BAGS.map((bag) => {
    const title = copy.metadata.bags[bag];
    const rows = section.rowsOf(bag);

    return (
      <UserEditableCard
        key={bag}
        cardKey={bag}
        title={title}
        lead={copy.metadata.leads[bag]}
        editLabel={fill(rows.length ? copy.metadata.editLabel : copy.metadata.addLabel, { bag: title })}
        editText={rows.length ? copy.common.edit : copy.common.add}
        editor={editor}
        editReason={editReasonOf({ account, editor, cardKey: bag, copy })}
        look={look}
        onEdit={() => section.edit(bag)}
        onSave={() => section.save(bag)}
        saveReason={section.hasChanges(bag) ? '' : copy.common.noChanges}
        view={<BagView rows={rows} look={look} />}
        form={<BagForm section={section} look={look} />}
        formLead={
          <PeopleButton colors={colors} lead={<AddOutlinedIcon sx={{ fontSize: 16 }} />} onClick={section.addRow}>
            {copy.metadata.addRow}
          </PeopleButton>
        }
      />
    );
  });

  return (
    <>
      <PanelSectionHeading section={USER_SECTIONS.metadata} account={account} look={look} />
      {bags}
    </>
  );
};
