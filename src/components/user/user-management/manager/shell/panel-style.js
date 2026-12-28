/**
 * The look a host gives the panel of an account through `ui.card`. What it does not say keeps the look of the family,
 * in light and in dark. The colours are written as the variables of the family on the panel, so its fields, its buttons
 * and its rows follow them.
 */
const DEFAULT_RADIUS = 14;

const VARIABLES = Object.freeze({
  backgroundColor: '--veripass-ui-bg-surface',
  borderColor: '--veripass-ui-border',
  color: '--veripass-ui-text-primary',
  secondaryColor: '--veripass-ui-text-secondary',
  selectedBackgroundColor: '--veripass-ui-bg-selected',
  menuBackgroundColor: '--veripass-panel-menu',
});

const lengthOf = (value) => (typeof value === 'number' ? `${value}px` : value);

/**
 * @param {Object} [card]
 * @param {number|string} [card.elevation=0] From 0 to 24, as the elevation of a MUI paper, or a CSS shadow.
 * @param {number|string} [card.borderRadius=14] Pixels, or a CSS length.
 * @param {string} [card.backgroundColor]
 * @param {string} [card.borderColor] Its border and the lines between its parts. `transparent` draws none.
 * @param {string} [card.color] The text.
 * @param {string} [card.secondaryColor] The quiet text.
 * @param {string} [card.menuBackgroundColor] The ground of the menu.
 * @param {string} [card.selectedBackgroundColor] The ground of the section that is open.
 * @returns {Object} The `sx` of the panel.
 */
export function panelStyleOf(card) {
  const { elevation = 0, borderRadius = DEFAULT_RADIUS, ...colors } = card || {};
  const variables = Object.entries(VARIABLES)
    .filter(([name]) => colors[name])
    .map(([name, variable]) => [variable, colors[name]]);

  return { boxShadow: elevation || 'none', borderRadius: lengthOf(borderRadius), ...Object.fromEntries(variables) };
}
