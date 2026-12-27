// src/index.js

/* Security Standard */
export { VeripassStandardSignin as VeripassStandardSignin } from './components/auth/signin/standard-signin/VeripassStandardSignin.jsx';
export { VeripassSignInManager as VeripassSignInManager } from './components/auth/signin/manager/VeripassSignInManager.component.jsx';
export { VeripassAccessSignIn } from './components/auth/access/sign-in/VeripassAccessSignIn.component.jsx';
export { useAccessSignIn } from './components/auth/access/sign-in/useAccessSignIn.hook.jsx';
export { VeripassAccessSignUp } from './components/auth/access/sign-up/VeripassAccessSignUp.component.jsx';
export { useAccessSignUp, SIGN_UP_MODES, SIGN_UP_NEXT } from './components/auth/access/sign-up/useAccessSignUp.hook.jsx';
export { VeripassAccessRecover } from './components/auth/access/recover/VeripassAccessRecover.component.jsx';
export { VeripassAccessNewPassword } from './components/auth/access/new-password/VeripassAccessNewPassword.component.jsx';
export { VeripassAccessUnlock } from './components/auth/access/unlock/VeripassAccessUnlock.component.jsx';
export { VeripassAccessFederatedReturn } from './components/auth/access/federated-return/VeripassAccessFederatedReturn.component.jsx';
export { VeripassAccessSignedOut } from './components/auth/access/signed-out/VeripassAccessSignedOut.component.jsx';
export { VeripassAccessShell } from './components/auth/access/shared/shell/VeripassAccessShell.component.jsx';
export { VeripassAccessCodeInput } from './components/auth/access/shared/code-input/VeripassAccessCodeInput.component.jsx';
export { ACCESS_COPY, accessCopyOf } from './components/auth/access/shared/access.copy.js';

// OAuth consent (served by the backend on the issuer's origin, or mounted by a host)
export { VeripassAccessConsent } from './components/auth/consent/VeripassAccessConsent.component.jsx';
export { useConsent } from './components/auth/consent/useConsent.hook.jsx';
export { VeripassConsentRequest } from './components/auth/consent/request/VeripassConsentRequest.component.jsx';
export { useConsentRequest } from './components/auth/consent/request/useConsentRequest.hook.jsx';
export { VeripassOauthSignIn } from './components/auth/oauth-sign-in/VeripassOauthSignIn.component.jsx';
export { useOauthSignIn } from './components/auth/oauth-sign-in/useOauthSignIn.hook.jsx';
export { OAUTH_SIGN_IN_TICKET_KEY } from './components/auth/oauth-sign-in/oauth-sign-in-flow.js';
export { CONSENT_COPY, consentCopyOf } from './components/auth/consent/shared/consent.copy.js';
export { CONSENT_VIEWS, CONSENT_DECISIONS, consentLinesOf } from './components/auth/consent/shared/consent-flow.js';

