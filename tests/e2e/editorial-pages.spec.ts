import {expect, test} from '@playwright/test';
import {catalogue as drinkCatalogue} from '../../src/content/catalogue';
import {recipeSnapshot} from '../../src/domain/making';
import {createFeedback, emptyTasteState} from '../../src/domain/taste';

test('local date drives the same cover, caption and exact link across reload and language', async ({page}) => {
  await page.clock.setFixedTime(new Date(2026,10,24,12));
  await page.goto('/');
  const cover = page.getByTestId('daily-cover-link');
  await expect(page.getByTestId('daily-edition')).toContainText('Clover Club');
  const href = await cover.getAttribute('href');
  expect(href).toMatch(/^\/cocktails\/clover-club\?version=/);
  await expect(page.locator('[data-motion-part="archive"] a[href*="clover-club"]')).toHaveCount(0);
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.reload();
  await expect(cover).toHaveAttribute('href',href!);
  await page.getByRole('button',{name:'Language',exact:true}).click();
  await page.getByRole('button',{name:/中文/}).click();
  await expect(page.getByTestId('daily-edition')).toContainText('三叶草俱乐部');
  await expect(cover).toHaveAttribute('href',href!);
  await cover.click();
  await expect(page).toHaveURL(/\/cocktails\/clover-club\?version=/);
  await expect(page.getByTestId('recipe-round-action')).toHaveAttribute('href',/\/make\?version=/);
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.clock.setFixedTime(new Date(2026,10,25,12));
  await page.goto('/');
  await expect(page.getByTestId('daily-edition')).toContainText('内格罗尼');
  await expect(cover).toHaveAttribute('href',/\/cocktails\/negroni\?version=/);
});

test('search view and order keep exact result routes and index photos', async ({page}) => {
  await page.goto('/discover');
  const results = page.getByTestId('discovery-catalogue');
  await page.getByRole('textbox',{name:'A cocktail, a spirit, a new favourite…'}).fill('Negroni');
  const recipe = results.getByRole('link',{name:/^Negroni\. View recipe/});
  await expect(recipe).toBeVisible();
  const href = await recipe.getAttribute('href');
  await page.getByRole('button',{name:'By name',exact:true}).click();
  await page.getByRole('button',{name:'Index',exact:true}).click();
  await expect(recipe).toHaveAttribute('href',href!);
  await expect(recipe.locator('[data-motion-photo="negroni"] img').first()).toBeVisible();
  await expect(recipe.getByText('↗',{exact:true})).toHaveCount(0);
  const favorite = recipe.locator('..').getByRole('button',{name:'Save this recipe',exact:true});
  await expect(favorite).toHaveCSS('height','44px');
  await expect(favorite).toHaveCSS('width','44px');
  await recipe.click();
  await expect(page.getByRole('heading',{name:'Negroni',exact:true})).toBeVisible();
  await expect(page.getByTestId('recipe-round-action')).toHaveAttribute('href',/\/make\?version=/);
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('portrait archive, recommendation spread, and result frames use the editorial proportions', async ({page}) => {
  await page.goto('/');
  const archive = page.locator('[data-motion-part="archive"] [data-drink-frame]');
  await expect(archive).toHaveCount(3);
  for (const frame of await archive.all()) {
    await expect(frame).toHaveCSS('aspect-ratio','0.8 / 1');
    await expect(frame.locator('img')).toHaveCSS('object-position','50% 55%');
  }
  await page.goto('/discover');
  const spread = page.getByTestId('discovery-spread');
  const frames = spread.locator('[data-drink-frame]');
  await expect(frames).toHaveCount(7);
  const boxes = await frames.evaluateAll(nodes => nodes.map(node => {
    const {x,y,width,height} = node.getBoundingClientRect();
    return {x,y,width,height};
  }));
  const first = boxes[0]!;
  expect(first.width / first.height).toBeLessThanOrEqual(4 / 3);
  if (page.viewportSize()!.width > 760) {
    expect(new Set(boxes.slice(1,4).map(box => box.y)).size).toBe(1);
    expect(new Set(boxes.slice(4).map(box => box.y)).size).toBe(1);
    expect(boxes[4]!.y).toBeGreaterThan(first.y);
    const cards = await spread.locator(':scope > [data-testid]').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().bottom));
    expect(Math.abs(cards[0]! - cards[4]!)).toBeLessThan(1);
    expect(first.y + first.height).toBeGreaterThan(boxes[4]!.y);
  } else {
    expect(first.width).toBeGreaterThan(boxes[1]!.width * 2);
    expect(boxes[1]!.y).toBeGreaterThan(first.y + first.height);
  }
  await page.getByRole('textbox',{name:'A cocktail, a spirit, a new favourite…'}).fill('Absinthe Frappé');
  const result = page.getByTestId('discovery-catalogue').locator('[data-drink-frame] img').first();
  await expect(result).toBeVisible();
  await expect(result).toHaveCSS('object-position','50% 55%');
  await expect(result).toHaveCSS('object-fit','contain');
  await expect(result.locator('..')).toHaveCSS('aspect-ratio','1.33333 / 1');
});

