import React from 'react';
import { expect, fn, userEvent, waitFor, within } from '@storybook/test';
import { VeripassOrganizationSwitcher } from '@components/organization/OrganizationSwitcher/veripass-organization-switcher.component';
import { ORGANIZATION_EVENTS } from '@components/organization/shared/organization-context.events';

import { typeInto } from '../auth/access/access-story.helpers';
import { MockAuthProvider, captureOrganizationEvent } from './_mocks/mock-veripass-api.jsx';
import {
  ACME,
  ACME_COLOMBIA,
  ACME_LABS,
  ANDINA,
  BOREAL,
  FIVE,
  FIVE_NAMES,
  HOST,
  LOGO,
  NEVER,
  NOVA_SALUD,
  PERSON_ID,
  SWITCHED_SESSION,
  callsOf,
  fiftyOrganizations,
  ok,
  readRecents,
  refused,
  rememberRecents,
  sessionOf,
  switcherServices,
} from './organization-switcher.fixture';

const VIEWPORTS = {
  phone375: { name: '375 px', styles: { width: '375px', height: '780px' } },
  desktop1140: { name: '1140 px', styles: { width: '1140px', height: '760px' } },
};

/** The page of a host: its sidebar with the switcher at the top or at the bottom, and the rest. */
const HostFrame = ({ isCondensed, isAtTheBottom, children }) => (
  <div style={{ display: 'flex', height: '100vh', minHeight: 520, background: 'var(--veripass-ui-bg-page, #f1f4f8)' }}>
    <aside
      style={{
        width: isCondensed ? 72 : 280,
        maxWidth: '100%',
        boxSizing: 'border-box',
        padding: 14,
        background: 'var(--veripass-ui-bg-surface, #ffffff)',
        borderRight: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: isAtTheBottom ? 'flex-end' : 'flex-start',
      }}
    >
      {children}
    </aside>
  </div>
);

export default {
  title: 'Organization/switcher/VeripassOrganizationSwitcher',
  component: VeripassOrganizationSwitcher,
  parameters: { layout: 'fullscreen', recentIds: [ANDINA.id, BOREAL.id] },
  args: {
    session: sessionOf(),
    login: fn(async () => {}),
    isAdmin: false,
    adminContext: null,
    setAdminContext: fn(),
    clearAdminContext: fn(),
    isAtTheBottom: false,
    onManageClick: fn(),
    onNavigate: fn(),
  },
  loaders: [
    ({ args, parameters }) => {
      rememberRecents(parameters.recentIds);
      args.services?.reset();
    },
  ],
  render: ({ session, login, isAdmin, adminContext, setAdminContext, clearAdminContext, isAtTheBottom, ...props }) => (
    <MockAuthProvider
      user={session}
      login={login}
      isAdmin={isAdmin}
      adminContext={adminContext}
      setAdminContext={setAdminContext}
      clearAdminContext={clearAdminContext}
    >
      <HostFrame isCondensed={props.isCondensed} isAtTheBottom={isAtTheBottom}>
        <VeripassOrganizationSwitcher {...props} />
      </HostFrame>
    </MockAuthProvider>
  ),
};

const page = () => within(document.body);
const triggerOf = (canvasElement) => canvasElement.querySelector('button[aria-haspopup="dialog"]');
const dialogOf = () => page().queryByRole('dialog', { name: /Change organization|Cambiar de organización/ });
const searchOf = () => page().getByRole('searchbox');
const optionOf = (name) => page().getByRole('option', { name });
const boxOf = (element) => element.getBoundingClientRect();

/** The popover is drawn in a portal: open it from the trigger, then look in the whole document. */
/* A popover fades in and out: in a window that is not in front the fade takes far longer than a second. */
const SETTLE = 5000;

const openSwitcher = async (canvasElement) => {
  await userEvent.click(triggerOf(canvasElement));
  await waitFor(() => expect(dialogOf()).toBeVisible(), { timeout: SETTLE });

  return dialogOf();
};

const closedSwitcher = () => waitFor(() => expect(dialogOf()).not.toBeInTheDocument(), { timeout: SETTLE });

/** The organizations of the list, in the order they are drawn. */
const orderOf = (names) =>
  page()
    .getAllByRole('option')
    .map((option) => names.find((name) => option.textContent.includes(name)));

/* The boards */