// Security of the account: the whole panel, and each section with its hook
export { VeripassAccountSecurity } from './components/security/account/VeripassAccountSecurity.component.jsx';
export { useAccountSecurity } from './components/security/account/useAccountSecurity.hook.jsx';
export { VeripassOrganizationSecurity } from './components/security/organization/VeripassOrganizationSecurity.component.jsx';
export {
  useOrganizationSecurity,
  useOrganizationSecurityAccess,
} from './components/security/organization/useOrganizationSecurity.hook.jsx';
export { useOrganizationProviders } from './components/security/organization/providers/useOrganizationProviders.hook.jsx';
export { useOrganizationDomains } from './components/security/organization/domains/useOrganizationDomains.hook.jsx';
export { useOrganizationDirectory } from './components/security/organization/directory/useOrganizationDirectory.hook.jsx';
export { useOrganizationTwoStep } from './components/security/organization/two-step/useOrganizationTwoStep.hook.jsx';
export { useOrganizationRules } from './components/security/organization/rules/useOrganizationRules.hook.jsx';
export {
  useOrganizationMemberSessions,
  useMemberSessionDialog,
} from './components/security/organization/sessions/useOrganizationMemberSessions.hook.jsx';
export { VeripassPersonOpenSessions } from './components/security/organization/sessions/VeripassPersonOpenSessions.component.jsx';
export { ORGANIZATION_SECTIONS } from './components/security/organization/shared/organization-security-flow.js';
export { VeripassOrganizationApplications } from './components/security/applications/VeripassOrganizationApplications.component.jsx';
export { VeripassOrganizationAudit } from './components/security/audit/VeripassOrganizationAudit.component.jsx';
export { useOrganizationAudit, useOrganizationAuditAccess } from './components/security/audit/useOrganizationAudit.hook.jsx';
export { VeripassOrganizationVerification } from './components/organization/verification/panel/VeripassOrganizationVerification.component.jsx';
export { useOrganizationVerification } from './components/organization/verification/panel/useOrganizationVerification.hook.jsx';
export {
  ORGANIZATION_VERIFICATION_COPY,
  organizationVerificationCopyOf,
} from './components/organization/verification/panel/shared/organization-verification.copy.js';
export { organizationAuditCopyOf } from './components/security/audit/shared/organization-audit.copy.js';
export {
  useOrganizationApplications,
  useOrganizationApplicationsAccess,
} from './components/security/applications/useOrganizationApplications.hook.jsx';
export { useOrganizationClients } from './components/security/applications/clients/useOrganizationClients.hook.jsx';
export { useOrganizationResources } from './components/security/applications/resources/useOrganizationResources.hook.jsx';
export { useOrganizationKeys } from './components/security/applications/keys/useOrganizationKeys.hook.jsx';
export { useOrganizationGrants } from './components/security/applications/grants/useOrganizationGrants.hook.jsx';
export { APPLICATION_SECTIONS } from './components/security/applications/shared/organization-applications-flow.js';
export {
  VeripassOrganizationRoles,
  VeripassApplicationPermissions,
} from './components/security/roles/VeripassOrganizationRoles.component.jsx';
export { useOrganizationRoles } from './components/security/roles/useOrganizationRoles.hook.jsx';
export { VERIPASS_ROLE_ORDER, ROLE_PROBLEMS, roleLayersOf } from './components/security/roles/shared/organization-roles-flow.js';
export { VeripassSecurityPassword } from './components/security/account/password/VeripassSecurityPassword.component.jsx';
export { useSecurityPassword } from './components/security/account/password/useSecurityPassword.hook.jsx';
export { VeripassSecurityPasskeys } from './components/security/account/passkeys/VeripassSecurityPasskeys.component.jsx';
export { useSecurityPasskeys } from './components/security/account/passkeys/useSecurityPasskeys.hook.jsx';
export { VeripassSecurityTwoStep } from './components/security/account/two-step/VeripassSecurityTwoStep.component.jsx';
export { useSecurityTwoStep } from './components/security/account/two-step/useSecurityTwoStep.hook.jsx';
export { VeripassSecurityRecoveryCodes } from './components/security/account/recovery-codes/VeripassSecurityRecoveryCodes.component.jsx';
export { useSecurityRecoveryCodes } from './components/security/account/recovery-codes/useSecurityRecoveryCodes.hook.jsx';
export { VeripassSecuritySessions } from './components/security/account/sessions/VeripassSecuritySessions.component.jsx';
export { useSecuritySessions } from './components/security/account/sessions/useSecuritySessions.hook.jsx';
export { VeripassSecurityDevices } from './components/security/account/devices/VeripassSecurityDevices.component.jsx';
export { useSecurityDevices } from './components/security/account/devices/useSecurityDevices.hook.jsx';
export { VeripassSecurityPersonalKeys } from './components/security/account/personal-keys/VeripassSecurityPersonalKeys.component.jsx';
export { useSecurityPersonalKeys } from './components/security/account/personal-keys/useSecurityPersonalKeys.hook.jsx';
export { VeripassSecurityConnectedApps } from './components/security/account/connected-apps/VeripassSecurityConnectedApps.component.jsx';
export { useSecurityConnectedApps } from './components/security/account/connected-apps/useSecurityConnectedApps.hook.jsx';
export { VeripassSecurityProof } from './components/security/account/proof/VeripassSecurityProof.component.jsx';
export { useSecurityProof } from './components/security/account/proof/useSecurityProof.hook.jsx';
export { SECURITY_COPY, securityCopyOf } from './components/security/account/shared/security.copy.js';
export { SECURITY_SECTIONS } from './components/security/account/shared/security-flow.js';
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
export { VeripassOrganizationStart as VeripassOrganizationStart } from './components/organization/start/VeripassOrganizationStart.component.jsx';
export { VeripassOrganizationInvitation as VeripassOrganizationInvitation } from './components/organization/start/invitation/VeripassOrganizationInvitation.component.jsx';
export { useOrganizationStart as useOrganizationStart } from './components/organization/start/useOrganizationStart.hook.jsx';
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
export {
  VeripassOrganizationVerificationStatus,
  verificationLevelOf as veripassVerificationLevelOf,
} from './components/organization/corporate-identity/verification-status/VeripassOrganizationVerificationStatus.component.jsx';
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
export {
  NAMESPACE as CORPORATE_IDENTITY_NAMESPACE,
  ACTIONS as CORPORATE_IDENTITY_ACTIONS,
} from './components/organization/corporate-identity/VeripassOrganizationCorporateIdentity.styles.js';

