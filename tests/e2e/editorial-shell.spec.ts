import {expect, test} from '@playwright/test';

test('editorial navigation keeps the existing destinations and opens catalogue search', async ({page}) => {
  await page.goto('/my');
  const header = page.getByRole('banner');
  const navigation = page.getByRole('navigation', {name: 'Primary navigation'});
  const links = navigation.getByRole('link');
  await expect(links).toHaveText(['Home', 'Cabinet', 'Professional', 'My notes']);
  expect(await links.evaluateAll(nodes => nodes.map(node => node.getAttribute('href'))))
    .toEqual(['/', '/pantry', '/professional', '/my']);
  await expect(links.last()).toHaveAttribute('aria-current', 'page');
  await expect(header.getByRole('link', {name: 'Glass Notes · Home'})).toBeVisible();
  await expect(header.getByRole('button', {name: 'Units'})).toBeVisible();
  const minimumTargetHeight = 44;
  for (const region of [header, navigation]) {
    const targets = region.getByRole('link').or(region.getByRole('button'));
    for (const target of await targets.all()) {
      expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(minimumTargetHeight);
    }
  }
  const search = header.getByRole('link', {name: 'Search recipes'});
  await search.click();
  await expect(page).toHaveURL(/\/discover(?:\?|$)/);
  const input = page.getByRole('textbox', {name: 'A cocktail, a spirit, a new favourite…'});
  await expect(input).toBeFocused();
  await input.fill('Negroni');
  await expect(page.getByRole('link', {name: /^Negroni\./}).first()).toBeVisible();
  await search.click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Negroni');
});

test('editorial fonts load from the static export with external requests blocked', async ({page, context, baseURL}) => {
  const external: string[] = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === baseURL) return route.continue();
    external.push(url.href);
    return route.abort();
  });
  await page.goto('/my');
  await expect(page.getByRole('banner')).toBeVisible();
  const faces = await page.evaluate(async () => {
    const samples = [
      ['400 32px "Bodoni Moda"', 'Glass Notes'],
      ['italic 400 32px "Bodoni Moda"', 'Glass Notes'],
      ['300 24px "Glass Notes Han Serif"', '品味'],
      ['400 24px "Glass Notes Han Serif"', '酒柜'],
      ['900 48px "Glass Notes Han Serif"', '内格罗尼'],
    ];
    return Promise.all(samples.map(async ([font, sample]) =>
      (await document.fonts.load(font!, sample)).map(face => face.status)));
  });
  expect(faces).toEqual([['loaded'], ['loaded'], ['loaded'], ['loaded'], ['loaded']]);
  expect(external).toEqual([]);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(243, 237, 227)');
});