export const FiveOrganizations = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: ACME.name });

    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    const dialog = await openSwitcher(canvasElement);
    const list = within(page().getByRole('listbox', { name: 'Organizations' }));

    await waitFor(() => expect(page().getByRole('searchbox', { name: 'Search organizations' })).toHaveFocus());
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(list.getByText('Current')).toBeVisible();
    await expect(list.getByText('Recent')).toBeVisible();
    await expect(list.getByText('All')).toBeVisible();
    await expect(orderOf(FIVE_NAMES)).toEqual(FIVE_NAMES);

    const current = optionOf(/Acme S\.A\.S\./);

    await expect(current).toHaveAttribute('aria-selected', 'true');
    await expect(within(current).getByText('Administrator')).toBeVisible();
    await expect(within(current).getByRole('button', { name: 'Manage' })).toBeVisible();
    await expect(optionOf(/Andina Logística/)).toHaveAttribute('aria-selected', 'false');
    await expect(within(optionOf(/Andina Logística/)).queryByText('Member')).not.toBeInTheDocument();
    await expect(within(optionOf(/Nova Salud/)).getByText('Administrator')).toBeVisible();
    await expect(page().queryByText('Zafiro Cerrada')).not.toBeInTheDocument();
    await expect(page().queryByText('Yunque Inactiva')).not.toBeInTheDocument();
    await expect(page().getByRole('button', { name: 'Create an organization' })).toBeVisible();
    await expect(page().getByRole('button', { name: 'See all my organizations' })).toBeVisible();

    await expect(Math.round(boxOf(trigger).height)).toBe(48);
    await waitFor(() => expect(Math.round(boxOf(dialog).width)).toBe(320));
    await expect(Math.round(boxOf(dialog).top - boxOf(trigger).bottom)).toBe(8);
    await expect(Math.round(boxOf(dialog).left)).toBe(Math.round(boxOf(trigger).left));
  },
};

export const FiftyOrganizations = {
  args: { session: sessionOf({ organizations: fiftyOrganizations() }) },
  parameters: { recentIds: ['org-12'] },
  play: async ({ canvasElement }) => {
    await openSwitcher(canvasElement);

    const listbox = page().getByRole('listbox', { name: 'Organizations' });
    const texts = page()
      .getAllByRole('option')
      .map((option) => option.textContent);
    const at = (name) => texts.findIndex((text) => text.includes(name));

    await expect(within(listbox).getByText('All (50)')).toBeVisible();
    await expect(texts).toHaveLength(50);
    await expect(at(ACME.name)).toBe(0);
    await expect(at('Boreal 2')).toBe(1);
    await expect(at('Andina 1')).toBe(2);
    await expect(at('Andina 2')).toBeLessThan(at('Andina 5'));
    await expect(at('Delta 5')).toBeLessThan(at('Éter 1'));
    await expect(at('Éter 5')).toBeLessThan(at('Faro 1'));
    await expect(at('Horizonte 5')).toBeLessThan(at('Índigo 1'));
    await expect(at('Índigo 5')).toBeLessThan(at('Jade 1'));
    await expect(page().getByRole('button', { name: 'Create an organization' })).toBeVisible();
    await expect(window.getComputedStyle(listbox).maxHeight).toBe('360px');
    await expect(listbox.scrollHeight).toBeGreaterThan(listbox.clientHeight);
  },
};

const ACME_FAMILY = [ACME.name, ACME_LABS.name, ACME_COLOMBIA.name];

export const Search = {
  args: { session: sessionOf({ organizations: [...FIVE, ACME_COLOMBIA, ACME_LABS] }) },
  parameters: { recentIds: [ACME_LABS.id] },
  play: async ({ canvasElement }) => {
    await openSwitcher(canvasElement);
    await typeInto(searchOf(), 'acme');

    await waitFor(() => expect(orderOf(ACME_FAMILY)).toEqual(ACME_FAMILY));
    await expect(page().queryByText('Current')).not.toBeInTheDocument();
    await expect(page().queryByText('Recent')).not.toBeInTheDocument();
    await expect(within(optionOf(/Acme S\.A\.S\./)).getByRole('button', { name: 'Manage' })).toBeVisible();

    await userEvent.clear(searchOf());
    await typeInto(searchOf(), 'LOGISTICA');
    await waitFor(() => expect(page().getAllByRole('option')).toHaveLength(1));
    await expect(optionOf(/Andina Logística/)).toBeVisible();

    await userEvent.clear(searchOf());
    await expect(await page().findByText('Current')).toBeVisible();
  },
};