/* Organization Verification (KYB) */
export {
  VeripassKybWizard,
  KYB_WIZARD_NAMESPACE,
  KYB_WIZARD_ACTIONS,
  VERIFICATION_EVENTS as VERIPASS_VERIFICATION_EVENTS,
} from './components/organization/verification/kyb-wizard/VeripassKybWizard.component.jsx';
export {
  KYB_WIZARD_DEFAULT_COPY,
  KYB_WIZARD_COPY_ES,
  KYB_WIZARD_COPY_ZH,
  KYB_WIZARD_COPY,
} from './components/organization/verification/kyb-wizard/kyb-wizard.copy.js';
export {
  ISIC_SECTIONS,
  ISIC_DIVISIONS,
  searchIsicDivisions,
} from './components/organization/verification/kyb-wizard/isic-catalog.js';

/* Service Utilities */
export {
  fetchEntityCollection,
  fetchMultipleEntities,
  updateEntityRecord,
  createEntityRecord,
  deleteEntityRecord,
} from './services/utils/entityServiceAdapter';

/* Organization Contracts */
export { VeripassOrganizationContractsList } from './components/organization/contracts/VeripassOrganizationContractsList.component.jsx';
export { VeripassContractAcceptance } from './components/organization/contracts/VeripassContractAcceptance.component.jsx';
export {
  VeripassContractViewer,
  CONTRACT_VIEWER_NAMESPACE,
  CONTRACT_VIEWER_ACTIONS,
} from './components/organization/contracts/VeripassContractViewer.component.jsx';
export { VeripassContractSigning } from './components/user/contracts/VeripassContractSigning.component.jsx';

/* Identity */

/* Team */
export { VeripassTeamManagementList as VeripassTeamManagementList } from './components/team/team-management/list/VeripassTeamManagementList.jsx';
export { VeripassMyPrincipalTeamList as VeripassMyPrincipalTeamList } from './components/team/team-management/preview/VeripassMyPrincipalTeamList.jsx';

export { AuthContext, AuthProvider, useAuth, useAdminContext } from './hooks/useAuth.hook.jsx';
export { consumeReturnTo } from './hooks/return-to.js';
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
export { readVeripassAccessToken, onVeripassAccessToken, createVeripassKeyProof } from './config/veripass-session-vault';
export { readVeripassSessionPerson, hasVeripassSession, signOutVeripass } from './config/veripass-session-reader';
export { readVeripassSessionToken } from './config/veripass-connection';
export { renewVeripassSession } from './services/security/token/renew-session';
export { AUTH_CONTRACTS, TOKEN_CONTRACTS, VERIPASS_HEADERS } from './services/base/transport-headers';
export { PASSKEY_ERRORS, createPasskey, getPasskey, isPasskeySupported } from './utils/webauthn';
export { VeripassSDKProvider, useVeripassSDK } from './features/sdk/context/VeripassSDK.context.jsx';

