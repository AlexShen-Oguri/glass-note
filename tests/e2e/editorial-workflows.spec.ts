import {expect,test} from '@playwright/test';
import {catalogue} from '../../src/content/catalogue';
import {contextEvidence} from '../../src/content/context-evidence';
import {rankForContext} from '../../src/domain/context';
import {recipeSnapshot} from '../../src/domain/making';
import {createFeedback} from '../../src/domain/taste';
import {emptyTasteState} from '../../src/domain/taste/types';
import {flowText} from '../../src/i18n/editorial-flow';
import {t} from '../../src/i18n/ui';

test('the guided photograph and tally use the submitted recommendation order',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/customize');
  await page.getByRole('button',{name:/Have a drink/}).click();
  const match=page.getByTestId('guided-match');
  await expect(match.locator('img')).toBeVisible();
  const citrus=page.getByRole('button',{name:/^Citrus/});
  await citrus.click();
  await expect(citrus).toHaveAttribute('aria-pressed','true');
  const ranked=rankForContext(catalogue,{flavours:['citrus'],locale:'en'},emptyTasteState(),{},contextEvidence);
  const first=ranked[0]!;
  await expect(match.locator('[data-guided-match-photo]')).toHaveAttribute('data-guided-match-photo',first.cocktailId);
  await expect(match.locator('[data-guided-match-photo]')).toHaveAttribute('data-guided-match-version',first.selectedVersionId);
  await expect(match).toContainText(flowText('en','matching',{count:ranked.length}));
  for(const heading of ['guidedTastesTitle','guidedStrengthTitle','guidedApproachTitle'] as const){
    await page.waitForTimeout(150);
    await page.getByRole('button',{name:t('en','guidedNext')+' →',exact:true}).click();
    await expect(page.getByRole('heading',{name:t('en',heading)})).toBeVisible();
  }
  await page.waitForTimeout(150);
  await page.getByRole('button',{name:t('en','guidedReveal')+' →',exact:true}).click();
  await expect(page.locator('[data-guided-result-photo]')).toHaveAttribute('data-guided-result-photo',first.cocktailId);
  await expect(page.locator('[data-guided-result-photo]').locator('..')).toHaveAttribute('href',new RegExp('version='+first.selectedVersionId));
  await expect(page.locator('[data-guided-photo-flight], canvas')).toHaveCount(0);
});

test('guided choices stay responsive with a large saved taste history', async ({page,context,baseURL}) => {
  const entries = catalogue.versions.flatMap((version,index) => {
    const recipe = recipeSnapshot(catalogue,version.id);
    return recipe ? [createFeedback(recipe,`test-memory-${index}`,'2026-11-23T12:00:00Z',{
      experience:'drank',sentiment:index%2?'like':'dislike',tooSweet:false,tooStrong:false,likedFlavours:['herbal'],notes:'',
    })] : [];
  });
  await context.route('**/*', route => new URL(route.request().url()).origin===baseURL ? route.continue() : route.abort());
  await page.addInitScript(state => {
    localStorage.setItem('glass-notes.preferences',JSON.stringify({locale:'en',motionPaused:true}));
    localStorage.setItem('glass-notes.taste.v1',JSON.stringify(state));
  }, {...emptyTasteState(),entries});
  await page.goto('/customize');
  await page.getByRole('button',{name:/Have a drink/}).click();
  await page.getByRole('button',{name:/Occasion & season/}).click();
  await page.getByRole('radio',{name:'Aperitif',exact:true}).click();
  await page.getByRole('button',{name:'Use these choices',exact:true}).click();
  const memory = page.getByRole('checkbox',{name:/Use taste memory/});
  await memory.click();
  await expect(memory).toBeChecked();
  const match = page.getByTestId('guided-match');
  await expect(match.locator('[data-guided-match-photo]')).toHaveAttribute('data-guided-match-version','dry-martini-iba');

  const citrus = page.getByRole('button',{name:/^Citrus/});
  const latencies: number[] = [];
  for (const selected of ['true','false','true']) {
    await citrus.evaluate(element => {
      const button = element as HTMLElement;
      delete button.dataset.selectionLatency;
      button.addEventListener('click', () => {
        const started = performance.now();
        const before = button.getAttribute('aria-pressed');
        const observer = new MutationObserver(() => {
          if (button.getAttribute('aria-pressed') === before) return;
          button.dataset.selectionLatency = String(performance.now()-started);
          observer.disconnect();
        });
        observer.observe(button,{attributes:true,attributeFilter:['aria-pressed']});
      }, {capture:true,once:true});
    });
    await citrus.click();
    await expect(citrus).toHaveAttribute('aria-pressed',selected);
    await expect(citrus).toHaveAttribute('data-selection-latency',/^\d/);
    latencies.push(Number(await citrus.getAttribute('data-selection-latency')));
    await expect(match).toContainText(flowText('en','matching',{count:selected==='true'?211:367}));
  }
  // Median of event-to-commit time on the page excludes driver and network latency.
  const sorted = [...latencies].sort((left,right)=>left-right);
  await test.info().attach('choice-latencies-ms', {body:JSON.stringify(latencies),contentType:'application/json'});
  expect(sorted[1],`Choice update times in ms: ${latencies.join(', ')}`).toBeLessThan(180);
});

test('making saves checks and step navigation, then opens feedback for the completed batch',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/make?version=negroni-iba');
  await expect(page).toHaveURL(/\/make\?session=/);
  const materials=page.locator('[data-testid="making-editorial"]').getByRole('checkbox');
  const ingredient=materials.first();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('glass-notes.making.v1')!).sessions.at(-1));
  await expect(ingredient).toBeEnabled();
  await ingredient.focus();
  await page.keyboard.press('Space');
  await expect(ingredient).toBeChecked();
  await expect.poll(async()=>(await saved()).checkedRows).toContain('negroni-iba:0');
  await page.getByTestId('making-step-actions').getByRole('button',{name:'Next',exact:true}).click();
  await expect.poll(async()=>(await saved()).stepIndex).toBe(1);
  await page.reload();
  await expect(ingredient).toBeChecked();
  await expect(page.getByTestId('making-step-actions').getByRole('button',{name:'Previous'})).toBeEnabled();
  await page.getByTestId('making-step-actions').getByRole('button',{name:'Previous'}).click();
  await expect.poll(async()=>(await saved()).stepIndex).toBe(0);
  await page.getByRole('button',{name:'Complete',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Completed',exact:true})).toBeInViewport();
  await expect.poll(async()=>(await saved()).completed).toBe(true);
  await page.getByRole('button',{name:'Record taste',exact:true}).click();
  await expect(page).toHaveURL(/\/taste\?session=/);
  await expect(page.getByRole('heading',{name:/Negroni/})).toBeVisible();
});