export const NoResults = {
  play: async ({ canvasElement }) => {
    await openSwitcher(canvasElement);
    await typeInto(searchOf(), 'zeta');

    await expect(await page().findByText('No organization has that name.')).toBeVisible();
    await expect(page().queryAllByRole('option')).toHaveLength(0);
    await expect(page().queryByText('Current')).not.toBeInTheDocument();
    await expect(page().getByRole('button', { name: 'Create an organization' })).toBeVisible();
  },
};

export const OneOrganization = {
  args: { session: sessionOf({ organizations: [ACME] }) },
  parameters: { recentIds: null },
  play: async ({ canvasElement }) => {
    await openSwitcher(canvasElement);

    await expect(page().getByText('Current')).toBeVisible();
    await expect(page().queryByText('Recent')).not.toBeInTheDocument();
    await expect(page().queryByText('All')).not.toBeInTheDocument();
    await expect(page().getAllByRole('option')).toHaveLength(1);
    await expect(optionOf(/Acme S\.A\.S\./)).toHaveAttribute('aria-selected', 'true');
    await expect(page().getByRole('button', { name: 'Create an organization' })).toBeVisible();
  },
};

export const Loading = {
  args: { isLoading: true },
  play: async ({ canvasElement }) => {
    await openSwitcher(canvasElement);

    const listbox = page().getByRole('listbox', { name: 'Organizations' });

    await expect(page().getByRole('status')).toHaveTextContent('Loading your organizations');
    await expect(listbox.querySelectorAll('li[aria-hidden="true"]')).toHaveLength(3);
    await expect(page().queryAllByRole('option')).toHaveLength(0);
    await expect(searchOf()).toBeVisible();
    await expect(page().queryByRole('button', { name: 'Create an organization' })).not.toBeInTheDocument();
    await expect(page().queryByRole('button', { name: 'See all my organizations' })).not.toBeInTheDocument();
  },
};

export const Changing = {
  args: { services: switcherServices({ switchContext: NEVER }) },
  play: async ({ canvasElement, args }) => {
    await openSwitcher(canvasElement);
    await userEvent.click(optionOf(/Andina Logística/));

    await expect(await page().findByRole('status')).toHaveTextContent('Changing to Andina Logística');
    await expect(page().getAllByRole('option')).toHaveLength(4);
    await expect(optionOf(/Acme S\.A\.S\./)).toHaveAttribute('aria-selected', 'true');
    await expect(page().queryByRole('button', { name: 'Manage' })).not.toBeInTheDocument();

    await userEvent.click(optionOf(/Boreal Estudio/));
    await expect(callsOf(args.services, 'switchContext')).toEqual([{ target_organization_id: ANDINA.id }]);
    await expect(page().getByRole('status')).toHaveTextContent('Changing to Andina Logística');
    await expect(page().getByRole('button', { name: 'Create an organization' })).toBeVisible();
  },
};

export const Failure = {
  args: {
    services: switcherServices({
      switchContext: (payload, attempt) =>
        attempt === 1 ? refused(403, 'You do not have access to this organization') : ok(SWITCHED_SESSION),
    }),
  },
  play: async ({ canvasElement, args }) => {
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.switched);

    await openSwitcher(canvasElement);
    await userEvent.click(optionOf(/Andina Logística/));

    await expect(await page().findByRole('alert')).toHaveTextContent(
      'We could not change to Andina Logística. You are still in Acme S.A.S.',
    );
    await expect(page().queryByText('You do not have access to this organization')).not.toBeInTheDocument();
    await expect(page().queryByRole('status')).not.toBeInTheDocument();
    await expect(orderOf(FIVE_NAMES)).toEqual(FIVE_NAMES);
    await expect(within(optionOf(/Acme S\.A\.S\./)).getByRole('button', { name: 'Manage' })).toBeVisible();
    await expect(args.login).not.toHaveBeenCalled();
    await expect(events.received).toHaveLength(0);

    await userEvent.click(optionOf(/Andina Logística/));
    await waitFor(() => expect(args.login).toHaveBeenCalledWith({ user: SWITCHED_SESSION }));
    await closedSwitcher();

    events.stop();
  },
};