/* Person verification: the assistant, the status pieces and each step with its hook */
export { VeripassPersonVerification } from './components/identity/person-verification/VeripassPersonVerification.component.jsx';
export { usePersonVerification } from './components/identity/person-verification/usePersonVerification.hook.jsx';
export {
  VeripassPersonVerificationCard,
  VeripassPersonVerificationBanner,
  VeripassPersonVerificationButton,
  VeripassPersonVerificationSeal,
  VeripassPersonVerificationRecord,
} from './components/identity/person-verification/status/VeripassPersonVerificationStatus.component.jsx';
export { usePersonVerificationStatus } from './components/identity/person-verification/status/usePersonVerificationStatus.hook.jsx';
export { usePersonVerificationRequests } from './components/identity/person-verification/status/usePersonVerificationRequests.hook.jsx';
export { VeripassPersonVerificationData } from './components/identity/person-verification/data/VeripassPersonVerificationData.component.jsx';
export { usePersonVerificationData } from './components/identity/person-verification/data/usePersonVerificationData.hook.jsx';
export { VeripassPersonVerificationDocument } from './components/identity/person-verification/document/VeripassPersonVerificationDocument.component.jsx';
export { usePersonVerificationDocument } from './components/identity/person-verification/document/usePersonVerificationDocument.hook.jsx';
export {
  VeripassFaceCapture,
  FaceCaptureStage,
} from './components/identity/person-verification/face/VeripassFaceCapture.component.jsx';
export { useFaceCapture, FACE_PHASES } from './components/identity/person-verification/face/useFaceCapture.hook.jsx';
export { VeripassPersonVerificationHandoff } from './components/identity/person-verification/handoff/VeripassPersonVerificationHandoff.component.jsx';
export {
  usePersonVerificationHandoff,
  HANDOFF_PHASES,
} from './components/identity/person-verification/handoff/usePersonVerificationHandoff.hook.jsx';
export { VeripassPersonVerificationPhone } from './components/identity/person-verification/handoff/VeripassPersonVerificationPhone.component.jsx';
export { usePersonVerificationPhone } from './components/identity/person-verification/handoff/usePersonVerificationPhone.hook.jsx';
export {
  VeripassVoiceEnrolment,
  VoiceCaptureStage,
} from './components/identity/person-verification/voice/VeripassVoiceEnrolment.component.jsx';
export { useVoiceCapture, VOICE_PHASES } from './components/identity/person-verification/voice/useVoiceCapture.hook.jsx';
export { VeripassBiometricChallenge } from './components/identity/person-verification/challenge/VeripassBiometricChallenge.component.jsx';
export { useBiometricChallenge } from './components/identity/person-verification/challenge/useBiometricChallenge.hook.jsx';
export {
  VeripassSignaturePad,
  SignaturePad,
} from './components/identity/person-verification/signature/VeripassSignaturePad.component.jsx';
export { useSignaturePad } from './components/identity/person-verification/signature/useSignaturePad.hook.jsx';
export {
  PERSON_VERIFICATION_COPY,
  personVerificationCopyOf,
} from './components/identity/person-verification/shared/verification.copy.js';
export {
  VERIFICATION_LEVELS as PERSON_VERIFICATION_LEVELS,
  VERIFICATION_PARTS as PERSON_VERIFICATION_PARTS,
  VERIFICATION_EVENTS as PERSON_VERIFICATION_EVENTS,
  MODALITIES as BIOMETRIC_MODALITIES,
  SAMPLE_LIMITS as PERSON_VERIFICATION_SAMPLE_LIMITS,
  SIGNATURE_LIMITS,
  handoffLinkOf,
} from './components/identity/person-verification/shared/verification-flow.js';

