# Changelog

## 1.0.0a13 (unreleased)


- Nothing changed yet.


## 1.0.0a12 (2027-01-02)


- Repair `locales/update.py`. It runs from any directory, picks up new texts on
  the first run, and keeps the translations when i18ndude cannot read a file.


## 1.0.0a11 (2026-12-29)


- Show screenshots in the README.


## 1.0.0a10 (2026-12-27)


- Summary and grid cards let the browser select an image scale for the actual
  card width, including in narrow columns and on phones.


## 1.0.0a9 (2026-12-03)

- The block's background style field is now `theme`, the name the editor gives
  it (`block_style_fields` entry `theme`, stored as `theme`, rendered as
  `data-style-theme`). The sidebar label reads "Theme". Requires
  `plone.blicca.auroraeditor` with upgrade step 1014, which moves stored
  values on every page; the block needs no migration of its own.

- The Background choices, with None first, and their default now come from the
  editor and its `block_style_fields` registry record; the block declares
  only the field. Requires a `plone.blicca.auroraeditor` with that record.

- Tests and e2e fixtures store the page body the way the editor now does:
  in the `main` region with `"@type": "plate"`, not in `__somersault__`,
  and keep the region out of `blocks_layout`. Requires
  `plone.blicca.auroraeditor>=2.0.0a1`, whose upgrade step 1011 moves
  stored pages, and plone.restapi 10.3.0.


## 1.0.0a8 (2026-11-30)

- Develop and test against the `@plone/*` packages the editor ships
  (`@plone/cmsui` 1.0.0-alpha.19).
- A test fails when a component uses an editor utility class that is in none
  of those packages, since the editor's sheet then lacks it.
- Number the picked references again in an editor without a content picker:
  the list used `list-inside`, which the editor's sheet lacks.
- The browser tests start their own Plone site through a plone.app.testing
  layer and no longer need a running instance: `uv run --extra test invoke
  e2e`. They also run the shared check that the block is installed. The
  package now requires Python 3.11, as `plone.blicca.auroraeditor` does.

- The editor half is linted: `pnpm lint` fails on literal JSX text and on a
  literal `aria-label`, `alt`, `placeholder` or `title`. Tests fail when a
  sidebar word does not come from the catalog, and when the German and
  English catalogs do not hold the same words. Pre-commit and CI run lint,
  typecheck and the tests. The block's sidebar words and canvas notes moved
  into the catalog (`locales/` in `bundle-src`) with German translations:
  they showed in English only before.
- Keep compiled CSS and JavaScript out of Git diffs; the generated files
  remain tracked and ship with the package.


## 1.0.0a7 (2026-10-16)


- Ship the block's stylesheet minified. The blocks view links it outside
  Plone's resource registry, so nothing minified it on the way to the page.
  The build strips comments and whitespace; every value ships as written.


## 1.0.0a6 (2026-10-14)


- The descriptions call the Reference List block a Plone block, not an Aurora
  block.
- The block's `@type` is now `plone-collective.referencelist` instead of
  `referencelist`. It takes its namespace from the npm package, as ADR 0025
  in plone.blicca.auroraeditor asks. The renderer is
  `@@aurora-block-plone-collective.referencelist`. Upgrade step 1003 renames
  every stored block and sets the record's `types`.
- Link images and files to their `/view` page instead of the bare file. The
  site setting *Types which use the view action in listing views* names the
  types. Each item summary has a new `use_view_action_in_listings` key.


## 1.0.0a5 (2026-10-12)

- With **Link items** on, the whole card links to its item: a click on the
  picture or the description follows the title link. The link's name stays
  the title.


## 1.0.0a4 (2026-10-12)

- Add a **Link items** switch, on by default: off, the item titles render
  as plain text instead of links. Blocks saved before it keep their links.

- The picker e2e also swaps the sidebar while the picked references are
  still loading. pre-commit leaves build output and scaffold metadata alone.


## 1.0.0a3 (2026-10-10)

- Drop the retired `block_api` from the reference list block record; needs
  `plone.blicca.auroraeditor` 1.0.0a4 (upgrade step 1002 deletes a
  left-over record).


## 1.0.0a2 (2026-10-10)

- Declare block-api 2.0 for the Plate 53 editor (upgrade step 1001). A 2.0
  host skips every 1.x declaration. The bundle needs no rebuild: it imports
  none of the `platejs` names 2.0 removed.


## 1.0.0a1 (2026-10-08)

- The References field is the content browser itself: the picked items are
  always listed in it, several are picked in one visit, and removing or
  dragging an item there updates the block. The move and remove buttons
  and the Add disclosure are gone. A reference stored without a UID is
  served with the one it names, so the browser can list it.
- Initial release: the Reference List block. Any number of content items
  picked with the content browser, rendered like the listing block as a
  stack, as summary cards or as a grid. The referenced items are resolved
  in the catalog on every load; only the references are stored.
- The list template and the item template can be replaced per variation,
  and a content type can get its own card, by registering a named view
  (`aurora-referencelist-<variation>`,
  `aurora-referencelist-item-<variation>[-<portal_type>]`).
