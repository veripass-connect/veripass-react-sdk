import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassOrganizationStart } from '@components/organization/start/VeripassOrganizationStart.component';
import { VeripassOrganizationInvitation } from '@components/organization/start/invitation/VeripassOrganizationInvitation.component';

import { accessDecorator, typeInto } from '../../auth/access/access-story.helpers';
import {
  BY_DOMAIN,
  HOST,
  INVITED,
  NAMED_USER,
  SESSION,
  TIMEOUT,
  UNNAMED_USER,
  callsOf,
  ok,
  organizationsOf,
  refused,
  startServices,
} from './organization-start.fixture';

export default {
  title: 'Organization/start/VeripassOrganizationStart',
  component: VeripassOrganizationStart,
  parameters: { layout: 'fullscreen' },
  args: { organization: HOST, user: NAMED_USER, onDone: fn(), onNavigate: fn() },
  decorators: [accessDecorator],
  loaders: [
    ({ args }) => {
      window.sessionStorage.removeItem('veripass::organization-start::draft');
      args.services?.reset();
      outage.isOn = true;
    },
  ],
};

/** A service that is down until the story brings it back, however many times the screen asks. */
const outage = { isOn: true };

const pick = async (canvas, name) => {
  await userEvent.click(await canvas.findByRole('radio', { name }));
  await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
};
const toCreate = (canvas) => pick(canvas, /Create an organization/);
const toSolo = (canvas) => pick(canvas, /Continue without an organization/);
const toChoose = (canvas) => pick(canvas, /Join my organization/);

/* The choices */

export const Choices = {
  args: { services: startServices() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'How do you want to start?' })).toHaveFocus();
    await expect(canvas.getByRole('radiogroup', { name: 'How you want to start' })).toBeVisible();
    await expect(canvas.getByRole('radio', { name: /Join my organization/ })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: /Create an organization/ })).not.toBeChecked();
    await expect(canvas.getByText('Your account is ready. Choose how you will use Nova.')).toBeVisible();
  },
};

export const ChoicesWithTheKeyboard = {
  args: { services: startServices() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const first = await canvas.findByRole('radio', { name: /Join my organization/ });

    first.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(canvas.getByRole('radio', { name: /Create an organization/ })).toBeChecked());
    await expect(canvas.getByRole('radio', { name: /Create an organization/ })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    await waitFor(() => expect(canvas.getByRole('radio', { name: /Continue without an organization/ })).toBeChecked());
    await userEvent.keyboard('{Enter}');
    await expect(await canvas.findByRole('heading', { name: 'All set, Laura' })).toBeVisible();
  },
};

export const AnotherAccount = {
  args: { services: startServices() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Sign in with another account' }));
    await expect(args.onNavigate).toHaveBeenCalledWith('sign-in', expect.anything());
  },
};

export const OldDefaultAction = {
  args: { services: startServices(), ui: { defaultAction: 'create-organization' } },
  play: async ({ canvasElement, args }) => {
    await expect(await within(canvasElement).findByRole('radio', { name: /Create an organization/ })).toBeChecked();
  },
};

/* The name of the person */

export const NameFirst = {
  args: { services: startServices(), user: UNNAMED_USER },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toCreate(canvas);
    await expect(await canvas.findByText('Step 1 of 2')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await typeInto(canvas.getByLabelText('First name'), 'Laura');
    await typeInto(canvas.getByLabelText('Last name'), 'Gómez');
    await expect(canvas.getByLabelText('Display name')).toHaveValue('Laura Gómez');
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(await canvas.findByRole('heading', { name: 'Create your organization' })).toBeVisible();
    await expect(callsOf(args.services, 'profile')).toEqual([
      { id: 'usr-new', first_name: 'Laura', last_name: 'Gómez', display_name: 'Laura Gómez' },
    ]);
  },
};

export const NameNotSaved = {
  args: { services: startServices({ profile: refused(500) }), user: UNNAMED_USER },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toCreate(canvas);
    await typeInto(await canvas.findByLabelText('First name'), 'Laura');
    await typeInto(canvas.getByLabelText('Last name'), 'Gómez');
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(await canvas.findByRole('alert')).toHaveTextContent('We could not save your name. Try again.');
    await expect(canvas.getByLabelText('First name')).toHaveValue('Laura');
  },
};