test('only makeable results use real cabinet ownership and preserve the matched version', async ({page}) => {
  await page.addInitScript(() => {
    localStorage.setItem('glass-notes.pantry.v1', JSON.stringify({
      ingredientIds:['white-rum','lime-juice','superfine-sugar'],brandsByIngredient:{},
    }));
  });
  await page.goto('/discover');
  const search = page.getByRole('textbox',{name:'A cocktail, a spirit, a new favourite…'});
  const available = page.getByRole('checkbox',{name:'Only what I can make',exact:true});
  await available.check();
  await expect(available).toBeChecked();
  await page.getByRole('button',{name:/Occasion & season/}).click();
  await page.getByRole('radio',{name:'Aperitif',exact:true}).click();
  await page.getByRole('button',{name:'Use these choices',exact:true}).click();
  const contextPicks=page.getByRole('link',{name:/\. View this recipe$/});
  await expect(contextPicks).toHaveCount(1);
  await expect(contextPicks).toHaveAttribute('href',/version=daiquiri-iba/);
  const catalogue = page.getByTestId('discovery-catalogue');
  await search.fill('Daiquiri');
  const daiquiri = catalogue.getByRole('link',{name:'Daiquiri. View recipe',exact:true});
  await expect(daiquiri).toHaveAttribute('href',/version=daiquiri-iba/);
  await expect(daiquiri).toContainText('Can make');
  await search.fill('Negroni');
  await expect(catalogue.getByRole('link',{name:'Negroni. View recipe',exact:true})).toHaveCount(0);
  await expect(contextPicks).toHaveCount(0);
  await expect(page.getByText('No reviewed suggestions fit these choices.')).toBeVisible();
  await available.uncheck();
  await expect(available).not.toBeChecked();
  await expect(catalogue.getByRole('link',{name:'Negroni. View recipe',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'Negroni. View this recipe',exact:true})).toHaveAttribute('href',/version=negroni-iba/);
});

test('archive photo flies in both directions and retains all three exact archive links', async ({page}) => {
  await page.goto('/');
  const archive = page.locator('[data-motion-part="archive"]');
  const links = archive.getByRole('link');
  await expect(links).toHaveCount(3);
  const identities = await links.evaluateAll(items=>items.map(item=>item.getAttribute('href')));
  const first = links.first();
  await first.scrollIntoViewIfNeeded();
  await expect(first.locator('img')).toBeVisible();
  await page.waitForFunction(()=>Array.from(document.querySelectorAll<HTMLImageElement>('[data-motion-part="archive"] img')).every(image=>image.complete&&image.naturalWidth));
  await page.evaluate(()=>{
    const flightIds:string[] = [];
    document.body.dataset.archiveFlights = '[]';
    new MutationObserver(entries=>{
      for (const entry of entries) for (const node of entry.addedNodes) {
        if (node instanceof HTMLImageElement && node.dataset.motionPhotoRelay) flightIds.push(node.dataset.motionPhotoRelay);
      }
      document.body.dataset.archiveFlights = JSON.stringify(flightIds);
    }).observe(document.body,{childList:true});
  });
  const id = new URL(identities[0]!, 'http://localhost').pathname.split('/').at(-1)!;
  await first.click();
  await expect(page).toHaveURL(url=>url.pathname===`/cocktails/${id}`);
  await expect(page.locator('[data-motion-photo-target]:visible')).toHaveCSS('opacity','1');
  await expect(page.locator('[data-motion-photo-relay],[data-motion-photo-gate]')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-archive-flights',JSON.stringify([id]));
  const back=page.getByRole('button',{name:'Back',exact:true});
  await back.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('[data-motion-photo-relay],[data-motion-photo-gate]')).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-archive-flights',JSON.stringify([id,id]));
  expect(await links.evaluateAll(items=>items.map(item=>item.getAttribute('href')))).toEqual(identities);
});