/* Teams and people: the dialogs on their own, the rules and the hooks */
export { VeripassUserQuickStandardCreateDialog } from './components/user/quick-actions/create/VeripassUserQuickStandardCreate.jsx';
export { VeripassUserCreateGuidedDialog } from './components/user/quick-actions/create/VeripassUserCreateGuidedDialog.component.jsx';
export { VeripassQuickUserPreviewDialog } from './components/user/quick-actions/preview/VeripassQuickUserPreview.jsx';
export { USER_MANAGER_COPY, userManagerCopyOf } from './components/user/user-management/manager/user-manager.copy.js';
export { USER_EVENTS, USER_SECTIONS, NAVIGATION_TARGETS } from './components/user/user-management/manager/user-manager-flow.js';
export { TEAM_COPY, teamCopyOf } from './components/team/shared/team.copy.js';
export { TEAM_EVENTS, TEAM_ROLES, TEAM_STATUSES } from './components/team/shared/team-flow.js';
export { useTeams } from './components/team/shared/useTeams.hook.jsx';
export { useUserAccount } from './components/user/user-management/manager/useUserAccount.hook.jsx';
export { usePeopleServices, usePeopleSession } from './components/user/user-management/shared/usePeopleBase.hook.jsx';

/* Security of the account: face and voice */
export { VeripassSecurityBiometrics } from './components/security/account/biometrics/VeripassSecurityBiometrics.component.jsx';
export { useSecurityBiometrics } from './components/security/account/biometrics/useSecurityBiometrics.hook.jsx';
export {
  SECURITY_BIOMETRICS_COPY,
  securityBiometricsCopyOf,
} from './components/security/account/biometrics/security-biometrics.copy.js';

/* Vault: personal (veripass.me), organization and team vaults (portal), encrypted on the device */
export { VeripassVault } from './components/vault/personal/VeripassVault.component.jsx';
export { useVault } from './components/vault/personal/useVault.hook.jsx';
export { VeripassOrganizationVaults } from './components/vault/organization/VeripassOrganizationVaults.component.jsx';
export { useOrganizationVaults } from './components/vault/organization/useOrganizationVaults.hook.jsx';
export { useVaultServices, useVaultBase, useVaultLook } from './components/vault/shared/useVaultServices.hook.jsx';
export { VAULT_COPY, vaultCopyOf } from './components/vault/shared/vault.copy.js';
export {
  VAULT_EVENTS,
  VAULT_STAGES,
  VAULT_KINDS,
  VAULT_SURFACES,
  ACCESS_LEVELS,
  GRANT_KINDS,
  DEVICE_ACTIONS,
  DEVICE_FIELDS,
} from './components/vault/shared/vault-flow.js';
export * as vaultCrypto from './utils/vault-crypto/index.js';

/* Approving a sign-in from veripass.me: the wait of the sign-in screen and the request on the phone */
export { VeripassSignInApprovalWait } from './components/auth/access/sign-in/approval/VeripassSignInApprovalWait.component.jsx';
export {
  useSignInApprovalWait,
  APPROVAL_WAIT_STATES,
} from './components/auth/access/sign-in/approval/useSignInApprovalWait.hook.jsx';
export { VeripassSignInApprovalRequest } from './components/security/sign-in-approval/VeripassSignInApprovalRequest.component.jsx';
export {
  useSignInApprovalRequests,
  APPROVAL_REQUEST_STATES,
} from './components/security/sign-in-approval/useSignInApprovalRequests.hook.jsx';
export { SIGN_IN_APPROVAL_COPY, signInApprovalCopyOf } from './components/security/sign-in-approval/sign-in-approval.copy.js';
export {
  approvalIdOf,
  focusedEntryOf,
  SIGN_IN_APPROVAL_PUSH_TYPE,
} from './components/security/sign-in-approval/sign-in-approval-flow.js';

export { SUPPORTED_LOCALES, languageOf, intlLocaleOf } from './i18n/locale.js';

import './styles/fonts.css';
import './styles/styles.css';
import './styles/bootstrap-namespaced.css';

export * from './services/index';
export * as services from './services/index';
