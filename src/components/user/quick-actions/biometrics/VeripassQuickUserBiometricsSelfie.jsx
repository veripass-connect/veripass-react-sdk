import React from 'react';

import { VeripassFaceCapture } from '@components/identity/person-verification/face/VeripassFaceCapture.component';

/**
 * Kept for the hosts that already mount it. It is `VeripassFaceCapture`: the face of the
 * signed-in person, with the ring of marks and no model downloaded.
 */
export const VeripassQuickUserBiometricsSelfie = (props) => <VeripassFaceCapture {...props} />;
