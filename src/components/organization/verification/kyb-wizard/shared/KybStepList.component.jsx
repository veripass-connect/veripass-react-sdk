import React from 'react';
import { CheckCircle, RadioButtonUnchecked, WatchLaterOutlined, FactCheckOutlined } from '@mui/icons-material';
import { StepListRoot, StepButton, StepStatusText } from '../kyb-wizard.styles';
import { STEP_COPY_KEYS, STEP_STATUS } from '../kyb-wizard.helpers';

const ICON_OF_STATUS = {
  [STEP_STATUS.done]: { Icon: CheckCircle, copyKey: 'stepStatusDone' },
  [STEP_STATUS.skipped]: { Icon: WatchLaterOutlined, copyKey: 'stepStatusSkipped' },
};
const PENDING = { Icon: RadioButtonUnchecked, copyKey: 'stepStatusPending' };

/** The steps with their state (done / later / pending), on the brand panel. Every step is reachable. */
export const KybStepList = ({ steps, currentStep, statuses, onSelect, t }) => (
  <nav aria-label={t('stepListLabel')}>
    <StepListRoot>
      {steps.map((step) => {
        const isActive = step === currentStep;
        const isReview = step === 'review';
        const visual = ICON_OF_STATUS[statuses[step]] || PENDING;
        const Icon = isReview ? FactCheckOutlined : visual.Icon;
        const isDone = statuses[step] === STEP_STATUS.done;

        return (
          <li key={step}>
            <StepButton
              type="button"
              $active={isActive}
              aria-current={isActive ? 'step' : undefined}
              aria-label={isReview ? t(STEP_COPY_KEYS[step]) : `${t(STEP_COPY_KEYS[step])}: ${t(visual.copyKey)}`}
              onClick={() => onSelect(step)}
            >
              <Icon sx={{ fontSize: 16, color: isActive || isDone ? '#ffffff' : 'rgba(255, 255, 255, 0.55)' }} />
              <span>{t(STEP_COPY_KEYS[step])}</span>
              {!isReview && <StepStatusText>{t(visual.copyKey)}</StepStatusText>}
            </StepButton>
          </li>
        );
      })}
    </StepListRoot>
  </nav>
);