export const Changed = {
  args: { services: switcherServices() },
  play: async ({ canvasElement, args }) => {
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.switched);

    await openSwitcher(canvasElement);
    await userEvent.click(optionOf(/Nova Salud/));

    await waitFor(() => expect(args.login).toHaveBeenCalledWith({ user: SWITCHED_SESSION }));
    await expect(callsOf(args.services, 'switchContext')).toEqual([{ target_organization_id: NOVA_SALUD.id }]);
    await expect(events.received[0].organization).toEqual({ id: NOVA_SALUD.id, display_name: NOVA_SALUD.name });
    await expect(events.received[0].session).toEqual(SWITCHED_SESSION);
    await expect(readRecents()).toEqual({ version: 1, people: { [PERSON_ID]: [NOVA_SALUD.id, ANDINA.id, BOREAL.id] } });
    await closedSwitcher();
    await expect(triggerOf(canvasElement)).toHaveFocus();

    events.stop();
  },
};

export const TriggerAtTheBottom = {
  args: { isAtTheBottom: true },
  play: async ({ canvasElement }) => {
    const trigger = triggerOf(canvasElement);
    const dialog = await openSwitcher(canvasElement);

    await expect(orderOf(FIVE_NAMES)).toEqual(FIVE_NAMES);
    await waitFor(() => expect(Math.round(boxOf(trigger).top - boxOf(dialog).bottom)).toBe(8));
    await expect(Math.round(boxOf(dialog).left)).toBe(Math.round(boxOf(trigger).left));
    await expect(boxOf(dialog).top).toBeGreaterThanOrEqual(0);
  },
};

export const Condensed = {
  args: { isCondensed: true },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Organization: Acme S.A.S. Change' });

    await expect(trigger).not.toHaveTextContent(ACME.name);

    const dialog = await openSwitcher(canvasElement);

    await expect(orderOf(FIVE_NAMES)).toEqual(FIVE_NAMES);
    await expect(Math.round(boxOf(trigger).width)).toBe(44);
    await expect(Math.round(boxOf(trigger).height)).toBe(44);
    await waitFor(() => expect(Math.round(boxOf(dialog).left - boxOf(trigger).right)).toBe(8));
    await expect(Math.round(boxOf(dialog).top)).toBe(Math.round(boxOf(trigger).top));
  },
};

/* The two widths */

const fitsTheWindow = async ({ canvasElement }) => {
  const dialog = await openSwitcher(canvasElement);
  const windowWidth = document.documentElement.clientWidth;

  await expect(orderOf(FIVE_NAMES)).toEqual(FIVE_NAMES);
  await waitFor(() => expect(boxOf(dialog).right).toBeLessThanOrEqual(windowWidth));
  await expect(boxOf(dialog).left).toBeGreaterThanOrEqual(0);
  await expect(boxOf(dialog).bottom).toBeLessThanOrEqual(document.documentElement.clientHeight);
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(windowWidth);
};

export const At375 = {
  parameters: { viewport: { viewports: VIEWPORTS, defaultViewport: 'phone375' } },
  play: fitsTheWindow,
};

export const At1140 = {
  parameters: { viewport: { viewports: VIEWPORTS, defaultViewport: 'desktop1140' } },
  play: fitsTheWindow,
};

/* The keyboard */

export const WithTheKeyboard = {
  args: { services: switcherServices({ switchContext: NEVER }) },
  play: async ({ canvasElement, args }) => {
    const trigger = triggerOf(canvasElement);

    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(searchOf()).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await closedSwitcher();
    await expect(trigger).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(searchOf()).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(optionOf(/Acme S\.A\.S\./)).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(optionOf(/Nova Salud/)).toHaveFocus();
    await userEvent.keyboard('{Home}{ArrowUp}');
    await expect(searchOf()).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect(optionOf(/Andina Logística/)).toHaveFocus();
    await userEvent.keyboard('{Enter}');

    await expect(await page().findByRole('status')).toHaveTextContent('Changing to Andina Logística');
    await expect(callsOf(args.services, 'switchContext')).toEqual([{ target_organization_id: ANDINA.id }]);
  },
};

/* What the hosts already use */

