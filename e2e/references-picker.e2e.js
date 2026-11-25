/* E2E: the References field is the site's content browser.
 *
 * The block's references are always on show in the content browser's own
 * selected-items list, several are picked in one visit to the browser, and
 * every change made in that list — add, remove, reorder — reaches the
 * block and its preview on the canvas.
 *
 *  1. An empty block: the list is empty, the canvas says so.
 *  2. Open the browser ONCE, click the first image, Shift-click the sixth,
 *     add the selection: six references in the folder's order, six cards.
 *  3. Remove one in the list: five references, five cards.
 *  4. Add one more: it is appended.
 *  5. Drag the last item to the top: the block and the canvas follow.
 *  6. Save, reload: the list shows the stored six, in their order.
 *  7. Replace the sidebar while its seeded references are still loading.
 *
 * Run: uv run --frozen --extra test invoke e2e -s references-picker
 */
const { api, fail, login, openEditor, remove, run } = require('@blicca/aurora-e2e/smoke-helpers');
const { PNG_B64 } = require('./support');

const FOLDER_ID = 'referencelist-e2e-picker';
const PAGE_ID = 'page';
const PAGE_TYPE = 'Document';
const BLOCK_ID = 'references';
const IMAGES = [1, 2, 3, 4, 5, 6].map((n) => ({ id: `image-${n}`, title: `E2E image ${n}` }));

/** The page first: its edit lock would keep the folder. */
async function cleanup() {
  await remove(`${FOLDER_ID}/${PAGE_ID}`);
  await remove(FOLDER_ID);
}

function expectList(actual, expected, what) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    fail(`${what}: [${actual.join(', ')}], expected [${expected.join(', ')}]`);
  } else {
    console.log(`ok: ${what}`);
  }
}

const title = (n) => IMAGES[n - 1].title;

const WIDGET = '#sidebar .referencelist-references-widget';

/** The titles in the field's selected-items list, in order. */
const listed = (page) =>
  page.locator(`${WIDGET} .selected-item .item-title`).allTextContents();

/** The item titles the block shows on the canvas, in order. */
const canvasTitles = (page) =>
  page
    .locator(`[data-slate-editor] [data-block-id="${BLOCK_ID}"] .referencelist-items article :is(h2, h3, h4)`)
    .allTextContents();

/** Wait until the list and the canvas both show `titles`, then compare. */
async function expectShown(page, titles, what) {
  const want = JSON.stringify(titles);
  await page
    .waitForFunction(
      ({ widget, block, want }) => {
        const text = (nodes) => JSON.stringify([...nodes].map((node) => node.textContent.trim()));
        return (
          text(document.querySelectorAll(`${widget} .selected-item .item-title`)) === want &&
          text(
            document.querySelectorAll(
              `[data-slate-editor] [data-block-id="${block}"] .referencelist-items article :is(h2, h3, h4)`,
            ),
          ) === want
        );
      },
      { widget: WIDGET, block: BLOCK_ID, want },
      { timeout: 15000 },
    )
    .catch(() => {});
  expectList(await listed(page), titles, `${what}: the field lists`);
  expectList((await canvasTitles(page)).map((t) => t.trim()), titles, `${what}: the canvas shows`);
}

/** Click the block on the canvas so the sidebar shows its form. */
async function selectBlock(page) {
  await page.locator(`[data-slate-editor] [data-block-id="${BLOCK_ID}"]`).click();
  await page.locator(`${WIDGET} .content-browser-selected-items-wrapper`).waitFor({ timeout: 15000 });
  // The browser loads the seeded selection before it lists it.
  await page.waitForTimeout(1000);
}

