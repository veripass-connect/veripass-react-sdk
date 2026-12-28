// A host loads the whole stylesheet of the SDK; a story alone would load only what its component imports.
import '../src/styles/styles.css';

/** @type { import('@storybook/react').Preview } */
const DARK_PAGE = '#0f141c';

// The host of the SDK says its mode on <html data-bs-theme>: the toolbar does the same, so every story is seen in both.
const withThemeMode = (Story, { globals }) => {
  const isDark = globals.mode === 'dark';

  document.documentElement.dataset.bsTheme = isDark ? 'dark' : 'light';
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  document.body.style.backgroundColor = isDark ? `var(--ll-bg-page, ${DARK_PAGE})` : '';

  return Story();
};

const preview = {
  globalTypes: {
    mode: {
      description: 'Mode of the host',
      toolbar: { title: 'Mode', items: ['light', 'dark'], dynamicTitle: true },
    },
  },
  initialGlobals: { mode: 'light' },
  decorators: [withThemeMode],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