export const PendingInOtherOrganizations = {
  args: {
    badges: { [ANDINA.id]: 3, [NOVA_SALUD.id]: 120, [ACME.id]: 0 },
    ui: {
      copy: { pendingIn: '{count} waiting' },
      theme: { pendingBackground: '#193796', pendingForeground: '#ffffff' },
    },
  },
  play: async ({ canvasElement }) => {
    const trigger = triggerOf(canvasElement);
    const dot = trigger.querySelector('span[aria-hidden="true"] + span[aria-hidden="true"]');

    await expect(dot).toBeInTheDocument();
    await expect(window.getComputedStyle(dot).backgroundColor).toBe('rgb(25, 55, 150)');

    await openSwitcher(canvasElement);

    await expect(within(optionOf(/Andina Logística/)).getByLabelText('3 waiting')).toHaveTextContent('3');
    await expect(within(optionOf(/Nova Salud/)).getByLabelText('120 waiting')).toHaveTextContent('99+');
    await expect(within(optionOf(/Acme S\.A\.S\./)).queryByLabelText(/waiting/)).not.toBeInTheDocument();
  },
};

export const ManageAndSeeAll = {
  play: async ({ canvasElement, args }) => {
    await openSwitcher(canvasElement);
    await userEvent.click(page().getByRole('button', { name: 'Manage' }));

    await expect(args.onManageClick).toHaveBeenCalledWith({ id: ACME.id, displayName: ACME.name, roleName: 'Administrator' });
    await closedSwitcher();

    await openSwitcher(canvasElement);
    await userEvent.click(page().getByRole('button', { name: 'See all my organizations' }));

    await expect(args.onNavigate).toHaveBeenCalledWith('organizations', expect.anything());
    await closedSwitcher();
  },
};

export const WithNoHandlers = {
  args: { onManageClick: undefined, onNavigate: undefined },
  play: async ({ canvasElement }) => {
    await openSwitcher(canvasElement);

    await expect(page().queryByRole('button', { name: 'Manage' })).not.toBeInTheDocument();
    await expect(page().queryByText('See all my organizations')).not.toBeInTheDocument();
    await expect(page().getByRole('button', { name: 'Create an organization' })).toBeVisible();
  },
};

export const SeeAllAsALink = {
  args: { onNavigate: undefined, ui: { organizationsUrl: '/organizations' } },
  play: async ({ canvasElement }) => {
    await openSwitcher(canvasElement);

    await expect(page().getByRole('link', { name: 'See all my organizations' })).toHaveAttribute('href', '/organizations');
  },
};

export const CreateOpensItsOwnDialog = {
  play: async ({ canvasElement }) => {
    await openSwitcher(canvasElement);
    await userEvent.click(page().getByRole('button', { name: 'Create an organization' }));

    const created = await page().findByRole('dialog', { name: 'Create an organization' });

    await waitFor(() => expect(created).toBeVisible(), { timeout: SETTLE });
    await closedSwitcher();
  },
};

export const CreateDelegatedToTheHost = {
  args: { onCreateOrganizationClick: fn() },
  play: async ({ canvasElement, args }) => {
    await openSwitcher(canvasElement);
    await userEvent.click(page().getByRole('button', { name: 'Create an organization' }));

    await expect(args.onCreateOrganizationClick).toHaveBeenCalled();
    await closedSwitcher();
    await expect(page().queryByRole('dialog', { name: 'Create an organization' })).not.toBeInTheDocument();
  },
};

export const WithALogo = {
  args: { session: sessionOf({ organizations: [{ ...ACME, logo: LOGO }, ANDINA] }) },
  parameters: { recentIds: null },
  play: async ({ canvasElement }) => {
    await expect(triggerOf(canvasElement).querySelector('img')).toHaveAttribute('src', LOGO);

    await openSwitcher(canvasElement);

    await expect(optionOf(/Acme S\.A\.S\./).querySelector('img')).toHaveAttribute('src', LOGO);
    await expect(optionOf(/Andina Logística/).querySelector('img')).not.toBeInTheDocument();
    await expect(optionOf(/Andina Logística/)).toHaveTextContent('AL');
  },
};

