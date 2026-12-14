// The Astro configuration of cblang.dev.
//
// The site is served under a Content Security Policy that allows nothing inline and nothing
// from another origin, so the build never inlines a stylesheet, a script or an asset: an
// inline limit of 0 keeps small scripts and fonts out of the HTML and out of data: URLs.
// Images pass through unchanged, so no image library is loaded.

import { defineConfig, passthroughImageService } from 'astro/config';

export default defineConfig({
  site: 'https://cblang.dev',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  image: {
    service: passthroughImageService(),
  },
  devToolbar: {
    enabled: false,
  },
  vite: {
    build: {
      assetsInlineLimit: 0,
    },
  },
});
