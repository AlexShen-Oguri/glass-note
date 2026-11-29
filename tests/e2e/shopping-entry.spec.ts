import {test,expect,type Page} from '@playwright/test';
import {LOCALES} from '../../src/domain/contracts';
import {favoriteListText} from '../../src/i18n/favorite-lists';
import {favoriteCopy} from '../../src/i18n/favorites';
import {recipeActionsText} from '../../src/i18n/recipe-actions';
import {tm} from '../../src/i18n/taste';

test.beforeEach(async({context})=>{
  await context.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:4176'?route.continue():route.abort());
  await context.addInitScript(()=>{
    if(sessionStorage.getItem('shopping-entry-fixture'))return;
    sessionStorage.setItem('shopping-entry-fixture','yes');
    localStorage.setItem('glass-notes.preferences',JSON.stringify({locale:'en',motionPaused:true}));
  });
});

async function openHighball(page:Page){
  await page.goto('/cocktails/whiskey-highball?version=whiskey-highball-batch-f');
  return page.getByTestId('shopping-action-whiskey-highball-batch-f');
}

test('recipe details expose shopping without opening more actions and persist the exact version without duplicates',async({page})=>{
  const action=await openHighball(page);
  await expect(page.getByRole('button',{name:'More actions',exact:true})).toBeVisible();
  const add=action.getByRole('button',{name:'Add this version to shopping',exact:true});
  await expect(add).toBeVisible();await expect(add).toBeEnabled();
  const actions=page.getByTestId('recipe-primary-actions');
  await expect(actions.getByRole('button',{name:'Add this version to shopping',exact:true})).toHaveCount(1);
  const [sectionBounds, buttonBounds, labelBounds, mixingBounds, orderBounds]=await Promise.all([
    actions.boundingBox(),
    add.boundingBox(),
    add.getByText('Add this version to shopping',{exact:true}).boundingBox(),
    actions.getByRole('link',{name:/^Start making/}).boundingBox(),
    actions.getByRole('link',{name:/^Order card/}).boundingBox(),
  ]);
  if(!sectionBounds||!buttonBounds||!labelBounds||!mixingBounds||!orderBounds)throw Error('Recipe action group is missing a visible control');
  expect(Math.abs(buttonBounds.x-sectionBounds.x)).toBeLessThan(1);
  expect(Math.abs(buttonBounds.width-sectionBounds.width)).toBeLessThan(1);
  expect(Math.abs(buttonBounds.x-mixingBounds.x)).toBeLessThan(1);
  expect(Math.abs(buttonBounds.x+buttonBounds.width-orderBounds.x-orderBounds.width)).toBeLessThan(1);
  expect(Math.abs(mixingBounds.y-orderBounds.y)).toBeLessThan(1);
  expect(buttonBounds.y).toBeGreaterThan(mixingBounds.y+mixingBounds.height);
  for(const bounds of [buttonBounds,mixingBounds,orderBounds])expect(bounds.height).toBe(44);
  const textActions=page.getByTestId('recipe-text-actions').getByRole('button');
  await expect(textActions).toHaveCount(3);
  await expect(textActions.first()).toHaveAccessibleName('Save this recipe');
  for(const textAction of await textActions.all()){
    await expect(textAction).toHaveCSS('height','44px');
    await expect(textAction).toHaveCSS('border-top-width','0px');
    const bounds=await textAction.boundingBox();
    expect(bounds!.width).toBeGreaterThanOrEqual(44);
    expect(Math.abs(bounds!.width-(await textActions.first().boundingBox())!.width)).toBeLessThan(1);
    expect(bounds!.y).toBeGreaterThan(buttonBounds.y+buttonBounds.height);
  }
  expect(Math.abs(labelBounds.x+labelBounds.width/2-buttonBounds.x-buttonBounds.width/2)).toBeLessThan(1);
  await expect(add).toHaveCSS('border-top-width','1px');
  await expect(add).toHaveCSS('border-top-left-radius','999px');
  expect(await add.evaluate(button=>button.closest('a,[role="link"]')===null)).toBe(true);
  await add.focus();await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/pantry\?tab=shopping$/);
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('glass-notes.shopping.v1')!));
  await expect.poll(async()=>(await saved()).targets.map((target:{recipe:{version:{id:string}}})=>target.recipe.version.id)).toEqual(['whiskey-highball-batch-f']);
  await openHighball(page);
  await expect(action.getByRole('button',{name:'Version already selected',exact:true})).toBeDisabled();
  await page.reload();
  await expect(action.getByRole('button',{name:'Version already selected',exact:true})).toBeDisabled();
  expect((await saved()).targets).toHaveLength(1);
});

