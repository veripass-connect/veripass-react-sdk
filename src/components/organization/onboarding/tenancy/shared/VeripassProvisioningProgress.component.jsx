import React, { useEffect, useState } from 'react';
import styled, { keyframes, css } from 'styled-components';

const STEP_DURATION_MS = 2400;

const fadeSlideUp = keyframes`
  0% {
    opacity: 0;
    transform: translateY(15px);
  }
  15% {
    opacity: 1;
    transform: translateY(0);
  }
  85% {
    opacity: 1;
    transform: translateY(0);
  }
  100% {
    opacity: 0;
    transform: translateY(-15px);
  }
`;

const fadeSlideUpLast = keyframes`
  0% {
    opacity: 0;
    transform: translateY(15px);
  }
  15% {
    opacity: 1;
    transform: translateY(0);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
`;

const ProgressStepContainer = styled('div')({
  height: '24px',
  marginTop: '16px',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  overflow: 'hidden',
  position: 'relative',
});

const ProgressText = styled('span')(
  ({ $isLast, $duration }) => css`
    font-size: 0.875rem;
    color: var(--veripass-ui-text-secondary, #64748b);
    font-weight: 500;
    position: absolute;
    font-family:
      system-ui,
      -apple-system,
      'Segoe UI',
      Roboto,
      'Helvetica Neue',
      Arial,
      sans-serif;
    animation: ${$isLast ? fadeSlideUpLast : fadeSlideUp} ${$duration}ms ease-in-out forwards;
  `,
);

/**
 * The line under a provisioning button while it runs: one message after another, holding the last one until the
 * request answers. The messages are cosmetic; the request decides when it is done.
 */
export function VeripassProvisioningProgress({ isActive = false, steps = [] }) {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    setCurrentStep(0);

    if (!isActive || !steps.length) {
      return undefined;
    }

    const interval = setInterval(() => {
      setCurrentStep((previous) => {
        if (previous < steps.length - 1) {
          return previous + 1;
        }

        clearInterval(interval);
        return previous;
      });
    }, STEP_DURATION_MS);

    return () => clearInterval(interval);
  }, [isActive, steps.length]);

  if (!isActive || !steps.length) {
    return null;
  }

  return (
    <ProgressStepContainer aria-live="polite">
      <ProgressText key={currentStep} $isLast={currentStep === steps.length - 1} $duration={STEP_DURATION_MS}>
        {steps[currentStep]}
      </ProgressText>
    </ProgressStepContainer>
  );
}
