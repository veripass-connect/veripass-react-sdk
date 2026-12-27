/**
 * Stand-ins for what the service answers on the consent page (`describeConsent`). No story goes to
 * the network: the model and the addresses come by props, as the page of the service will give them.
 */
export const ACME = { id: 'org-acme', name: 'Acme S.A.S.' };
export const ANDINA = { id: 'org-andina', name: 'Andina Logística' };
export const NOVA = { id: 'org-nova', name: 'Nova Labs' };

export const ACTIONS = { consent: '/oauth/interaction/story/consent', leave: '/oauth/interaction/story/leave' };

const WORKFLOWS_READ = { name: 'workflows.read', title: 'Read the workflows of the organization' };
const WORKFLOWS_RUN = { name: 'workflows.run', title: 'Run workflows in your name' };
const MEMBERS_READ = { name: 'members.read', title: 'See members' };

/** The model as the service answers it today: an organization is an id and a name. */
export const CONSENT = {
  application: 'Claude',
  host: 'claude.ai',
  is_self_registered: false,
  account: 'laura.gomez@acme.co',
  organizations: [ACME, ANDINA],
  scopes: ['openid', 'profile', 'email'],
  resources: [{ name: 'Sommatic', permissions: [WORKFLOWS_READ, WORKFLOWS_RUN] }],
};

/** The same request when each organization also says what the person holds in it. */
export const CONSENT_WITH_HELD = {
  ...CONSENT,
  organizations: [
    { ...ACME, permissions: ['workflows.read', 'workflows.run', 'members.read'] },
    { ...ANDINA, permissions: ['organization.read'] },
    { ...NOVA, permissions: ['workflows.read'] },
  ],
};

/** An application that registered itself: Veripass has not checked who is behind it. */
export const UNVERIFIED_CONSENT = {
  application: 'Reports assistant',
  host: 'reports.example.com',
  is_self_registered: true,
  account: 'laura.gomez@acme.co',
  organizations: [ACME],
  scopes: ['openid', 'profile', 'email'],
  resources: [{ name: 'Veripass', permissions: [MEMBERS_READ] }],
};

/** An application nobody registered: its identifier is the address of the document its site publishes. */
export const PUBLISHED_CONSENT = { ...CONSENT, is_self_registered: true, published_by: 'claude.ai', returns_to_device: false };

/** The same kind of application, running on the computer of the person. */
export const PUBLISHED_ON_DEVICE_CONSENT = {
  ...PUBLISHED_CONSENT,
  application: 'Claude Code',
  host: 'localhost',
  returns_to_device: true,
};

/** Names an application could register to draw something else than text. */
export const MARKUP_CONSENT = {
  ...CONSENT,
  application: '<img src=x onerror="document.title=1"> Claude',
  host: '<b>claude.ai</b>',
  organizations: [{ id: 'org-markup', name: '<i>Acme</i>' }],
  resources: [{ name: 'Sommatic', permissions: [{ name: 'workflows.read', title: '<script>document.title=2</script>Read' }] }],
};

/** A request that asks only who the person is: no organization to choose. */
export const PERSONAL_CONSENT = {
  application: 'Notes',
  host: 'notes.example.com',
  is_self_registered: false,
  account: 'laura.gomez@acme.co',
  is_personal: true,
  organizations: [],
  scopes: ['openid', 'profile', 'email'],
  resources: [],
};

/** A model that is not the one of the service: no organizations, nothing asked. */
export const UNREADABLE_CONSENT = { application: 'Claude', host: 'claude.ai' };
