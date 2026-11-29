import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join, relative} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {catalogue} from './catalogue';
import {dailyCoverIds} from './daylight-covers';

const file = (path: string) => new URL(`../../${path}`, import.meta.url);
const read = (path: string) => readFileSync(file(path), 'utf8');
const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const promptFile = 'assets/daylight/day-drinks-brief.md';
const privateCheckout = existsSync(file('scripts/public-release-core.mjs'));
type Asset = {
  id: string; file: string; thumbnailFile: string; wideFile?: string; tallFile?: string;
  referenceFile?: string; referenceUrl: string; sourceUrl: string; promptFile?: string; promptParagraph?: string;
  glass: string; garnish: string; differences: string; redrawn: boolean;
  origin: string; generator: string; generatedOn: string; author: string; reviewedOn: string;
  referenceReviewed: boolean; outputReviewed: boolean; observations: string; reviewScope: string;
  referenceSHA256: string; outputSHA256: string; thumbnailSHA256: string;
};

const assets = JSON.parse(read('assets/daylight/manifest.json')) as Asset[];
const map = read('src/media/cocktail-illustrations.ts').split('\n');
const coverMap = read('src/media/daylight.ts');
const archived = new Map((JSON.parse(read('assets/styled/manifest.json')) as Asset[]).map(asset => [asset.id, asset]));

async function checkImage(path: string, width: number, height: number, digest?: string) {
  const bytes = readFileSync(file(path));
  assert.deepEqual([...bytes.subarray(0,3)], [0xff, 0xd8, 0xff], `${path}: invalid JPEG signature`);
  const image = await sharp(bytes).metadata();
  assert.equal(image.format, 'jpeg', path);
  assert.deepEqual([image.width, image.height], [width, height], path);
  if (digest !== undefined) assert.equal(hash(bytes), digest, path);
  return bytes.length;
}

