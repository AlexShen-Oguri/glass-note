import assert from 'node:assert/strict';
import test from 'node:test';
import {catalogue} from '../../content/catalogue';
import {dailyCoverId, localCalendarDay, resolveDailyCover} from './daily-cover';

test('the cover follows local calendar days in both directions and wraps', () => {
  const pool = ['clover-club', 'negroni', 'aviation'];
  for (const [offset, expected] of [[-1, 'aviation'], [0, 'clover-club'], [1, 'negroni'], [3, 'clover-club']] as const) {
    const first = new Date(2026, 10, 24 + offset, 0, 1);
    const last = new Date(2026, 10, 24 + offset, 23, 59);
    assert.equal(dailyCoverId(pool, localCalendarDay(first)), expected);
    assert.equal(dailyCoverId(pool, localCalendarDay(last)), expected);
  }
  assert.equal(dailyCoverId([], localCalendarDay(new Date())), undefined);
  assert.equal(localCalendarDay(new Date(2026, 10, 2)) - localCalendarDay(new Date(2026, 10, 1)), 1);
});

test('both surfaces choose from complete cover entries before rotating, including an empty eligible pool', () => {
  const pool = ['missing-recipe', 'negroni', 'missing-photo', 'aviation'];
  const day = localCalendarDay(new Date(2026, 10, 25, 12));
  const available = new Set(['negroni', 'aviation']);
  assert.equal(dailyCoverId(pool, day, id => available.has(id)), 'aviation');
  assert.equal(dailyCoverId(pool, day + 1, id => available.has(id)), 'negroni');
  assert.equal(dailyCoverId(pool, day, () => false), undefined);
});

const firstDay = localCalendarDay(new Date(2026, 10, 24, 12));
const clover = catalogue.cocktails.find(cocktail => cocktail.id === 'clover-club')!;
const negroni = catalogue.cocktails.find(cocktail => cocktail.id === 'negroni')!;
const aviation = catalogue.cocktails.find(cocktail => cocktail.id === 'aviation')!;
const coverPool = ['clover-club', 'negroni', 'aviation'];
const hasCover = () => true;

test('the shared cover resolver skips a default version not listed by the cocktail', () => {
  const alternate = {...catalogue.versions.find(version => version.id === clover.defaultVersionId)!, id: 'clover-alternate'};
  const unlisted = {...clover, versionIds: [alternate.id]};
  const fixture = {cocktails: [unlisted, negroni, aviation], versions: [...catalogue.versions, alternate]};
  const result = resolveDailyCover(coverPool, firstDay, fixture, hasCover);
  assert.equal(result?.coverId, negroni.id);
  assert.equal(result?.cover.defaultVersionId, negroni.defaultVersionId);
});

test('the shared cover resolver skips a missing cocktail and rejects an empty eligible pool', () => {
  const fixture = {...catalogue, cocktails: [negroni, aviation]};
  assert.equal(resolveDailyCover(coverPool, firstDay, fixture, hasCover)?.coverId, negroni.id);
  assert.equal(resolveDailyCover([], firstDay, fixture, hasCover), undefined);
  assert.equal(resolveDailyCover(['clover-club'], firstDay, fixture, hasCover), undefined);
  assert.equal(resolveDailyCover(coverPool, firstDay, fixture, () => false), undefined);
});
