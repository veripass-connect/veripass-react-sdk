import React from 'react';

import { VeripassVoiceEnrolment } from '@components/identity/person-verification/voice/VeripassVoiceEnrolment.component';

/** Kept for the hosts that already mount it. It is `VeripassVoiceEnrolment`, drawn in the page. */
export const VeripassQuickUserBiometricsVoice = ({
  ui = null,
  locale = 'en',
  onEvent = null,
  services = null,
  media = null,
  apiKey = '',
  environment = undefined,
}) => (
  <VeripassVoiceEnrolment
    ui={ui}
    locale={locale}
    onEvent={onEvent}
    services={services}
    media={media}
    apiKey={apiKey}
    environment={environment}
  />
);
