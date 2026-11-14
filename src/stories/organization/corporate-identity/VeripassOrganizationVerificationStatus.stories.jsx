import React from 'react';
import { action } from '@storybook/addon-actions';
import { VeripassOrganizationVerificationStatus } from '../../../components/organization/corporate-identity/verification-status/VeripassOrganizationVerificationStatus.component';
import { MOCK_ORGANIZATION_VERIFIED, MOCK_ORGANIZATION_UNVERIFIED, MOCK_ORGANIZATION_BASIC } from './mock-data';

export default {
  title: 'Organization/CorporateIdentity/VeripassOrganizationVerificationStatus',
  component: VeripassOrganizationVerificationStatus,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 400 }}>
        <Story />
      </div>
    ),
  ],
};

const Template = (args) => <VeripassOrganizationVerificationStatus {...args} />;

export const Verified = Template.bind({});
Verified.args = { organization: MOCK_ORGANIZATION_VERIFIED, mode: 'viewer' };

export const VerifiedAdmin = Template.bind({});
VerifiedAdmin.args = { organization: MOCK_ORGANIZATION_VERIFIED, mode: 'admin', onVerify: action('onVerify') };

export const Pending = Template.bind({});
Pending.args = { organization: MOCK_ORGANIZATION_UNVERIFIED, mode: 'viewer' };

export const PendingWithVerify = Template.bind({});
PendingWithVerify.args = { organization: MOCK_ORGANIZATION_UNVERIFIED, mode: 'admin', onVerify: action('onVerify') };

export const BasicWithRaiseLevel = Template.bind({});
BasicWithRaiseLevel.args = { organization: MOCK_ORGANIZATION_BASIC, mode: 'admin', onVerify: action('onVerify') };

export const BasicInSpanish = Template.bind({});
BasicInSpanish.args = {
  organization: MOCK_ORGANIZATION_BASIC,
  mode: 'admin',
  onVerify: action('onVerify'),
  ui: {
    copy: {
      basicTitle: 'Registrada, no verificada',
      basicLabel: 'Sin verificar por Veripass',
      basicBody:
        'Puede operar con límites bajos. Sube sus documentos y dueños para que Veripass la verifique y se quiten los límites.',
      basicAction: 'Subir de nivel',
    },
  },
};
