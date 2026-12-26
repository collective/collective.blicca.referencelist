/* E2E: with Link items on, the whole card is the title's link.
 *
 * On the public page, a summary card's picture, description and padding
 * all hit the title's anchor, and a click on the description opens the
 * item. With Link items off, nothing on the card is a link.
 *
 * Run: uv run --frozen --extra test invoke e2e -s card-link
 */
const { BASE, api, check, fail, login, remove, run } = require('@blicca/aurora-e2e/smoke-helpers');
const { PNG_B64 } = require('./support');

const FOLDER_ID = 'referencelist-e2e-card-link';
const PAGE_ID = 'page';
const PAGE_TYPE = 'Document';

/** The page first: its edit lock would keep the folder. */
async function cleanup() {
  await remove(`${FOLDER_ID}/${PAGE_ID}`);
  await remove(FOLDER_ID);
}

function block(id, headline, reference, extra = {}) {
  return {
    type: 'ploneBlock',
    '@type': 'plone-collective.referencelist',
    id,
    headline,
    variation: 'summary',
    references: [reference],
    children: [{ text: '' }],
    ...extra,
  };
}

/** The link each part of the card under `headline` hits, or null. */
function hits(page, headline) {
  return page.evaluate((headline) => {
    const list = [...document.querySelectorAll('.referencelist')].find(
      (node) => node.querySelector('.headline')?.textContent.trim() === headline,
    );
    const card = list.querySelector('article.item');
    // elementFromPoint sees the viewport only: show the probed part first.
    const linkAt = (element, block, point) => {
      element.scrollIntoView({ block, behavior: 'instant' });
      const [x, y] = point(element.getBoundingClientRect());
      const anchor = document.elementFromPoint(x, y)?.closest('a');
      return anchor ? new URL(anchor.href).pathname : null;
    };
    const centre = (rect) => [rect.left + rect.width / 2, rect.top + rect.height / 2];
    return {
      picture: linkAt(card.querySelector('picture'), 'center', centre),
      description: linkAt(card.querySelector('.item-content p'), 'center', centre),
      padding: linkAt(card, 'end', (rect) => [rect.left + rect.width / 2, rect.bottom - 4]),
    };
  }, headline);
}

function expectHits(actual, expected, what) {
  for (const [part, link] of Object.entries(actual)) {
    if (link !== expected) fail(`${what}: the ${part} hits ${link}, expected ${expected}`);
    else console.log(`ok: ${what}: the ${part} hits ${link}`);
  }
}

run(
  'card-link',
  async (page) => {
    await api('POST', '/', { '@type': 'Folder', id: FOLDER_ID, title: 'Card link e2e' });
    const { body: image } = await api('POST', `/${FOLDER_ID}`, {
      '@type': 'Image',
      id: 'image',
      title: 'E2E image',
      description: 'The image the card links to.',
      image: { data: PNG_B64, encoding: 'base64', filename: 'image.png', 'content-type': 'image/png' },
    });
    const reference = { '@id': image['@id'], UID: image.UID, '@type': 'Image', title: image.title };
    await api('POST', `/${FOLDER_ID}`, {
      '@type': PAGE_TYPE,
      id: PAGE_ID,
      title: 'Card link e2e page',
      blocks: {
        main: {
          '@type': 'plate',
          value: [
            { type: 'title', children: [{ text: 'Card link e2e page' }] },
            block('linked', 'Linked', reference),
            block('unlinked', 'Unlinked', reference, { linkItems: false }),
          ],
        },
      },
      blocks_layout: { items: [] },
    });

    await login(page);
    await page.setViewportSize({ width: 430, height: 900 });
    await page.goto(`${BASE}/${FOLDER_ID}/${PAGE_ID}`, { waitUntil: 'load' });
    const slot = await page.locator('.referencelist picture img').first().evaluate(async (img) => {
      await img.decode();
      return { width: img.offsetWidth, src: img.currentSrc };
    });
    check(slot.width > 0 && slot.width <= 400 && /\/preview(?:\.avif)?$/.test(slot.src),
      `a ${slot.width}px card should load the 400px preview, got ${slot.src}`);
    await page.setViewportSize({ width: 1400, height: 900 });
    // Plone links an Image from a listing to its /view page.
    const imagePath = `${new URL(image['@id']).pathname}/view`;

    expectHits(await hits(page, 'Linked'), imagePath, 'Link items on');
    expectHits(await hits(page, 'Unlinked'), null, 'Link items off');

    // A mouse click, not locator.click(): Playwright refuses to click an
    // element another one covers, and the card's link covers it on purpose.
    const description = page
      .locator('.referencelist', { has: page.locator('.headline', { hasText: /^Linked$/ }) })
      .locator('article.item .item-content p');
    await description.scrollIntoViewIfNeeded();
    const box = await description.boundingBox();
    await Promise.all([
      page.waitForURL((url) => url.pathname === imagePath, { timeout: 15000 }),
      page.mouse.click(box.x + box.width / 2, box.y + box.height / 2),
    ]).then(
      () => console.log('ok: a click on the description opens the item'),
      () => fail(`a click on the description left the page at ${page.url()}`),
    );
  },
  { cleanup },
);
