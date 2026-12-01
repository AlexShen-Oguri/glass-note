import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {appPathname} from '../src/features/motion/app-path.ts';

const script = fileURLToPath(new URL('./prepare-github-pages.mjs', import.meta.url));

function fixture(t, prefix) {
  const root = mkdtempSync(join(tmpdir(), 'glass-notes-pages-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const dist = join(root, 'dist');
  mkdirSync(join(dist, 'cocktails'), {recursive: true});
  writeFileSync(join(dist, 'index.html'), `<link href="${prefix}/fonts/editorial.css"><link href="${prefix}/brand/favicon.svg"><script src="${prefix}/_expo/entry.js"></script>`);
  writeFileSync(join(dist, '+not-found.html'), 'missing');
  writeFileSync(join(dist, 'cocktails.html'), 'catalogue');
  writeFileSync(join(dist, 'cocktails', 'negroni.html'), 'recipe');
  return {root, dist};
}

test('adds directory indexes for clean routes and keeps the original export files', t => {
  const {root, dist} = fixture(t, '/glass-note');
  execFileSync(process.execPath, [script], {cwd: root});
  for (const [name, expected] of [['cocktails/index.html', 'catalogue'], ['cocktails/negroni/index.html', 'recipe'], ['cocktails/negroni.html', 'recipe'], ['404.html', 'missing'], ['.nojekyll', '']]) {
    assert.equal(readFileSync(join(dist, name), 'utf8'), expected);
  }
});

test('rejects a root-domain build before modifying the export', t => {
  const {root, dist} = fixture(t, '');
  const run = spawnSync(process.execPath, [script], {cwd: root, encoding: 'utf8'});
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Build for \/glass-note before preparing GitHub Pages/);
  assert.equal(existsSync(join(dist, '404.html')), false);
});

test('matches browser motion routes with and without the Pages prefix', t => {
  const previous = process.env.EXPO_BASE_URL;
  t.after(() => {
    if (previous === undefined) delete process.env.EXPO_BASE_URL;
    else process.env.EXPO_BASE_URL = previous;
  });
  delete process.env.EXPO_BASE_URL;
  assert.equal(appPathname('/cocktails/negroni'), '/cocktails/negroni');
  process.env.EXPO_BASE_URL = '/glass-note';
  assert.equal(appPathname('/glass-note'), '/');
  assert.equal(appPathname('/glass-note/'), '/');
  assert.equal(appPathname('/glass-note/cocktails/negroni/'), '/cocktails/negroni/');
  assert.equal(appPathname('/glass-notes/cocktails/negroni'), '/glass-notes/cocktails/negroni');
});
