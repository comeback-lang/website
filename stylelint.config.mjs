// The token lint of the comeback style. Every stylesheet takes its colors, lengths, fonts,
// weights, sizes and leading from style/tokens.css; this configuration refuses any other
// value outside that file. Components keep their styles in .css files, never in a style
// element or attribute of a page, so that this lint sees every rule.

const token = (prefix) => new RegExp(`^var\\(--cb-${prefix}[a-z0-9-]*\\)$`);

export default {
  // The built sites hold the stylesheets of the font packages, which are not ours to lint.
  ignoreFiles: ['**/node_modules/**', '**/dist/**', '**/.astro/**'],
  rules: {
    // Colors come from the tokens.
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': [
      'rgb',
      'rgba',
      'hsl',
      'hsla',
      'hwb',
      'lab',
      'lch',
      'oklab',
      'oklch',
      'color',
      'color-mix',
      'light-dark',
    ],

    // Lengths come from the tokens: no unit for a length is allowed, only proportions.
    'unit-allowed-list': ['%', 'fr', 'deg'],

    // Type comes from the tokens.
    'declaration-property-value-allowed-list': {
      'font': ['inherit'],
      'font-family': [token('font-'), 'inherit'],
      'font-size': [token('size-'), 'inherit'],
      'font-weight': [token('weight-'), 'inherit'],
      'line-height': [token('leading-'), 'inherit'],
      'letter-spacing': [token('tracking-'), 'inherit', 'normal'],
    },

    // Only tokens.css defines a token, and nothing overrides the cascade.
    'property-disallowed-list': [
      ['/^--cb-/'],
      { message: (name) => `Only style/tokens.css defines a token; "${name}" is defined here` },
    ],
    'declaration-no-important': true,

    // Nothing is loaded through a URL with a scheme: no other origin, no data: URL.
    'function-url-scheme-allowed-list': [],
  },
  overrides: [
    {
      files: ['style/tokens.css'],
      rules: {
        'color-no-hex': null,
        'function-disallowed-list': null,
        'unit-allowed-list': null,
        'declaration-property-value-allowed-list': null,
        'property-disallowed-list': null,
      },
    },
  ],
};