run(
  'references-picker',
  async (page) => {
    // -- fixture: six images and the page, in one folder ----------------------
    await api('POST', '/', { '@type': 'Folder', id: FOLDER_ID, title: 'Reference list e2e' });
    const uids = {};
    for (const image of IMAGES) {
      const { body: created } = await api('POST', `/${FOLDER_ID}`, {
        '@type': 'Image',
        ...image,
        image: { data: PNG_B64, encoding: 'base64', filename: `${image.id}.png`, 'content-type': 'image/png' },
      });
      uids[image.title] = created.UID;
    }
    await api('POST', `/${FOLDER_ID}`, {
      '@type': PAGE_TYPE,
      id: PAGE_ID,
      title: 'Reference list e2e page',
      blocks: {
        __somersault__: {
          '@type': '__somersault__',
          value: [
            { type: 'title', children: [{ text: 'Reference list e2e page' }] },
            {
              type: 'ploneBlock',
              '@type': 'plone-collective.referencelist',
              id: BLOCK_ID,
              variation: 'grid',
              children: [{ text: '' }],
            },
          ],
        },
      },
      blocks_layout: { items: ['__somersault__'] },
    });

    await login(page);
    await openEditor(page, `${FOLDER_ID}/${PAGE_ID}`);

  // -- 1. an empty block --------------------------------------------------
  await selectBlock(page);
  expectList(await listed(page), [], 'an empty block: the field lists');

  // -- 2. six images in one visit ------------------------------------------
  await page.locator(`${WIDGET} .content-browser-selected-items-wrapper > a.btn`).click();
  const item = (n) =>
    page.locator(`.content-browser .contentItem[data-uuid="${uids[title(n)]}"]`);
  await item(1).waitFor({ timeout: 15000 });
  await item(1).click();
  await item(6).click({ modifiers: ['Shift'] });
  const addSelected = page.locator('.content-browser .preview .levelToolbar button.btn-primary');
  await addSelected.waitFor({ timeout: 10000 });
  const marked = await page.locator('.content-browser .contentItem.selectedItem').count();
  if (marked !== 6) fail(`Shift-click marked ${marked} items, expected 6`);
  await addSelected.click();
  await page.locator('.content-browser').waitFor({ state: 'detached', timeout: 10000 });
  await expectShown(page, [1, 2, 3, 4, 5, 6].map(title), 'six picked at once');

  // -- 3. remove one ---------------------------------------------------------
  await page
    .locator(`${WIDGET} .selected-item[data-uuid="${uids[title(3)]}"] button[aria-label="remove"]`)
    .click();
  await expectShown(page, [1, 2, 4, 5, 6].map(title), 'one removed');

  // -- 4. add one more: appended -----------------------------------------------
  await page.locator(`${WIDGET} .content-browser-selected-items-wrapper > a.btn`).click();
  await item(3).waitFor({ timeout: 15000 });
  await item(3).click();
  await page.locator('.content-browser .preview .levelToolbar button.btn-primary').click();
  await page.locator('.content-browser').waitFor({ state: 'detached', timeout: 10000 });
  await expectShown(page, [1, 2, 4, 5, 6, 3].map(title), 'one more added');

  // -- 5. reorder: the last to the top ------------------------------------------
  // Last on purpose: stock plone.staticresources' picker reports its old
  // order on the next add; the mockup fork fixes it.
  const row = (n) => page.locator(`${WIDGET} .selected-item[data-uuid="${uids[title(n)]}"]`);
  await row(3).dragTo(row(1), { targetPosition: { x: 20, y: 5 } });
  await expectShown(page, [3, 1, 2, 4, 5, 6].map(title), 'the last dragged to the top');

  // -- 6. save, reload --------------------------------------------------------
  await page.click('.aurora-save');
  await page.waitForTimeout(3000);
  const { body: saved } = await api('GET', `/${FOLDER_ID}/${PAGE_ID}`);
  const node = (saved.blocks.__somersault__.value || []).find((n) => n.id === BLOCK_ID);
  expectList(
    (node?.references || []).map((reference) => reference.UID),
    [3, 1, 2, 4, 5, 6].map((n) => uids[title(n)]),
    'saved: the references',
  );

  await openEditor(page, `${FOLDER_ID}/${PAGE_ID}`);
  await selectBlock(page);
  await expectShown(page, [3, 1, 2, 4, 5, 6].map(title), 'reloaded');

  // -- 7. unmount during the seeded selection's vocabulary request ---------
  const heading = page.locator('[data-slate-editor] [data-block-id]').first();
  await heading.click();
  await page.locator(WIDGET).waitFor({ state: 'detached' });
  const uidQuery = (request) => {
    try {
      const parameters = request.method() === 'POST'
        ? new URLSearchParams(request.postData() || '') : new URL(request.url()).searchParams;
      return JSON.parse(parameters.get('query') || '{}').criteria?.some((criterion) => criterion.i === 'UID');
    } catch {
      return false;
    }
  };
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const holdLookup = async (route) => {
    if (!uidQuery(route.request())) return route.continue();
    const response = await route.fetch();
    await gate;
    await route.fulfill({ response });
  };
  await page.route('**/*', holdLookup);
  const pending = page.waitForRequest(uidQuery);
  await page.locator(`[data-slate-editor] [data-block-id="${BLOCK_ID}"]`).click();
  await pending;
  await page.locator(`${WIDGET} .content-browser-wrapper`).waitFor();
  await heading.click();
  await page.locator(WIDGET).waitFor({ state: 'detached' });
  const completed = page.waitForResponse((response) => uidQuery(response.request()));
  release();
  await completed;
  await page.waitForTimeout(300);
  await page.unroute('**/*', holdLookup);
  console.log('ok: the sidebar was replaced during a pending reference lookup');
  },
  { cleanup, context: { viewport: { width: 1600, height: 1100 } } },
);