test('a fresh catalogue uses the original relevance order and only sorts by name on request', async ({page}) => {
  await page.goto('/discover');
  const cards=page.getByTestId('discovery-catalogue').getByRole('link',{name:/\. View recipe$/});
  const ids=()=>cards.evaluateAll(links=>links.slice(0,6).map(link=>new URL((link as HTMLAnchorElement).href).pathname));
  await expect.poll(async()=>(await ids()).slice(0,3)).toEqual(['/cocktails/adonis','/cocktails/air-mail','/cocktails/alaska']);
  await expect(page.getByRole('button',{name:'By relevance'})).toHaveAttribute('aria-pressed','true');

  const search=page.getByRole('textbox',{name:'A cocktail, a spirit, a new favourite…'});
  await search.fill('gin');
  const relevant=['/cocktails/gin-sour','/cocktails/queens-park-swizzle','/cocktails/rusty-nail',
    '/cocktails/virgin-mary','/cocktails/mojito-mocktail','/cocktails/alaska'];
  await expect.poll(ids).toEqual(relevant);
  await page.getByRole('button',{name:'By name'}).click();
  await expect.poll(async()=>(await ids()).slice(0,3)).toEqual(['/cocktails/momochidori','/cocktails/alaska','/cocktails/angel-face']);
  await page.getByRole('button',{name:'By relevance'}).click();
  await expect.poll(ids).toEqual(relevant);
});

test('filter sheet checkboxes toggle with Space and Enter', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/discover');
  await page.getByRole('button',{name:'Filters',exact:true}).click();
  await expect(page.getByRole('button',{name:'Close',exact:true}).last()).toBeFocused();
  const gin=page.getByRole('checkbox',{name:'Gin',exact:true});
  await gin.focus();
  await page.keyboard.press('Space');
  await expect(gin).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(gin).not.toBeChecked();
});

test('the availability checkbox keeps focus when toggled with Space and Enter', async ({page}) => {
  await page.goto('/discover');
  const available=page.getByRole('checkbox',{name:'Only what I can make',exact:true});
  await expect(available).toBeEnabled();
  await available.focus();
  for (const [checkKey, uncheckKey] of [['Space','Enter'],['Enter','Space']] as const) {
    await page.keyboard.press(checkKey);
    await expect(available).toBeChecked();
    await expect(available).toBeFocused();
    await page.keyboard.press(uncheckKey);
    await expect(available).not.toBeChecked();
    await expect(available).toBeFocused();
  }
});

test('desktop inline filtering keeps the focused control in view', async ({page}) => {
  await page.setViewportSize({width:1440,height:820});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/discover');
  await page.getByRole('textbox', {name:'A cocktail, a spirit, a new favourite…'}).fill('gin');
  const coffee = page.getByRole('checkbox', {name:'Coffee',exact:true});
  await coffee.scrollIntoViewIfNeeded();
  await coffee.focus();
  await expect(coffee).toBeInViewport();

  await coffee.press('Space');
  await expect(coffee).toBeChecked();
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await expect(coffee).toBeFocused();
  await expect(coffee).toBeInViewport();
});

