import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const source = ts.createSourceFile('RecipeScreen.tsx', fs.readFileSync(
  new URL('../src/features/recipe/RecipeScreen.tsx', import.meta.url), 'utf8',
), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const nodes = [];
function visit(node) { nodes.push(node); ts.forEachChild(node, visit); }
visit(source);
const styles = nodes.find(node => ts.isVariableDeclaration(node) && node.name.getText(source) === 'styles').initializer.arguments[0];
const style = name => {
  const raw = styles.properties.find(node => node.name.getText(source) === name)?.initializer;
  assert.ok(raw, name);
  const object = ts.isAsExpression(raw) ? raw.expression : raw;
  return Object.fromEntries(object.properties.map(node => [node.name.getText(source), node.initializer.getText(source)]));
};
const styleOf = node => node.attributes.properties
  .find(attribute => attribute.name?.getText(source) === 'style')?.initializer?.expression?.getText(source);

// Structural guards complement the real Chromium geometry checks.
test('both recipe sections retain natural height in the editorial reading column', () => {
  const section = style('section');
  for (const property of ['flex','flexBasis','flexGrow','flexShrink','height']) assert.equal(section[property], undefined, property);
  const grid = style('recipeGrid');
  assert.equal(grid.alignItems, "'stretch'");
  assert.notEqual(grid.flexDirection, "'row'");
  assert.ok(Number(grid.gap) > 0);

  const gridTag = nodes.find(node => ts.isJsxOpeningElement(node) && styleOf(node) === 'styles.recipeGrid');
  assert.ok(gridTag);
  const sections = gridTag.parent.children.filter(ts.isJsxElement).map(node => node.openingElement);
  assert.deepEqual(sections.map(tag => tag.tagName.getText(source)), ['DetailSection','DetailSection']);
  assert.match(sections[0].getText(source), /'ingredients'/);
  assert.match(sections[1].getText(source), /'method'/);
  const component = nodes.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'DetailSection');
  assert.match(component.getText(source), /style=\{styles\.section\}/);
});

test('the desktop spread becomes an intro, photo and reading column in phone document order', () => {
  const spread = style('spread');
  assert.equal(spread.display, "'grid'");
  assert.match(spread.gridTemplateColumns, /^'minmax\(0,1fr\) minmax\(0,\d+%\)'$/);
  assert.equal(style('photoColumn').gridColumn, '2');
  assert.equal(style('photoColumn').gridRow, "'1 / span 2'");
  assert.equal(style('photoColumnCompact').height, "'auto'");

  const spreadTag = nodes.find(node => ts.isJsxOpeningElement(node) && styleOf(node)?.includes('styles.spread'));
  assert.ok(spreadTag);
  assert.match(styleOf(spreadTag), /^!compact\s*&&\s*styles\.spread$/);
  const children = spreadTag.parent.children.filter(ts.isJsxElement).map(node => styleOf(node.openingElement));
  assert.equal(children.length, 3);
  assert.equal(children[0], 'styles.intro');
  assert.match(children[1], /styles\.photoColumn,\s*compact\s*&&\s*styles\.photoColumnCompact/);
  assert.equal(children[2], 'styles.recipeText');
});
