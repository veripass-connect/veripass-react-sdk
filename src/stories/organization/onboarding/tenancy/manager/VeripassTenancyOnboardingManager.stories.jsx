import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassTenancyOnboardingManager } from '@components/organization/onboarding/tenancy/manager/VeripassTenancyOnboardingManager.component';

import { accessDecorator, typeInto } from '../../../../auth/access/access-story.helpers';
import { BY_DOMAIN, NAMED_USER, SESSION, TIMEOUT, callsOf, ok, startServices } from '../../../start/organization-start.fixture';

/**
 * The onboarding as hosts already mount it. It draws `VeripassOrganizationStart`; these stories
 * hold the contract hosts depend on: the props of before and the event that ends the flow.
 */
export default {
  title: 'Organization/Onboarding/Tenancy/Manager/VeripassTenancyOnboardingManager',
  component: VeripassTenancyOnboardingManager,
  parameters: { layout: 'fullscreen' },
  args: { organization: { name: 'Nova', logoSrc: '', slogan: '' }, user: NAMED_USER, onEvent: fn() },
  decorators: [accessDecorator],
  loaders: [
    ({ args }) => {
      window.sessionStorage.removeItem('veripass::organization-start::draft');
      args.services?.reset();
    },
  ],
};

const ALL_SET = 'veripass-tenancy-onboarding::all-set/continue';
const PARTIAL_SESSION_KEY = 'veripass::auth::user-data';
const lastEvent = (args) => args.onEvent.mock.calls.at(-1)[0];

export const CreatesAnOrganization = {
  args: { services: startServices(), ui: { theme: { brandPrimary: '#000000' }, defaultAction: 'create-organization' } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('radio', { name: /Create an organization/ })).toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await typeInto(await canvas.findByLabelText('Name of the organization'), 'Acme');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Create organization' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Create organization' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Enter Acme' }));

    const event = lastEvent(args);

    await expect(event.action).toBe(ALL_SET);
    await expect(event.namespace).toBe('veripass-tenancy-onboarding');
    await expect(event.payload.result.organization).toEqual({ id: 'org-new', profile: { display_name: 'Acme', slug: 'acme' } });
    await expect(event.payload.session.token).toBe('story-access-token');
  },
};

export const ContinuesWithoutAnOrganization = {
  args: { services: startServices(), ui: { defaultAction: 'join-host' } },
  play: async ({ canvasElement, args }) => {
    window.localStorage.setItem(PARTIAL_SESSION_KEY, 'story-partial-session');

    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('radio', { name: /Continue without an organization/ })).toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Enter Nova' }));

    const event = lastEvent(args);

    await expect(event.action).toBe(ALL_SET);
    await expect(event.payload).toEqual({
      result: {
        organization: { id: 'org-host' },
        applicationRoleAssignment: { id: 'role-1' },
        organizationMembership: null,
      },
      session: null,
    });
    // Without a session the person signs in again: what the sign-up left is dropped, as before.
    await expect(window.localStorage.getItem(PARTIAL_SESSION_KEY)).toBeNull();
  },
};

export const JoinsAnOrganization = {
  args: {
    services: startServices({ joinable: ok({ items: [BY_DOMAIN] }) }),
    ui: { defaultAction: 'choose-organization' },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Continue' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Join Acme Labs' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Enter Acme Labs' }));

    const event = lastEvent(args);

    await expect(event.action).toBe(ALL_SET);
    await expect(event.payload.result.organizationId).toBe('org-labs');
    await expect(event.payload.session).toEqual(SESSION);
    await expect(callsOf(args.services, 'join')).toEqual([{ identity: 'usr-story', organization_id: 'org-labs' }]);
  },
};

export const DeveloperModeWithApplication = {
  args: { services: startServices(), mode: 'developer', ui: { defaultAction: 'create-organization', defaultCreateApp: true } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Continue' }));
    await typeInto(await canvas.findByLabelText('Name of the organization'), 'Acme');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Continue' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await typeInto(await canvas.findByLabelText('Name of the application'), 'Portal');
    await userEvent.click(canvas.getByRole('button', { name: 'Create organization' }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Enter Acme' }));
    await expect(lastEvent(args).payload.result.application).toEqual({ id: 'app-new', name: 'Portal', slug: 'portal' });
  },
};

export const TextsOfTheHostAsBefore = {
  args: {
    services: startServices(),
    ui: {
      copy: { hubSubtitle: 'Pick how you will work.', hubJoinTitle: 'Use Nova', hubContinueLabel: 'Next' },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Pick how you will work.')).toBeVisible();
    await expect(canvas.getByRole('radio', { name: /Use Nova/ })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Next' })).toBeVisible();
  },
};

export const TimeoutKeepsWhatWasWritten = {
  args: { services: startServices({ provision: TIMEOUT }), ui: { defaultAction: 'create-organization' } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Continue' }));
    await typeInto(await canvas.findByLabelText('Name of the organization'), 'Acme');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Create organization' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Create organization' }));
    await expect(await canvas.findByText(/took longer than expected\. The organization may have been created/)).toBeVisible();
    await expect(args.onEvent).not.toHaveBeenCalled();
  },
};
