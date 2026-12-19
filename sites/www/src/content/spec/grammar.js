import { grammar } from '../../data/compiler.json';

// Keep quoted terminals intact. An unquoted name always links to a production,
// including the four Unicode classes defined in prose at the top of the grammar.
export const groups = grammar.split(/^\/\/ ---- /m).slice(1).map((section) => {
  const [title, ...lines] = section.trim().split('\n');
  const rules = [];
  for (const line of lines) {
    const unicode = line.match(/^\/\/     (\w+)\s+(.*)$/);
    if (unicode) rules.push({ id: unicode[1], description: unicode[2] });
    if (!line.trim() || line.startsWith('//')) continue;
    const start = line.match(/^(\w+)\s*=\s*(.*)$/);
    if (start) rules.push({ id: start[1], expression: start[2] });
    else rules.at(-1).expression += ' ' + line.trim();
  }
  return { title, id: title.toLowerCase().replaceAll(' ', '-'), rules };
});

export const productions = groups.flatMap((group) => group.rules);
const names = new Set(productions.map((r) => r.id));
if (!names.has('SourceFile') || names.size !== productions.length) throw new Error('Missing or duplicate grammar productions.');
for (const rule of productions) {
  if (!rule.expression) continue;
  if (!rule.expression.endsWith('.')) throw new Error('Incomplete production ' + rule.id);
  rule.parts = rule.expression.split(/("[^"]*"|`[^`]*`|\w+)/).map((text, i) => {
    const link = i % 2 === 1 && /^\w/.test(text);
    if (link && !names.has(text)) throw new Error('Unknown grammar production ' + text);
    return { text, link };
  });
}
