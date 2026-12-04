import palette from './palette.json';

export const variants = [
  { id: 'dawn', name: 'Dawn' },
  { id: 'rainbow', name: 'Rainbow' },
  { id: 'entropy', name: 'Entropy' },
] as const;

export type Variant = typeof variants[number]['id'];
export type Appearance = 'dark' | 'light';

// The annotations map the approved Rust sample to roles in the Gloaming palette.
const rust = `[keyword|use] [namespace|std]::[type_builtin|f64]::[namespace|consts]::[constant|PI];
[keyword|use] [enum|Shape]::*;

#[[attribute|derive]([interface|Debug], [interface|Clone], [interface|Copy])]
[keyword|pub] [keyword_type|enum] [enum|Shape] {
    [enum_member|Circle]([type_builtin|f64]),
    [enum_member|Square]([type_builtin|f64]),
}

[keyword_type|impl] [enum|Shape] {
    [keyword|pub] [keyword_function|fn] [method|area]([self|self]) -> [type_builtin|f64] {
        [control|match] [self|self] {
            [enum_member|Circle]([variable|r]) => [constant|PI] * [variable|r] * [variable|r],
            [enum_member|Square]([variable|s]) => [variable|s] * [variable|s],
        }
    }
}

[async|async] [keyword_function|fn] [fun|measure]() -> [type_builtin|f64] {
    [keyword|let] [variable|s] = [enum_member|Circle]([number|3.5]);
    [variable|s].[method|area]()
}

[keyword_function|fn] [fun|main]() {
    [keyword|let] [variable|s] = [enum_member|Square]([number|2.0]);
    [macro|dbg!]([variable|s].[method|area]());
}`;

type Role = keyof typeof palette.variants.dawn.syntax;
interface Token {
  text: string;
  role?: Role;
}

function tokenize(line: string): Token[] {
  const tokens: Token[] = [];
  let offset = 0;
  for (const match of line.matchAll(/\[([a-z_]+)\|([^\]]+)\]/g)) {
    if (match.index > offset) tokens.push({ text: line.slice(offset, match.index) });
    tokens.push({ text: match[2], role: match[1] as Role });
    offset = match.index + match[0].length;
  }
  if (offset < line.length) tokens.push({ text: line.slice(offset) });
  return tokens;
}

export const rustLines = rust.split('\n').map((line) => (
  tokenize(line.replace(/^( {4})+/, (indent) => '\t'.repeat(indent.length / 4)))
));

const syntaxRoles = [...new Set(rustLines.flat().flatMap((token) => token.role ? [token.role] : []))];

export const themeCss = Object.entries(palette.variants).map(([variant, { ui, syntax }]) => {
  const colors = {
    'editor-bg': ui.bg,
    'editor-bar': ui.bg_dark,
    'editor-fg': ui.fg,
    'editor-muted': ui.fg_dim,
    'editor-accent': ui.accent,
    'agent-edge': ui.input_border,
    'agent-message': ui.bg_float,
  };
  const uiRules = Object.entries(colors).map(([role, color]) => `--${role}:${color}`);
  const syntaxRules = syntaxRoles.flatMap((role) => {
    const style: { fg?: string; bold?: boolean; italic?: boolean; underline?: boolean } = syntax[role];
    return [
      `--syntax-${role}:${style.fg ?? ui.fg}`,
      `--weight-${role}:${style.bold ? 600 : 400}`,
      `--slant-${role}:${style.italic ? 'italic' : 'normal'}`,
      `--decoration-${role}:${style.underline ? 'underline' : 'none'}`,
    ];
  });
  return `theme-preview[data-palette="${variant}"]{${[...uiRules, ...syntaxRules].join(';')}}`;
}).join('\n');
