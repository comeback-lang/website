# Comebackify

Comby is the community mascot. The default drawing reproduces the original Upstream
mark. A personalized fish is a community avatar. Keep the official lockup and
favicon independent of the editor.

The main menu, footer and copied links all use `/comebackify/`.

## The drawing

Start with the two paths in `geometry.js`. Their coordinates are the shared
reference for the wardrobe. Preserve the gap at the tail joint and the opening
between the snout and the swept fin. The unadorned eye is a hole in the official
artwork. The editor draws expressions around (88, 27).

- `studies.js` contains the twelve illustrated characters split into pieces.
  `wardrobe.js` supplies additional pieces. Use the existing SVG primitives so
  the browser can draw every shape in both the preview and the PNG export.
- A marking clips to the body. A tail treatment clips to the tail. Headwear sets
  the framing so the tallest hat still fits a circular avatar.
- Eyewear owns the frames. The eye supplies the expression. Reserve the lower
  edge of the glasses for the muzzle. Shorten the arms for low hats and headphones.
- Keep props inside the open arc near (69, 69), with clearance around the gill,
  belly and tail. Test the larger facial accessories, particularly the beard.
- `render.js` adjusts size, position and accessory pigments for the combination.
  A selection should never cancel another category. For a new interaction, fit
  the parts together and add the corresponding check to `tests/comby.spec.mjs`.

## Editing and sharing

Register each piece in `catalog.js`. A starter is a set of ordinary choices.
Locks apply to Shuffle only. Reset and choosing a starter are both undoable.
The editor keeps the drawing, locks and preview shape in local storage when
available. The history lasts for the current session in the page.

Shared links encode just the nine choices. Keep the v1 field order and
identifiers stable. Validate new inputs before rendering. Color values in links
are an x followed by six lowercase hexadecimal digits. Opening a shared link
takes precedence over the local drawing. Editing it clears the stale fragment.

SVG downloads use the same drawing as the preview. The PNG painter consumes
paths, circles, rounded rectangles, transformations and clips directly.
Extend the painter and its tests before using another SVG feature. The circle
control simulates a profile crop. Downloads are square so a platform can make
its own crop.

## Review

Run `just check` from the website root. Inspect the dark and light screenshots
and try new pieces at 32, 64 and 128 pixels. The tests check catalog pairs,
selected multi-part interactions, circular clearance and file exports. They
cannot judge every possible outfit or custom palette. Review shuffled outfits
visually as well.