test('every catalogue drink ships a distinct reviewed daylight square and smaller thumbnail with provenance', async () => {
  assert.deepEqual(assets.map(asset => asset.id).sort(), catalogue.cocktails.map(cocktail => cocktail.id).sort());
  assert.equal(new Set(assets.flatMap(asset => [asset.file, asset.thumbnailFile])).size, assets.length * 2);
  assert.equal(new Set(assets.map(asset => asset.outputSHA256)).size, assets.length);
  assert.equal(new Set(assets.map(asset => asset.thumbnailSHA256)).size, assets.length);
  assert.match(read('src/media/index.ts'), /export \{cocktailIllustrations as media\} from '\.\/cocktail-illustrations'/);
  const firstEdition = new Set<string>(dailyCoverIds);
  for (const asset of assets) {
    const initial = firstEdition.has(asset.id);
    assert.equal(asset.origin, 'ai-generated', asset.id);
    assert.equal(asset.author, 'Glass Notes', asset.id);
    assert.equal(asset.generator, 'Codex ImageGen', asset.id);
    assert.equal(asset.generatedOn, initial ? '2026-11-24' : '2026-11-25', asset.id);
    assert.match(asset.reviewedOn, /^\d{4}-\d{2}-\d{2}$/, asset.id);
    assert.equal(asset.referenceReviewed, true, asset.id);
    assert.equal(asset.outputReviewed, true, asset.id);
    assert.equal(typeof asset.redrawn, 'boolean', asset.id);
    for (const field of ['glass','garnish','differences','observations','reviewScope'] as const) {
      assert.ok(typeof asset[field] === 'string' && asset[field].trim(), `${asset.id}: missing ${field}`);
    }
    for (const value of Object.values(asset)) {
      if (typeof value === 'string') assert.doesNotMatch(value, /^(?:[a-z]:[\\/]|\/(?:Users|home)\/)/i, `${asset.id}: local machine path`);
    }
    assert.equal(hash(readFileSync(file(`assets/styled/${asset.id}.jpg`))), asset.referenceSHA256, asset.id);
    assert.match(asset.referenceUrl, /^https:\/\//, asset.id);
    assert.match(asset.sourceUrl, /^https:\/\//, asset.id);
    assert.equal(asset.referenceUrl, archived.get(asset.id)?.referenceUrl, asset.id);
    assert.equal(asset.sourceUrl, archived.get(asset.id)?.sourceUrl, asset.id);

    assert.equal(asset.file, `assets/daylight/${asset.id}.jpg`);
    assert.equal(asset.thumbnailFile, `assets/daylight/${asset.id}-thumb.jpg`);
    const entries = map.filter(line => line.trimStart().startsWith(`${JSON.stringify(asset.id)}:`));
    assert.equal(entries.length, 1, asset.id);
    const entry = entries[0]!;
    assert.ok(entry.includes(`uri: Asset.fromModule(require('../../${asset.file}')).uri`), asset.file);
    assert.ok(entry.includes(`thumbnailUri: Asset.fromModule(require('../../${asset.thumbnailFile}')).uri`), asset.thumbnailFile);
    assert.ok(entry.includes(`sourceUrl: ${JSON.stringify(asset.sourceUrl)}`), asset.id);
    assert.ok(entry.includes(`referenceUrl: ${JSON.stringify(asset.referenceUrl)}`), asset.id);
    assert.ok(entry.includes("origin:'ai-generated', kind:'drink-illustration'"), asset.id);
    const square = await checkImage(asset.file, 1024, 1024, asset.outputSHA256);
    const thumbnail = await checkImage(asset.thumbnailFile, 480, 480, asset.thumbnailSHA256);
    assert.ok(thumbnail < square, `${asset.id}: thumbnail is not smaller`);
  }
});

test('daylight generation evidence stays in the private source', () => {
  if (!privateCheckout) {
    assert.equal(existsSync(file(promptFile)), false);
    for (const asset of assets) {
      for (const key of ['promptFile','promptParagraph','referenceFile']) {
        assert.equal(Object.hasOwn(asset,key), false, `${asset.id}: unexpected ${key}`);
      }
    }
    return;
  }

  const prompts = read(promptFile);
  assert.match(prompts, /Shared segments.*calibration run/);
  assert.match(prompts, /Round 2/);
  assert.match(prompts, /Daily cover pairs/);
  const firstEdition = new Set<string>(dailyCoverIds);
  for (const asset of assets) {
    assert.equal(asset.promptFile, promptFile, asset.id);
    assert.equal(asset.referenceFile, `assets/styled/${asset.id}.jpg`, asset.id);
    const paragraph = asset.promptParagraph;
    assert.ok(typeof paragraph === 'string' && paragraph.trim(), `${asset.id}: missing prompt paragraph`);
    if (firstEdition.has(asset.id)) {
      assert.ok(prompts.includes(`| ${asset.id} |`), asset.id);
      assert.ok(prompts.includes(paragraph), asset.id);
    }
  }
});

test('the established 29 daily covers keep their order and each has a reviewed local wide and tall pair', async () => {
  assert.equal(new Set(dailyCoverIds).size, 29);
  assert.equal(hash(dailyCoverIds.join('\n')), 'd8b02f24b15f53bc5a7668651acd0f43a6ce4f5c0b817a0c3a346015b49c1dc0');
  const covers = assets.filter(asset => asset.wideFile !== undefined || asset.tallFile !== undefined);
  assert.deepEqual(covers.map(asset => asset.id).sort(), [...dailyCoverIds].sort());
  assert.equal(new Set(covers.flatMap(asset => [asset.wideFile,asset.tallFile])).size, 58);
  assert.match(coverMap, /Record<\(typeof dailyCoverIds\)\[number\], DailyCover>/);
  for (const asset of covers) {
    const drink = catalogue.cocktails.find(cocktail => cocktail.id === asset.id);
    assert.ok(drink && catalogue.versions.some(version => version.id === drink.defaultVersionId && version.cocktailId === drink.id), asset.id);
    const wide = `assets/daylight/hero/${asset.id}-wide.jpg`;
    const tall = `assets/daylight/hero/${asset.id}-tall.jpg`;
    assert.equal(asset.wideFile, wide);
    assert.equal(asset.tallFile, tall);
    for (const [path, width, height] of [[wide, 1536, 1024], [tall, 1024, 1536]] as const) {
      assert.ok(coverMap.includes(`require('../../${path}')`), path);
      await checkImage(path, width, height);
    }
  }
});

test('product code never loads archived styled images', () => {
  const source = fileURLToPath(file('src'));
  const files = readdirSync(source, {recursive:true, withFileTypes:true});
  for (const entry of files) {
    if (!entry.isFile() || !/\.(?:tsx?|jsx?|mjs|css)$/.test(entry.name) || /\.test\./.test(entry.name)) continue;
    const path = join(entry.parentPath, entry.name);
    assert.doesNotMatch(readFileSync(path, 'utf8'), /assets[\\/]styled[\\/]/, relative(source, path));
  }
});
