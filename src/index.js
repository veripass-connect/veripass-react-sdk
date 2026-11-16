// src/index.js

/* Security Standard */
export { VeripassStandardSignin as VeripassStandardSignin } from './components/auth/signin/standard-signin/VeripassStandardSignin.jsx';
export { VeripassSignInManager as VeripassSignInManager } from './components/auth/signin/manager/VeripassSignInManager.component.jsx';
export { VeripassStandardSignup as VeripassStandardSignup } from './components/auth/signup/standard-signup/VeripassStandardSignup.component.jsx';
export { VeripassLogoutSuccess as VeripassLogoutSuccess } from './components/auth/logout/logout-success/VeripassLogoutSuccess.jsx';
export { VeripassStandardRecoverPassword as VeripassStandardRecoverPassword } from './components/auth/recover/recover-password/VeripassStandardRecoverPassword.jsx';
export { VeripassNewPassword as VeripassNewPassword } from './components/auth/recover/new-password/VeripassNewPassword.jsx';
export { VeripassStandardUnlock as VeripassStandardUnlock } from './components/auth/unlock/VeripassStandardUnlock.jsx';

/* Security Federated */
export { VeripassFederatedCallback as VeripassFederatedCallback } from './components/auth/signin/federated-callback/VeripassFederatedCallback.component.jsx';

/* User Quick Actions */
export { VeripassUserQuickStandardCreate as VeripassUserQuickStandardCreate } from './components/user/quick-actions/create/VeripassUserQuickStandardCreate.jsx';
export { VeripassQuickUserKyc as VeripassQuickUserKyc } from './components/user/quick-actions/kyc/VeripassQuickUserKyc.jsx';
export { VeripassQuickUserPreview as VeripassQuickUserPreview } from './components/user/quick-actions/preview/VeripassQuickUserPreview.jsx';
export { VeripassAssignAccessProfile as VeripassAssignAccessProfile } from './components/user/quick-actions/assign-access-profile/VeripassAssignAccessProfile.jsx';

/* User Quick Biometrics */
export { VeripassQuickUserBiometrics as VeripassQuickUserBiometrics } from './components/user/quick-actions/biometrics/VeripassQuickUserBiometrics.jsx';
export { VeripassQuickUserBiometricsIdDocument as VeripassQuickUserBiometricsIdDocument } from './components/user/quick-actions/biometrics/VeripassQuickUserBiometricsIdDocument.jsx';
export { VeripassQuickUserBiometricsSelfie as VeripassQuickUserBiometricsSelfie } from './components/user/quick-actions/biometrics/VeripassQuickUserBiometricsSelfie.jsx';
export { VeripassQuickUserBiometricsFingerprint as VeripassQuickUserBiometricsFingerprint } from './components/user/quick-actions/biometrics/VeripassQuickUserBiometricsFingerprint.jsx';
export { VeripassQuickUserBiometricsVoice as VeripassQuickUserBiometricsVoice } from './components/user/quick-actions/biometrics/VeripassQuickUserBiometricsVoice.jsx';
export { VeripassQuickUserBiometricsSignature as UserQuickBiometricsSignature } from './components/user/quick-actions/biometrics/VeripassQuickUserBiometricsSignature.jsx';

/* User Verify */
export { VeripassUserNotVerifiedBanner as VeripassUserNotVerifiedBanner } from './components/user/verify/VeripassUserNotVerifiedBanner';
export { VeripassUserVerificationStatus as VeripassUserVerificationStatus } from './components/user/verify/VeripassUserVerificationStatus';
export { VeripassUserVerifiedBanner as VeripassUserVerifiedBanner } from './components/user/verify/VeripassUserVerifiedBanner';
export { VeripassUserVerifyButton as VeripassUserVerifyButton } from './components/user/verify/VeripassUserVerifyButton';

// Shared
export { VeripassActionButton } from './components/shared/buttons/VeripassActionButton.component';

/* User Profile */
export { VeripassUserProfileView as VeripassUserProfileView } from './components/user/profile/VeripassUserProfileView.jsx';

