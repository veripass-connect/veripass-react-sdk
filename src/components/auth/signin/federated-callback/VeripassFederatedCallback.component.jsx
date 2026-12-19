import React from 'react';
import { VeripassAccessFederatedReturn } from '../../access/federated-return/VeripassAccessFederatedReturn.component';

/**
 * Kept for the products that mount it. It is the return screen of the access screens, which also
 * exchanges the one-use code a service that enforces sends back instead of the session.
 */
export const VeripassFederatedCallback = (props) => <VeripassAccessFederatedReturn {...props} />;