for(const locale of LOCALES){
  test(`recipe text actions fit on one line in ${locale} at 390 and 320 px`,async({page})=>{
    await page.addInitScript(locale=>{
      localStorage.setItem('glass-notes.preferences',JSON.stringify({locale,motionPaused:true}));
      sessionStorage.setItem('shopping-entry-fixture','yes');
    },locale);
    const row=page.getByTestId('recipe-text-actions');
    const buttons=row.getByRole('button');
    const save=row.getByRole('button',{name:favoriteCopy(locale).save,exact:true});
    const remove=row.getByRole('button',{name:favoriteCopy(locale).remove,exact:true});
    const more=row.getByRole('button',{name:recipeActionsText(locale,'moreActions'),exact:true});
    const less=row.getByRole('button',{name:recipeActionsText(locale,'hideMoreActions'),exact:true});
    const retry=row.getByRole('button',{name:favoriteListText(locale,'retry'),exact:true});
    const check=async(width:number,state:string)=>{
      await expect(buttons).toHaveCount(3);
      const measured=await buttons.evaluateAll(nodes=>nodes.map(node=>{
        const label=node.firstElementChild!;
        const {x,y,height,width}=node.getBoundingClientRect();
        const bounds=label.getBoundingClientRect();
        const lineHeight=Number.parseFloat(getComputedStyle(label).lineHeight);
        return {text:label.textContent,x,y,height,width,lines:bounds.height/lineHeight,
          overhang:Math.max(x-bounds.left,bounds.right-(x+width),label.scrollWidth-label.clientWidth),
          centerX:bounds.left+bounds.width/2-(x+width/2),centerY:bounds.top+bounds.height/2-(y+height/2),
          border:getComputedStyle(node).borderTopWidth};
      }));
      const shopping=(await page.getByTestId('shopping-action-negroni-iba').getByRole('button').first().boundingBox())!;
      for (const item of measured){
        const detail=`${locale} ${width}px ${state} · ${item.text}`;
        expect.soft(item.lines,detail).toBe(1);
        expect.soft(item.overhang,detail).toBeLessThanOrEqual(0.5);
        expect.soft(Math.abs(item.centerX),detail).toBeLessThan(1);
        expect.soft(Math.abs(item.centerY),detail).toBeLessThan(1);
        expect.soft(item.height,detail).toBe(44);
        expect.soft(Math.abs(item.width-measured[0]!.width),detail).toBeLessThan(1);
        expect.soft(item.width,detail).toBeGreaterThanOrEqual(44);
        expect.soft(item.border,detail).toBe('0px');
        expect.soft(item.y,detail).toBeGreaterThan(shopping.y+shopping.height);
      }
    };
    for(const width of [390,320]){
      await page.setViewportSize({width,height:844});
      await page.goto('/cocktails/negroni?version=negroni-iba');
      await expect(page.locator('html')).toHaveAttribute('lang',locale==='zh'?'zh-Hans':locale);
      await expect(save).toBeVisible();
      await expect(row.getByRole('button',{name:tm(locale,'recordTaste'),exact:true})).toBeVisible();
      await page.evaluate(()=>document.fonts.ready);
      if(locale==='zh')await expect(save).toHaveText('♡ 收藏');
      await check(width,'unsaved / collapsed');
      await page.evaluate(()=>{
        const setItem=Storage.prototype.setItem;
        Storage.prototype.setItem=function(key,value){
          if(key==='glass-notes.favorites.v1'){
            Storage.prototype.setItem=setItem;
            throw new DOMException('test quota','QuotaExceededError');
          }
          return setItem.call(this,key,value);
        };
      });
      await save.click();
      await expect(retry).toBeEnabled();
      await expect(row.getByRole('alert')).toBeVisible();
      await check(width,'save failed / retry');
      await retry.click();
      await expect(remove).toBeVisible();
      if(locale==='zh')await expect(remove).toHaveText('♥ 已收藏');
      await more.click();
      await expect(less).toHaveAttribute('aria-expanded','true');
      await check(width,'saved / expanded');
      await less.click();
      await remove.click();
      await expect(save).toBeVisible();
    }
  });
}