test('removing the last filter restores focus when the active control disappears', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/discover');
  const filters=page.getByRole('button',{name:'Filters',exact:true});
  await filters.click();
  await expect(page.getByRole('button',{name:'Close',exact:true}).last()).toBeFocused();
  const gin=page.getByRole('checkbox',{name:'Gin',exact:true});
  await gin.press('Enter');
  await expect(gin).toBeChecked();
  await page.getByRole('button',{name:'Find my glass →',exact:true}).click();
  await expect(page.getByTestId('filter-actions')).toHaveCount(0);
  await expect(filters).toBeFocused();

  // Phones remove the active filter chip because the filter rail is desktop-only.
  const phone=page.viewportSize()!.width<=760;
  const activeFilter=phone?page.getByRole('button',{name:'Remove · Gin',exact:true}):gin;
  if(!phone)await expect(gin).toBeChecked();
  await activeFilter.focus();
  await expect(activeFilter).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(activeFilter).toHaveCount(0);
  await expect(filters).toBeFocused();
});

test('open home and discovery pages update the cover and its shelf exclusion at local midnight', async ({page, context}) => {
  const saved=createFeedback(recipeSnapshot(drinkCatalogue,'clover-club-iba')!,'cover-clock','2026-11-23T12:00:00Z',{
    experience:'drank',sentiment:'like',tooSweet:false,tooStrong:false,likedFlavours:[],notes:'',
  });
  await context.addInitScript(state=>localStorage.setItem('glass-notes.taste.v1',JSON.stringify(state)),{...emptyTasteState(),entries:[saved]});
  await page.clock.install({time:new Date(2026,10,23,23,59)});
  await page.goto('/');
  const cover=page.getByTestId('daily-cover-link');
  await expect(cover).toHaveAttribute('href',/\/cocktails\/gin-sour\?/);

  const discovery=await context.newPage();
  await discovery.goto('/discover');
  const shelf=discovery.getByTestId('discovery-recommendations');
  const clover=shelf.getByRole('link',{name:'Clover Club. View recipe',exact:true});
  await expect(clover).toHaveAttribute('href',/version=clover-club-iba/);
  for (const [name, tab] of [['home',page],['discovery',discovery]] as const) {
    await tab.locator('html').evaluate((node,marker)=>node.setAttribute('data-midnight-fixture',marker),name);
  }
  await page.clock.fastForward(120_000);
  await expect(cover).toHaveAttribute('href',/\/cocktails\/clover-club\?version=clover-club-iba(?:&|$)/);
  await expect(page.locator('html')).toHaveAttribute('data-midnight-fixture','home');
  await expect(discovery.locator('html')).toHaveAttribute('data-midnight-fixture','discovery');
  await expect(clover).toHaveCount(0);
  await expect(shelf.getByRole('link',{name:/\. View recipe$/}).first()).toBeVisible();
  await discovery.close();
  await cover.click();
  await expect(page.getByTestId('recipe-round-action')).toHaveAttribute('href','/make?version=clover-club-iba');
});

test('Chinese discovery uses a localized catalogue heading', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('glass-notes.preferences',JSON.stringify({locale:'zh',motionPaused:true})));
  await page.goto('/discover');
  await expect(page.getByRole('heading',{name:'全部酒单',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Index',exact:true})).toHaveCount(0);
});

test('Chinese guided results use a complete localized count sentence', async ({page}) => {
  await page.clock.install();
  await page.addInitScript(()=>localStorage.setItem('glass-notes.preferences',JSON.stringify({locale:'zh',motionPaused:true})));
  await page.goto('/customize');
  await page.getByRole('button',{name:/01.*喝一杯/}).click();
  const actions=page.getByTestId('guided-step-actions');
  for (let step=1;step<4;step++) {
    await page.clock.runFor(150);
    await actions.getByRole('button',{name:'继续 →',exact:true}).click();
    await expect(page.locator('[data-motion-progress]')).toHaveText(new RegExp(`^0${step+1} / 04`));
  }
  await page.clock.runFor(150);
  await actions.getByRole('button',{name:'找一杯适合我的 →',exact:true}).click();
  await expect(page.getByRole('heading',{name:'为你找到的酒',exact:true})).toBeVisible();
  await expect(page.getByText('按你的口味，先推荐 6 杯。',{exact:true})).toBeVisible();
});
