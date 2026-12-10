import Prism from 'prismjs';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-python';
import { rustLines, tokenStyle, type Role, type Token } from '../data/theme';

export interface Snippet {
  language: string;
  filename: string;
  source: string;
  lines: Token[][];
}
export const sample: Snippet = {
  language: 'rust', filename: 'src/light.rs', lines: rustLines,
  source: rustLines.map(line => line.map(token => token.text).join('')).join('\n').replaceAll('\t', '    '),
};

const roles: Record<string, Role> = {
  keyword: 'keyword', boolean: 'boolean', number: 'number', string: 'string', char: 'string', comment: 'comment',
  function: 'fun', 'function-definition': 'fun', 'class-name': 'struct', 'type-definition': 'struct',
  operator: 'operator', builtin: 'type_builtin', constant: 'constant', property: 'property', variable: 'variable',
  punctuation: 'punct', parameter: 'parameter', macro: 'macro', namespace: 'namespace', regex: 'string',
};
const extensions: Record<string,string> = { rust: 'rs', javascript: 'js', python: 'py', plain: 'txt' };

export function makeSnippet(input: string, language: string): Snippet {
  const source = input.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  if (!source.trim()) throw new Error('Enter a snippet or restore the sample.');
  const rows = source.split('\n');
  if (rows.length > 16) throw new Error('Choose up to 16 lines for the print.');
  const expanded = rows.map((row, index) => {
    let column = 0;
    let result = '';
    for (const char of row) {
      const value = char === '\t' ? ' '.repeat(4 - column % 4) : char;
      result += value;
      column += char === '\t' ? value.length : 1;
      if (column > 80) throw new Error(`Line ${index + 1} exceeds 80 columns. Break it onto another line.`);
    }
    return result;
  }).join('\n');
  if (language === sample.language && expanded === sample.source) return sample;
  const lines: Token[][] = [[]];
  function append(stream: Prism.TokenStream, role?: Role) {
    if (Array.isArray(stream)) { for (const child of stream) append(child, role); return; }
    if (typeof stream !== 'string') {
      const aliases = [stream.type, ...[stream.alias ?? []].flat()];
      const key = aliases.find(alias => Object.hasOwn(roles, alias));
      append(stream.content, key ? roles[key] : role);
      return;
    }
    stream.split('\n').forEach((text, i) => {
      if (i) lines.push([]);
      if (text) lines[lines.length - 1].push({ text, role });
    });
  }
  const grammar = language === 'plain' ? undefined : Prism.languages[language];
  append(grammar ? Prism.tokenize(expanded, grammar) : expanded);
  return { source, lines, language, filename: 'snippet.' + extensions[language] };
}

export function drawCode(code: HTMLElement, lines: Token[][]) {
  code.replaceChildren(...lines.map((tokens, i) => {
    const row = document.createElement('span');
    row.className = 'code-line';
    const number = document.createElement('span');
    number.className = 'line-number';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = String(i + 1);
    const content = document.createElement('span');
    for (const { text, role } of tokens) {
      if (!role) { content.append(text); continue; }
      const span = document.createElement('span');
      span.dataset.role = role;
      span.style.cssText = tokenStyle(role);
      span.textContent = text;
      content.append(span);
    }
    row.append(number, content);
    return row;
  }));
}
