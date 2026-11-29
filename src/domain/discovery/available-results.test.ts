import assert from 'node:assert/strict';
import test from 'node:test';
import {availableDiscoveryResults} from './available-results';

test('cabinet results intersect with exact matching source versions and keep the best available result', () => {
  const preferred = {cocktailId:'a',versionIds:['v1','v2'],selectedVersionId:'v1',reasons:[],score:3};
  const other = {cocktailId:'b',versionIds:['v3'],selectedVersionId:'v3',reasons:[],score:2};
  assert.deepEqual(availableDiscoveryResults([preferred, other], new Set(['v2','v4'])), [
    {...preferred, versionIds:['v2'], selectedVersionId:'v2'},
  ]);
  assert.deepEqual(availableDiscoveryResults([preferred], new Set(['v1','v2'])), [preferred]);
  assert.deepEqual(availableDiscoveryResults([preferred], new Set(['v3'])), []);
});