/* User Management (full account/user detail with tabs) */
export { default as VeripassUserManager } from './components/user/user-management/manager/VeripassUserManager.component.jsx';

/* Organization Quick Actions */
export { VeripassOrganizationQuickStandardCreate as VeripassOrganizationQuickStandardCreate } from './components/organization/quick-actions/create/VeripassOrganizationQuickStandardCreate.jsx';

/* Organization Profile */
export { VeripassOrganizationProfileEdit as VeripassOrganizationProfileEdit } from './components/organization/profile/edit/VeripassOrganizationProfileEdit.jsx';
export { VeripassOrganizationProfilePreview as VeripassOrganizationProfilePreview } from './components/organization/profile/preview/VeripassOrganizationProfilePreview.jsx';
export { VeripassOrganizationProfileManage as VeripassOrganizationProfileManage } from './components/organization/profile/manage/VeripassOrganizationProfileManage.jsx';

/* Organization Switcher */
export { VeripassOrganizationSwitcher as VeripassOrganizationSwitcher } from './components/organization/OrganizationSwitcher/veripass-organization-switcher.component.jsx';
export { VeripassOrganizationCreate as VeripassOrganizationCreate } from './components/organization/OrganizationCreate/VeripassOrganizationCreate.component.jsx';
export { VeripassOrganizationCreateDialog as VeripassOrganizationCreateDialog } from './components/organization/OrganizationCreate/VeripassOrganizationCreateDialog.component.jsx';
export { ORGANIZATION_EVENTS as VERIPASS_ORGANIZATION_EVENTS } from './components/organization/shared/organization-context.events.js';

/* Organization Onboarding (Tenancy) */
export { VeripassTenancyOnboardingManager as VeripassTenancyOnboardingManager } from './components/organization/onboarding/tenancy/manager/VeripassTenancyOnboardingManager.component.jsx';
export { VeripassTenancyOnboardingHub as VeripassTenancyOnboardingHub } from './components/organization/onboarding/tenancy/hub/VeripassTenancyOnboardingHub.component.jsx';
export { VeripassTenancyCreateOrganization as VeripassTenancyCreateOrganization } from './components/organization/onboarding/tenancy/create-organization/VeripassTenancyCreateOrganization.component.jsx';
export { VeripassTenancyCreateApplication as VeripassTenancyCreateApplication } from './components/organization/onboarding/tenancy/create-application/VeripassTenancyCreateApplication.component.jsx';
export { VeripassTenancyChooseOrganization as VeripassTenancyChooseOrganization } from './components/organization/onboarding/tenancy/choose-organization/VeripassTenancyChooseOrganization.component.jsx';
export { VeripassTenancyAllSet as VeripassTenancyAllSet } from './components/organization/onboarding/tenancy/all-set/VeripassTenancyAllSet.component.jsx';
export { VeripassSlugInput as VeripassSlugInput } from './components/organization/onboarding/tenancy/shared/VeripassSlugInput.component.jsx';
export { VeripassSelectableCard as VeripassSelectableCard } from './components/organization/onboarding/tenancy/shared/VeripassSelectableCard.component.jsx';

