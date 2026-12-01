import {constants, copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';

const site = resolve('dist');
const home = readFileSync(join(site, 'index.html'), 'utf8');
const expectedPaths = ['src="/glass-note/_expo/', 'href="/glass-note/fonts/editorial.css', 'href="/glass-note/brand/favicon.svg'];
if (!expectedPaths.every(path => home.includes(path))) {
  throw new Error('Build for /glass-note before preparing GitHub Pages. Set GLASS_NOTES_GITHUB_PAGES=1.');
}

// GitHub Pages resolves directory indexes for clean routes and keeps their query strings.
const routes = readdirSync(site, {recursive: true, withFileTypes: true}).filter(file =>
  file.isFile() && file.name.endsWith('.html') && !['index.html', '+not-found.html'].includes(file.name));
for (const route of routes) {
  const target = join(route.parentPath, route.name.slice(0, -5), 'index.html');
  mkdirSync(dirname(target), {recursive: true});
  copyFileSync(join(route.parentPath, route.name), target, constants.COPYFILE_EXCL);
}
copyFileSync(join(site, '+not-found.html'), join(site, '404.html'), constants.COPYFILE_EXCL);
writeFileSync(join(site, '.nojekyll'), '');
console.log(`Prepared ${routes.length} directory-index routes for GitHub Pages.`);
