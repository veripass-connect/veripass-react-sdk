import React from 'react';

import { AccessNotice, AccessStack } from '@components/auth/access/shared/elements/VeripassAccessElements.component';

import { VeripassSecurityProof } from '../proof/VeripassSecurityProof.component';
import { SecurityRoot } from './elements/VeripassSecurityElements.component';

/** A section mounted on its own: its root, the sentence of its last change and its own "Confirm it is you". */
export const SecurityStandalone = ({ look, notice = '', proofDialog = null, children }) => (
  <SecurityRoot colors={look.colors}>
    <AccessStack gap={10}>
      {notice && <AccessNotice tone="done">{notice}</AccessNotice>}
      {children}
    </AccessStack>
    {proofDialog && <VeripassSecurityProof proof={proofDialog} copy={look.copy} colors={look.colors} />}
  </SecurityRoot>
);