test('catalogue keeps its recipe links and has no shopping action or added card frame',async({page})=>{
  await page.goto('/discover');
  await page.getByRole('textbox',{name:'A cocktail, a spirit, a new favourite…',exact:true}).fill('Whiskey Highball');
  const recipeLink=page.getByRole('link',{name:'Whiskey Highball. View recipe',exact:true});
  await expect(recipeLink).toHaveAttribute('href',/version=whiskey-highball-batch-f/);
  await expect(page.getByRole('button',{name:/^Add to shopping list/})).toHaveCount(0);
  await expect(page.getByTestId('discovery-card-whiskey-highball')).toHaveCount(0);
  await recipeLink.click();
  await expect(page).toHaveURL(/\/cocktails\/whiskey-highball\?.*version=whiskey-highball-batch-f/);
});

test('cabinet recipe choices have loaded drink thumbnails and keep their exact source version',async({page})=>{
  await page.goto('/pantry?tab=shopping');
  await page.getByRole('textbox',{name:'Search recipes and sources',exact:true}).fill('Whiskey Highball');
  const choice=page.getByTestId('shopping-choice-whiskey-highball-batch-f');
  await expect(choice.getByRole('img')).toBeVisible();
  await expect.poll(()=>choice.locator('img').evaluate((image:HTMLImageElement)=>image.complete&&image.naturalWidth>0)).toBe(true);
  await choice.getByRole('button',{name:/^Add Whiskey Highball/}).click();
  await expect(page.getByRole('heading',{name:'To buy · 2',exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>{const raw=localStorage.getItem('glass-notes.shopping.v1');return raw?JSON.parse(raw).targets.map((target:{recipe:{version:{id:string}}})=>target.recipe.version.id):[];})).toEqual(['whiskey-highball-batch-f']);
  await page.reload();
  await page.getByRole('button',{name:'Selected recipes · 1',exact:true}).click();
  await expect(page.getByTestId('shopping-target-whiskey-highball-batch-f').getByRole('img')).toBeVisible();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('glass-notes.shopping.v1')!).targets[0].recipe.version.id)).toBe('whiskey-highball-batch-f');
});

test('detail write failure shows retry instead of a saved badge and preserves the pending intent',async({page})=>{
  await page.addInitScript(()=>{
    const original=Storage.prototype.setItem;let fail=true;
    Storage.prototype.setItem=function(key,value){if(key==='glass-notes.shopping.v1'&&fail){fail=false;throw new DOMException('test quota','QuotaExceededError');}return original.call(this,key,value);};
  });
  const action=await openHighball(page);
  await action.getByRole('button',{name:'Add this version to shopping',exact:true}).click();
  await expect(action.getByRole('alert')).toContainText('Shopping change could not be confirmed. Retry to save it.');
  await expect(action.getByRole('button',{name:/^Version already selected/})).toHaveCount(0);
  expect(await page.evaluate(()=>localStorage.getItem('glass-notes.shopping.v1'))).toBeNull();
  await action.getByRole('button',{name:'Retry',exact:true}).click();
  await expect(action.getByRole('button',{name:/^Version already selected/})).toBeDisabled();
  await expect(page).toHaveURL(/\/cocktails\/whiskey-highball\?version=whiskey-highball-batch-f$/);
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('glass-notes.shopping.v1')!).targets.length)).toBe(1);
});