/* Organization Corporate Identity */
export { VeripassOrganizationIdentityHero } from './components/organization/corporate-identity/hero/VeripassOrganizationIdentityHero.component.jsx';
export { VeripassOrganizationVerificationStatus, verificationLevelOf as veripassVerificationLevelOf } from './components/organization/corporate-identity/verification-status/VeripassOrganizationVerificationStatus.component.jsx';
export { VeripassOrganizationOfficialIdentity } from './components/organization/corporate-identity/official-identity/VeripassOrganizationOfficialIdentity.component.jsx';
export { VeripassOrganizationPublicPresence } from './components/organization/corporate-identity/public-presence/VeripassOrganizationPublicPresence.component.jsx';
export { VeripassOrganizationBranding } from './components/organization/corporate-identity/branding/VeripassOrganizationBranding.component.jsx';
export { VeripassOrganizationPublicProfilePreview } from './components/organization/corporate-identity/public-profile-preview/VeripassOrganizationPublicProfilePreview.component.jsx';
export { VeripassOrganizationMonogram } from './components/organization/corporate-identity/primitives/VeripassOrganizationMonogram.component.jsx';
export { VeripassOrganizationStatusBadge } from './components/organization/corporate-identity/primitives/VeripassOrganizationStatusBadge.component.jsx';
export { VeripassOrganizationMetadataItem } from './components/organization/corporate-identity/primitives/VeripassOrganizationMetadataItem.component.jsx';
export { VeripassOrganizationSectionHeader } from './components/organization/corporate-identity/primitives/VeripassOrganizationSectionHeader.component.jsx';
export { VeripassOrganizationEmptyState } from './components/organization/corporate-identity/primitives/VeripassOrganizationEmptyState.component.jsx';
export { VeripassOrganizationSecurityAudit } from './components/organization/corporate-identity/security-audit/VeripassOrganizationSecurityAudit.component.jsx';
export { NAMESPACE as CORPORATE_IDENTITY_NAMESPACE, ACTIONS as CORPORATE_IDENTITY_ACTIONS } from './components/organization/corporate-identity/VeripassOrganizationCorporateIdentity.styles.js';

/* Organization Verification (KYB) */
export {
  VeripassKybWizard,
  KYB_WIZARD_NAMESPACE,
  KYB_WIZARD_ACTIONS,
  VERIFICATION_EVENTS as VERIPASS_VERIFICATION_EVENTS,
} from './components/organization/verification/kyb-wizard/VeripassKybWizard.component.jsx';
export { KYB_WIZARD_DEFAULT_COPY } from './components/organization/verification/kyb-wizard/kyb-wizard.copy.js';
export { ISIC_SECTIONS, ISIC_DIVISIONS, searchIsicDivisions } from './components/organization/verification/kyb-wizard/isic-catalog.js';

/* Service Utilities */
export { fetchEntityCollection, fetchMultipleEntities, updateEntityRecord, createEntityRecord, deleteEntityRecord } from './services/utils/entityServiceAdapter';

/* Organization Contracts */
export { VeripassOrganizationContractsList } from './components/organization/contracts/VeripassOrganizationContractsList.component.jsx';
export { VeripassContractAcceptance } from './components/organization/contracts/VeripassContractAcceptance.component.jsx';
export { VeripassContractViewer, CONTRACT_VIEWER_NAMESPACE, CONTRACT_VIEWER_ACTIONS } from './components/organization/contracts/VeripassContractViewer.component.jsx';
export { VeripassContractSigning } from './components/user/contracts/VeripassContractSigning.component.jsx';

/* Identity */

/* Team */
export { VeripassTeamManagementList as VeripassTeamManagementList } from './components/team/team-management/list/VeripassTeamManagementList.jsx';
export { VeripassMyPrincipalTeamList as VeripassMyPrincipalTeamList } from './components/team/team-management/preview/VeripassMyPrincipalTeamList.jsx';

export { AuthContext, AuthProvider, useAuth, useAdminContext } from './hooks/useAuth.hook.jsx';
export { useOrganizationSwitch } from './hooks/useOrganizationSwitch.hook.jsx';
export { useFederatedAuth } from './hooks/useFederatedAuth.hook.jsx';
export { useLocalStorage as useLocalStorage } from './hooks/useLocalStorage.hook.js';
export {
  AUTH_DECISIONS,
  SECURITY_STATUS_CODE_MESSAGES,
  SECURITY_REASON_CODES,
} from './constants/security-status-code-messages.js';

/* SDK Configuration (deployment-agnostic base URL) */
export { configureVeripass, getVeripassConfig } from './config/veripass-config';
export { VeripassSDKProvider, useVeripassSDK } from './features/sdk/context/VeripassSDK.context.jsx';

import './styles/fonts.css';
import './styles/styles.css';
import './styles/bootstrap-namespaced.css';

export * from './services/index';
export * as services from './services/index';
