import React from 'react';
import { Box } from '@mui/material';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import RadioButtonUncheckedOutlinedIcon from '@mui/icons-material/RadioButtonUncheckedOutlined';

import { PeopleCard, PeopleVerificationMark } from '../../../shared/elements/VeripassPeopleElements.component';
import { VERIFICATION_LEVELS } from '../../../shared/people-flow';
import { STEP_STATES, useUserVerification } from './useUserVerification.hook';

const VERIFIED_GREEN = 'var(--veripass-ui-done-fg, #15803d)';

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
      <Box className="veripass-d-flex veripass-flex-column" sx={{ gap: '6px' }}>
        <Box component="h2" sx={{ margin: 0, '& > span': { fontSize: 15, lineHeight: '20px' } }}>
          <PeopleVerificationMark level={verification.level} copy={copy} colors={colors} />
        </Box>
        <Box component="p" sx={{ margin: 0, fontSize: 13, lineHeight: '18px', color: colors.soft }}>
          {copy.trust[`${LEVEL_TEXT[verification.level]}${account.isOwn ? '' : 'Other'}`]}
        </Box>
      </Box>
      <Box
        component="ol"
        aria-label={copy.trust.steps}
        className="veripass-d-flex veripass-flex-column"
        sx={{ gap: '6px', margin: 0, padding: 0, listStyle: 'none' }}
      >
        {verification.steps.map((step) => {
          const isReady = step.state === STEP_STATES.ready;
          const Icon = isReady ? CheckCircleOutlinedIcon : RadioButtonUncheckedOutlinedIcon;

          return (
            <Box
              key={step.key}
              component="li"
              className="veripass-d-flex veripass-align-items-center"
              sx={{ gap: '12px', padding: '6px 10px', borderRadius: '8px', backgroundColor: colors.subtle }}
            >
              <Icon aria-hidden="true" sx={{ fontSize: 16, flex: 'none', color: isReady ? VERIFIED_GREEN : colors.soft }} />
              <Box className="veripass-d-flex veripass-flex-column" sx={{ flex: 1, minWidth: 0 }}>
                <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 600, color: colors.ink }}>
                  {stepTitles[step.key]}
                </Box>
                <Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: colors.soft }}>
                  {copy.trust[step.detail]}
                </Box>
              </Box>
              <Box
                component="span"
                sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 600, color: isReady ? VERIFIED_GREEN : colors.soft }}
              >
                {isReady ? copy.trust.ready : copy.trust.pending}
              </Box>
            </Box>
          );
        })}
      </Box>
    </PeopleCard>
  );
};