export const InSpanish = {
  args: { locale: 'es', isCondensed: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Organización: Acme S.A.S. Cambiar' })).toBeVisible();

    await openSwitcher(canvasElement);

    await expect(page().getByRole('searchbox', { name: 'Buscar organización' })).toBeVisible();
    await expect(page().getByRole('listbox', { name: 'Organizaciones' })).toBeVisible();
    await expect(page().getByText('Actual')).toBeVisible();
    await expect(page().getByText('Recientes')).toBeVisible();
    await expect(page().getByText('Todas')).toBeVisible();
    await expect(page().getByRole('button', { name: 'Gestionar' })).toBeVisible();
    await expect(page().getByRole('button', { name: 'Crear una organización' })).toBeVisible();
    await expect(page().getByRole('button', { name: 'Ver todas mis organizaciones' })).toBeVisible();

    await typeInto(searchOf(), 'zeta');
    await expect(await page().findByText('Ninguna organización se llama así.')).toBeVisible();
  },
};

export const WithTheBrandOfTheHost = {
  args: { ui: { theme: { brandPrimary: '#0f5f59' } } },
  play: async ({ canvasElement }) => {
    await openSwitcher(canvasElement);

    await expect(window.getComputedStyle(optionOf(/Acme S\.A\.S\./).querySelector('svg')).color).toBe('rgb(15, 95, 89)');
  },
};

/* A host administrator */

const adminArgs = {
  isAdmin: true,
  session: sessionOf({ organizations: [{ id: HOST.id, name: 'Nova', role: 'Administrator' }], activeId: HOST.id }),
};

export const HostAdministrator = {
  args: { ...adminArgs, services: switcherServices() },
  parameters: { recentIds: null },
  play: async ({ canvasElement, args }) => {
    const events = captureOrganizationEvent(ORGANIZATION_EVENTS.switched);

    await expect(within(canvasElement).getByRole('button', { name: 'Nova' })).toBeVisible();
    await openSwitcher(canvasElement);

    await expect(page().getByRole('radiogroup', { name: 'Where you work as an administrator' })).toBeVisible();
    await expect(page().getByRole('radio', { name: /Global/ })).toBeChecked();
    await expect(page().queryByRole('searchbox')).not.toBeInTheDocument();

    await userEvent.click(page().getByRole('radio', { name: /Fixed context/ }));
    await expect(await page().findByRole('status')).toHaveTextContent('Loading your organizations');
    await expect(await page().findByRole('option', { name: /Alpha Foods/ })).toBeVisible();
    await expect(orderOf(['Alpha Foods', 'Zeta Logistics'])).toEqual(['Alpha Foods', 'Zeta Logistics']);
    await expect(page().queryByText('Unlinked Works')).not.toBeInTheDocument();
    await expect(page().getAllByRole('option')).toHaveLength(2);
    await expect(callsOf(args.services, 'organizations')).toEqual([{ queryselector: 'app-id', search: 'app-host' }]);

    await typeInto(searchOf(), 'zet');
    await waitFor(() => expect(page().getAllByRole('option')).toHaveLength(1));
    await userEvent.click(optionOf(/Zeta Logistics/));

    await expect(args.setAdminContext).toHaveBeenCalledWith({
      organization_id: 'org-zeta',
      identity: 'zeta-id',
      slug: 'zeta',
      display_name: 'Zeta Logistics',
    });
    await expect(events.received[0]).toEqual({
      organization: { id: 'org-zeta', display_name: 'Zeta Logistics' },
      session: null,
    });
    await expect(readRecents()).toBeNull();
    await closedSwitcher();

    await openSwitcher(canvasElement);
    await userEvent.click(page().getByRole('radio', { name: /Global/ }));

    await expect(args.clearAdminContext).toHaveBeenCalled();
    await closedSwitcher();

    events.stop();
  },
};

export const HostAdministratorListDidNotLoad = {
  args: {
    ...adminArgs,
    services: switcherServices({ organizations: (payload, attempt) => (attempt === 1 ? refused(500) : undefined) }),
  },
  parameters: { recentIds: null },
  play: async ({ canvasElement, args }) => {
    await openSwitcher(canvasElement);
    await userEvent.click(page().getByRole('radio', { name: /Fixed context/ }));

    await expect(await page().findByRole('alert')).toHaveTextContent(
      'We could not load the organizations. Close this and try again.',
    );
    await expect(page().queryAllByRole('option')).toHaveLength(0);

    await userEvent.keyboard('{Escape}');
    await closedSwitcher();
    await openSwitcher(canvasElement);

    await expect(await page().findByRole('option', { name: /Alpha Foods/ })).toBeVisible();
    await expect(callsOf(args.services, 'organizations')).toHaveLength(2);
  },
};
