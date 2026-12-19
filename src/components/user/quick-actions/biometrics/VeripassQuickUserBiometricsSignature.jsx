import React from 'react';

import { VeripassSignaturePad } from '@components/identity/person-verification/signature/VeripassSignaturePad.component';

/** Kept for the hosts that already mount it. It is `VeripassSignaturePad`, drawn in the page: `onUse` receives `{ strokes }`. */
export const VeripassQuickUserBiometricsSignature = ({ ui = null, locale = 'en', documentName = '', onUse = null }) => (
  <VeripassSignaturePad ui={ui} locale={locale} documentName={documentName} onUse={onUse} />
);
