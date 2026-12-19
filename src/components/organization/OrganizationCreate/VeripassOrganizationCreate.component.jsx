import React, { useId, useMemo } from 'react';
import { Box } from '@mui/material';
import { fill } from '@components/auth/access/shared/access.copy';
import { accessThemeOf } from '@components/auth/access/shared/access-theme';
import {
  AccessField,
  AccessHeading,
  AccessHint,
  AccessNotice,
  AccessPrimaryButton,
  AccessSecondaryButton,
  AccessStack,
} from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { SLUG_STATES } from '@components/organization/start/shared/organization-flow';
import { organizationCopyOf } from '@components/organization/start/shared/organization.copy';
import { OrganizationSlugStatus } from '@components/organization/start/shared/elements/VeripassOrganizationElements.component';
import { useOrganizationCreate } from './useOrganizationCreate.hook';
import '@styles/bootstrap-namespaced.css';
import '@styles/fonts.css';

const FONT_FAMILY = 'Karla, system-ui, sans-serif';

/** The keys hosts already pass in `ui.copy`, and the text each replaces now. */
export const legacyCopyOf = (copy = {}) => ({
  ...copy,
  common: { ...(copy.cancelLabel ? { cancel: copy.cancelLabel } : {}), ...copy.common },
  create: { ...(copy.submitLabel ? { submit: copy.submitLabel } : {}), ...copy.create },
  dialog: {
    ...(copy.createTitle ? { title: copy.createTitle } : {}),
    ...(copy.createSubtitle ? { lead: copy.createSubtitle } : {}),
    ...(copy.slugInfoText ? { slugHint: copy.slugInfoText } : {}),
    ...copy.dialog,
  },
});

/**
 * Creates an organization for the signed-in person and makes it their active context.
 * Self-contained: it checks the identifier, calls Veripass and updates the session. The host can only listen to
 * the `veripass::organization-created` event (or the optional callbacks); it implements nothing of Veripass.
 *
 * A host administrator is not switched: the new organization becomes their fixed administrator context.
 *
 * @component
 * @param {Object} props
 * @param {Object} [props.ui] `theme`, `copy`, `showHeader` (true unless a dialog draws its own title).
 * @param {string} [props.locale='en']
 * @param {string} [props.apiKey]
 * @param {string} [props.environment]
 * @param {{ name?: string, slug?: string, isSlugEdited?: boolean }} [props.organizationForm] What the form starts with.
 * @param {Object} [props.services] Stand-ins: `organizationService`, `authService`.
 * @param {function({ organization: Object, session: Object|null }): void} [props.onCreated]
 * @param {function({ message: string, response: Object }): void} [props.onError]
 * @param {function(Object): void} [props.onEvent]
 * @param {function(): void} [props.onCancel] Shows the button that cancels.
 */
export const VeripassOrganizationCreate = ({
  ui = {},
  locale = 'en',
  apiKey = '',
  environment,
  organizationForm = { name: '', slug: '', description: '', isSlugEdited: false },
  services = null,
  onCreated,
  onError,
  onEvent,
  onCancel,
}) => {
  const ids = useId();
  const copy = useMemo(() => organizationCopyOf({ locale, copy: legacyCopyOf(ui?.copy) }), [locale, ui?.copy]);
  const colors = useMemo(() => accessThemeOf(ui?.theme), [ui?.theme]);
  const { form, slug, slugError, error, isJustTaken, canSubmit, isLoading, actions } = useOrganizationCreate({
    copy,
    apiKey,
    environment,
    services,
    organizationForm,
    onCreated,
    onError,
    onEvent,
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    actions.submit();
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      className="veripass-d-flex veripass-flex-column"
      sx={{ gap: '20px', '--veripass-font': FONT_FAMILY, fontFamily: FONT_FAMILY, color: colors.ink }}
    >
      {ui?.showHeader !== false && <AccessHeading title={copy.dialog.title} lead={copy.dialog.lead} colors={colors} />}
      {error && !isJustTaken && <AccessNotice tone="error">{error}</AccessNotice>}
      <AccessField
        id={`${ids}name`}
        label={copy.create.name}
        value={form.name}
        onChange={(event) => actions.setName(event.target.value)}
        autoComplete="organization"
        autoFocus
        colors={colors}
        copy={copy}
        inputProps={{ maxLength: 120 }}
      />
      <AccessStack gap={6}>
        <AccessField
          id={`${ids}slug`}
          label={copy.create.slug}
          value={form.slug}
          onChange={(event) => actions.setSlug(event.target.value)}
          error={slugError}
          autoComplete="off"
          colors={colors}
          copy={copy}
          inputProps={{ spellCheck: false, autoCapitalize: 'none' }}
        />
        {!slugError && slug.state === SLUG_STATES.free && (
          <OrganizationSlugStatus tone="free" colors={colors}>
            {fill(copy.create.slugFree, { slug: form.slug })}
          </OrganizationSlugStatus>
        )}
        {!slugError && slug.state === SLUG_STATES.checking && (
          <OrganizationSlugStatus colors={colors}>{copy.create.slugChecking}</OrganizationSlugStatus>
        )}
        <AccessHint colors={colors}>{copy.dialog.slugHint}</AccessHint>
      </AccessStack>
      <Box className="veripass-d-flex veripass-justify-content-end veripass-flex-wrap" sx={{ gap: '10px' }}>
        {onCancel && (
          <AccessSecondaryButton
            onClick={onCancel}
            disabled={isLoading}
            colors={colors}
            sx={{ width: 'auto', height: 40, fontSize: 14, padding: '0 16px' }}
          >
            {copy.common.cancel}
          </AccessSecondaryButton>
        )}
        <AccessPrimaryButton
          type="submit"
          disabled={!canSubmit}
          isBusy={isLoading}
          colors={colors}
          sx={{ width: onCancel ? 'auto' : '100%', height: 40, fontSize: 14, padding: '0 16px' }}
        >
          {copy.create.submit}
        </AccessPrimaryButton>
      </Box>
    </Box>
  );
};