/* Joining */

export const OneOrganization = {
  args: { services: startServices({ joinable: ok({ items: [INVITED] }) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await expect(await canvas.findByText('Marta Ruiz invited you as Analyst')).toBeVisible();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(1);
    await expect(canvas.getByLabelText('Search')).toBeVisible();
  },
};

export const FiveOrganizations = {
  args: { services: startServices({ joinable: ok({ items: [INVITED, BY_DOMAIN, ...organizationsOf(3)] }) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await expect(await canvas.findByText('Admits emails of acme.co', { selector: 'li:nth-of-type(2) span' })).toBeVisible();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(5);
    await expect(canvas.getByRole('button', { name: 'Accept the invitation to Acme S.A.S.' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Join Acme Labs' })).toBeVisible();
  },
};

export const FiftyOrganizations = {
  args: { services: startServices({ joinable: ok({ items: organizationsOf(50) }) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(50));
    await typeInto(canvas.getByLabelText('Search'), 'condor');
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(5));
    await userEvent.clear(canvas.getByLabelText('Search'));
    await typeInto(canvas.getByLabelText('Search'), 'zzz');
    await expect(await canvas.findByText('No organization matches that search.')).toBeVisible();
  },
};

export const NoOrganization = {
  args: { services: startServices() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await expect(await canvas.findByText(/There are none yet/)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Create an organization' }));
    await expect(await canvas.findByRole('heading', { name: 'Create your organization' })).toBeVisible();
  },
};

export const ListNotLoaded = {
  args: {
    services: startServices({ joinable: () => (outage.isOn ? refused(500) : ok({ items: [BY_DOMAIN] })) }),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await expect(await canvas.findByRole('alert')).toHaveTextContent('We could not look for your organizations');
    outage.isOn = false;
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(await canvas.findByRole('button', { name: 'Join Acme Labs' })).toBeVisible();
  },
};

export const JoinedByDomain = {
  args: { services: startServices({ joinable: ok({ items: [INVITED, BY_DOMAIN] }) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await userEvent.click(await canvas.findByRole('button', { name: 'Join Acme Labs' }));
    await expect(await canvas.findByRole('heading', { name: 'You are now part of Acme Labs' })).toBeVisible();
    await expect(canvas.getByText('Member')).toBeVisible();
    await expect(callsOf(args.services, 'join')).toEqual([{ identity: 'usr-story', organization_id: 'org-labs' }]);
    await userEvent.click(canvas.getByRole('button', { name: 'Enter Acme Labs' }));
    await expect(args.onDone).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: 'joined', session: SESSION, organization: expect.objectContaining({ id: 'org-labs' }) }),
    );
  },
};

export const InvitationAcceptedFromTheList = {
  args: { services: startServices({ joinable: ok({ items: [INVITED, BY_DOMAIN] }) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await userEvent.click(await canvas.findByRole('button', { name: 'Accept the invitation to Acme S.A.S.' }));
    await expect(await canvas.findByRole('heading', { name: 'You are now part of Acme S.A.S.' })).toBeVisible();
    await expect(canvas.getByText(/You joined as Analyst/)).toBeVisible();
    await expect(callsOf(args.services, 'accept')).toEqual([{ id: 'inv-acme' }]);
    await expect(callsOf(args.services, 'join')).toEqual([]);
  },
};

export const JoiningRefused = {
  args: { services: startServices({ joinable: ok({ items: [BY_DOMAIN] }), join: refused(403) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await userEvent.click(await canvas.findByRole('button', { name: 'Join Acme Labs' }));
    await expect(
      await canvas.findByRole('heading', { name: 'Acme Labs does not admit that you join on your own' }),
    ).toBeVisible();
    await expect(canvas.getByText('laura.gomez@acme.co')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Back to my options' }));
    await expect(await canvas.findByRole('heading', { name: 'How do you want to start?' })).toBeVisible();
  },
};

export const JoiningFailedThenWorks = {
  args: {
    services: startServices({
      joinable: ok({ items: [BY_DOMAIN] }),
      join: (payload, attempt) => (attempt === 1 ? null : ok(SESSION)),
    }),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await userEvent.click(await canvas.findByRole('button', { name: 'Join Acme Labs' }));
    await expect(await canvas.findByRole('heading', { name: 'We could not add you to Acme Labs' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(await canvas.findByRole('heading', { name: 'You are now part of Acme Labs' })).toBeVisible();
  },
};

/* Creating */

export const IdentifierFromTheName = {
  args: { services: startServices() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toCreate(canvas);

    const name = await canvas.findByLabelText('Name of the organization');

    await waitFor(() => expect(name).toHaveFocus());
    await expect(canvas.getByRole('button', { name: 'Create organization' })).toBeDisabled();
    await typeInto(name, 'Acme S.A.S.');
    await expect(canvas.getByLabelText('Identifier')).toHaveValue('acme-s-a-s');
    await expect(await canvas.findByText('acme-s-a-s is available')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Create organization' })).toBeEnabled();
  },
};

export const IdentifierInUse = {
  args: {
    services: startServices({
      slug: (slug) => ok({ slug, is_valid: true, is_available: slug !== 'acme', suggestion: slug === 'acme' ? 'acme-2' : null }),
    }),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toCreate(canvas);
    await typeInto(await canvas.findByLabelText('Name of the organization'), 'Acme');
    await expect(await canvas.findByText('That identifier is already in use. Try acme-2.')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Create organization' })).toBeDisabled();

    const slug = canvas.getByLabelText('Identifier');

    await userEvent.clear(slug);
    await typeInto(slug, 'acme-2');
    await expect(await canvas.findByText('acme-2 is available')).toBeVisible();
    await typeInto(canvas.getByLabelText('Name of the organization'), ' Corp');
    await expect(slug).toHaveValue('acme-2');
    await expect(canvas.getByRole('button', { name: 'Create organization' })).toBeEnabled();
  },
};

export const IdentifierNotValid = {
  args: { services: startServices() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toCreate(canvas);
    await typeInto(await canvas.findByLabelText('Name of the organization'), 'Acme');
    await userEvent.clear(canvas.getByLabelText('Identifier'));
    await typeInto(canvas.getByLabelText('Identifier'), 'a');
    await expect(await canvas.findByText(/Use 2 characters or more/)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Create organization' })).toBeDisabled();
  },
};

const create = async (canvas, name = 'Acme S.A.S.') => {
  await toCreate(canvas);
  await typeInto(await canvas.findByLabelText('Name of the organization'), name);
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Create organization' })).toBeEnabled());
  await userEvent.click(canvas.getByRole('button', { name: 'Create organization' }));
};

export const Creating = {
  args: { services: startServices({ provision: () => new Promise(() => {}) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await create(canvas);
    await expect(await canvas.findByRole('heading', { name: 'Creating Acme S.A.S.' })).toBeVisible();
    await expect(canvas.getByRole('status', { name: 'In progress' })).toBeVisible();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
  },
};

export const Created = {
  args: { services: startServices() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await create(canvas);
    await expect(await canvas.findByRole('heading', { name: 'Acme S.A.S. is ready' })).toBeVisible();
    await expect(canvas.getByText('You manage it')).toBeVisible();
    await expect(canvas.getByText('acme-s-a-s')).toBeVisible();
    await expect(callsOf(args.services, 'provision')).toEqual([
      {
        organization: { display_name: 'Acme S.A.S.', slug: 'acme-s-a-s', description: '' },
        application: undefined,
        admin: { id: 'usr-story' },
      },
    ]);
    await expect(callsOf(args.services, 'switchContext')).toEqual([{ target_organization_id: 'org-new' }]);
    await userEvent.click(canvas.getByRole('button', { name: /Invite your team/ }));
    await expect(args.onNavigate).toHaveBeenCalledWith('invite-team', expect.anything());
    await userEvent.click(canvas.getByRole('button', { name: 'Enter Acme S.A.S.' }));
    await expect(args.onDone).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: 'created', session: expect.objectContaining({ token: 'story-access-token' }) }),
    );
  },
};

export const CreatedWithoutSession = {
  args: { services: startServices(), user: { ...NAMED_USER, token: undefined }, onNavigate: null },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await create(canvas);
    await expect(await canvas.findByText('You are who manages it. Sign in again to enter it.')).toBeVisible();
    await expect(callsOf(args.services, 'switchContext')).toEqual([]);
    await expect(canvas.queryByText('Invite your team')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Enter Acme S.A.S.' }));
    await expect(args.onDone).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'created', session: null }));
  },
};

export const CreationTimedOut = {
  args: { services: startServices({ provision: (payload, attempt) => (attempt === 1 ? TIMEOUT : undefined) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await create(canvas);
    await expect(await canvas.findByRole('heading', { name: 'We could not create the organization' })).toBeVisible();
    await expect(canvas.getByText(/took longer than expected\. The organization may have been created/)).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Back to the form' }));
    await expect(await canvas.findByLabelText('Name of the organization')).toHaveValue('Acme S.A.S.');
    await expect(canvas.getByLabelText('Identifier')).toHaveValue('acme-s-a-s');
  },
};

export const IdentifierTakenWhileSending = {
  args: { services: startServices({ provision: refused(409) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await create(canvas);
    await expect(await canvas.findByText('That identifier was just taken. Choose another.')).toBeVisible();
    await expect(canvas.getByLabelText('Name of the organization')).toHaveValue('Acme S.A.S.');
  },
};

export const WithAnApplication = {
  args: { services: startServices(), mode: 'developer' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toCreate(canvas);
    await typeInto(await canvas.findByLabelText('Name of the organization'), 'Acme');
    await expect(canvas.getByText('Step 1 of 2')).toBeVisible();
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Continue' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(await canvas.findByText('Step 2 of 2')).toBeVisible();
    await expect(canvas.getByRole('switch', { name: /Create my first application/ })).toBeChecked();
    await userEvent.click(canvas.getByRole('button', { name: 'Create organization' }));
    await expect(await canvas.findByText('Write the name of the application.')).toBeVisible();
    await typeInto(canvas.getByLabelText('Name of the application'), 'Portal');
    await userEvent.click(canvas.getByRole('button', { name: 'Create organization' }));
    await expect(await canvas.findByRole('heading', { name: 'Acme is ready' })).toBeVisible();
    await expect(callsOf(args.services, 'provision')[0].application).toEqual({ name: 'Portal', slug: 'portal' });
  },
};

export const WithoutAnApplication = {
  args: { services: startServices(), mode: 'developer' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toCreate(canvas);
    await typeInto(await canvas.findByLabelText('Name of the organization'), 'Acme');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Continue' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await userEvent.click(await canvas.findByRole('switch', { name: /Create my first application/ }));
    await expect(canvas.queryByLabelText('Name of the application')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Create organization' }));
    await expect(await canvas.findByRole('heading', { name: 'Acme is ready' })).toBeVisible();
    await expect(callsOf(args.services, 'provision')[0].application).toBeUndefined();
  },
};

/* Going on alone */

export const WithoutAnOrganization = {
  args: { services: startServices() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toSolo(canvas);
    await expect(await canvas.findByRole('heading', { name: 'All set, Laura' })).toBeVisible();
    await expect(callsOf(args.services, 'solo')).toEqual([{ identity: 'usr-story' }]);
    await userEvent.click(canvas.getByRole('button', { name: 'Enter Nova' }));
    await expect(args.onDone).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'solo', session: null }));
  },
};

export const AccessNotPrepared = {
  args: { services: startServices({ solo: (payload, attempt) => (attempt === 1 ? refused(500) : undefined) }) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await toSolo(canvas);
    await expect(await canvas.findByRole('heading', { name: 'We could not prepare your access to Nova' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Back' }));
    await expect(await canvas.findByRole('heading', { name: 'How do you want to start?' })).toBeVisible();
  },
};

export const RefusedByAnAccessRule = {
  args: { services: startServices({ solo: refused(470) }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await toSolo(canvas);
    await expect(await canvas.findByRole('heading', { name: 'You cannot enter from here' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Try again' })).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Back to my options' }));
    await expect(await canvas.findByRole('heading', { name: 'How do you want to start?' })).toBeVisible();
  },
};

export const JoiningRefusedByAnAccessRule = {
  args: { services: startServices({ joinable: ok({ items: [BY_DOMAIN] }), join: refused(470) }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await toChoose(canvas);
    await userEvent.click(await canvas.findByRole('button', { name: 'Join Acme Labs' }));
    await expect(await canvas.findByRole('heading', { name: 'You cannot enter from here' })).toBeVisible();
  },
};

/* An invitation opened from its email */

const Invitation = (args) => <VeripassOrganizationInvitation {...args} />;

export const InvitationFromTheEmail = {
  render: Invitation,
  args: { services: startServices(), token: 'vit_story_invitation' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'Marta Ruiz invited you to Acme S.A.S.' })).toBeVisible();
    await expect(canvas.getByText(/You will join as Analyst/)).toBeVisible();
    await expect(canvas.getByText('The invitation expires on December 24, 2026.')).toBeVisible();
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Accept the invitation' })).toHaveFocus());
    await expect(callsOf(args.services, 'invitation')).toEqual([{ token: 'vit_story_invitation' }]);
  },
};

export const InvitationAccepted = {
  render: Invitation,
  args: { services: startServices(), token: 'vit_story_invitation' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Accept the invitation' }));
    await expect(await canvas.findByRole('heading', { name: 'You are now part of Acme S.A.S.' })).toBeVisible();
    await expect(canvas.getByText('Analyst')).toBeVisible();
    await expect(callsOf(args.services, 'accept')).toEqual([{ token: 'vit_story_invitation' }]);
  },
};

export const InvitationDeclined = {
  render: Invitation,
  args: { services: startServices(), token: 'vit_story_invitation' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByRole('button', { name: 'Decline' }));
    await expect(await canvas.findByRole('heading', { name: 'You declined the invitation' })).toBeVisible();
    await expect(callsOf(args.services, 'accept')).toEqual([]);
  },
};

export const InvitationGone = {
  render: Invitation,
  args: { services: startServices({ invitation: refused(404) }), token: 'vit_story_invitation' },
  play: async ({ canvasElement, args }) => {
    await expect(
      await within(canvasElement).findByRole('heading', { name: 'This invitation is no longer available' }),
    ).toBeVisible();
  },
};

export const InvitationForAnotherAccount = {
  render: Invitation,
  args: {
    services: startServices({ invitation: refused(403, 'This invitation is for another person') }),
    token: 'vit_story_invitation',
  },
  play: async ({ canvasElement, args }) => {
    await expect(
      await within(canvasElement).findByRole('heading', { name: 'This invitation is for another account' }),
    ).toBeVisible();
  },
};

export const InvitationNotOpened = {
  render: Invitation,
  args: {
    services: startServices({ invitation: () => (outage.isOn ? null : undefined) }),
    token: 'vit_story_invitation',
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: 'We could not open the invitation' })).toBeVisible();
    outage.isOn = false;
    await userEvent.click(canvas.getByRole('button', { name: 'Try again' }));
    await expect(await canvas.findByRole('heading', { name: 'Marta Ruiz invited you to Acme S.A.S.' })).toBeVisible();
  },
};

/* Language and brand */

export const InSpanish = {
  args: { services: startServices({ joinable: ok({ items: [INVITED, BY_DOMAIN] }) }), locale: 'es' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole('heading', { name: '¿Cómo quieres empezar?' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Continuar' }));
    await expect(await canvas.findByRole('heading', { name: 'Únete a tu organización' })).toBeVisible();
    await expect(await canvas.findByRole('button', { name: 'Unirme a Acme Labs' })).toHaveTextContent('Unirme');
  },
};

export const WithTheBrandOfTheHost = {
  args: {
    services: startServices(),
    ui: { theme: { brandPrimary: '#0f5f59' }, copy: { hubSubtitle: 'Choose how you will work.' } },
  },
  play: async ({ canvasElement, args }) => {
    await expect(await within(canvasElement).findByText('Choose how you will work.')).toBeVisible();
  },
};
