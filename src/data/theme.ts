import palette from './palette.json';

export type Role = keyof typeof palette.variants.dawn.syntax;
type Note = string | { text: string; roles: Role[] };

export const variants = [
  {
    id: 'dawn', name: 'Dawn', cue: 'enum',
    notes: [{ text: 'Gold keywords', roles: ['keyword', 'keyword_type', 'keyword_function'] }, ', ',
      { text: 'cyan types', roles: ['struct', 'enum'] }, ', and ', { text: 'bold definitions', roles: ['fun'] }, '.'],
  },
  {
    id: 'rainbow', name: 'Rainbow', cue: 'parameter',
    notes: [{ text: 'Teal keywords', roles: ['keyword', 'keyword_type', 'keyword_function', 'control'] }, ' and distinct colors for ',
      { text: 'variables', roles: ['variable'] }, ', ', { text: 'fields', roles: ['property'] }, ', and ',
      { text: 'parameters', roles: ['parameter'] }, '.'],
  },
  {
    id: 'entropy', name: 'Entropy', cue: 'fun',
    notes: [{ text: 'Blue keywords', roles: ['keyword'] }, ', ', { text: 'pink operators', roles: ['operator'] }, ', ',
      { text: 'red types', roles: ['enum', 'struct'] }, ', and ', { text: 'italic functions', roles: ['fun'] }, '.'],
  },
] as const satisfies readonly { id: string; name: string; cue: Role; notes: Note[] }[];

export type Variant = typeof variants[number]['id'];
export type Appearance = 'dark' | 'light';

// Keep the same short program in every palette so its syntax colors can be compared.
const rust = `[keyword_type|struct] [struct|Sky] { [property|light]: [enum|Light] }
[keyword_type|enum] [enum|Light] { [enum_member|Dawn], [enum_member|Dusk] }

[keyword_function|fn] [fun|glow]([parameter|sky]: [struct|Sky]) -> [type_builtin|u8] {
    [keyword|let] [variable|light] [operator|=] [parameter|sky].[property|light];
    [control|match] [variable|light] {
        [enum|Light]::[enum_member|Dawn] [operator|=>] [number|80],
        [enum|Light]::[enum_member|Dusk] [operator|=>] [number|24],
    }
}`;

export interface Token {
  text: string;
  role?: Role;
}

export function tokenStyle(role: Role) {
  return `color:var(--syntax-${role});font-weight:var(--weight-${role});font-style:var(--slant-${role});text-decoration:var(--decoration-${role})`;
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

const syntaxRoles = Object.keys(palette.variants.dawn.syntax) as Role[];

export const themeCss = Object.entries(palette.variants).map(([variant, { ui, syntax, terminal }]) => {
  const colors = {
    'editor-bg': ui.bg,
    'editor-bar': ui.bg_dark,
    'editor-fg': ui.fg,
    'editor-muted': ui.fg_dim,
    'editor-accent': ui.accent,
    'diff-add': ui.diff_add,
    'diff-delete': ui.diff_delete,
    'terminal-green': terminal[2],
    'terminal-blue': terminal[4],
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
  return `[data-palette="${variant}"]{${[...uiRules, ...syntaxRules].join(';')}}`;
}).join('\n');
