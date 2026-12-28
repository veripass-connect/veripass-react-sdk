import React from 'react';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import FaceOutlinedIcon from '@mui/icons-material/FaceOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';

import { PeopleCard, PeopleCardHeading } from '../../../shared/elements/VeripassPeopleElements.component';
import { VERIFICATION_LEVELS } from '../../../shared/people-flow';
import { PanelRow, PanelRows } from '../../shell/VeripassUserPanelElements.component';
import { STEP_STATES, useUserVerification } from './useUserVerification.hook';

const STEP_ICONS = Object.freeze({ data: PersonOutlineOutlinedIcon, document: BadgeOutlinedIcon, face: FaceOutlinedIcon });

const LEVEL_TEXT = Object.freeze({
  [VERIFICATION_LEVELS.verified]: 'verifiedText',
  [VERIFICATION_LEVELS.identified]: 'identifiedText',
  [VERIFICATION_LEVELS.none]: 'noneText',
});

/**
 * Section "Verification" of an account: the level the service gives the person and the steps of
 * a verification, read from the profile. A host that has the live status of the verification
 * draws it instead through `renderVerification` of the manager.
 *
 * @component
 * @param {Object} props
 * @param {Object} props.account What `useUserAccount` answers.
 * @param {{ copy: Object, colors: Object }} props.look
 */
export const VeripassUserVerification = ({ account, look }) => {
  const { copy, colors } = look;
  const verification = useUserVerification({ account });
  const stepTitles = {
    data: account.isOwn ? copy.trust.data : copy.trust.dataOther,
    document: copy.trust.document,
    face: copy.trust.face,
  };

  return (
    <PeopleCard colors={colors} aria-label={copy.sections.biometrics}>
      <PeopleCardHeading
        title={copy.verification[verification.level]}
        lead={copy.trust[`${LEVEL_TEXT[verification.level]}${account.isOwn ? '' : 'Other'}`]}
        colors={colors}
        as="h3"
      />
      <PanelRows as="ol" label={copy.trust.steps}>
        {verification.steps.map((step) => {
          const isReady = step.state === STEP_STATES.ready;

          return (
            <PanelRow
              key={step.key}
              icon={STEP_ICONS[step.key]}
              title={stepTitles[step.key]}
              summary={copy.trust[step.detail]}
              state={isReady ? copy.trust.ready : copy.trust.pending}
              tone={isReady ? 'done' : ''}
              colors={colors}
            />
          );
        })}
      </PanelRows>
    </PeopleCard>
  );
};
