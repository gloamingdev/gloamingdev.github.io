export interface AppPort {
  name: string;
  icon: string;
  description: string;
  installUrl: string;
}

export interface Product {
  slug: string;
  name: string;
  description: string;
  details?: {
    title: string;
    description: string;
    items: readonly { title: string; description: string }[];
  };
  ports?: readonly AppPort[];
}

export const gloamingTheme = {
  slug: 'gloaming-theme',
  name: 'Gloaming Theme',
  description: 'A colorscheme for the tools you work in.',
  details: {
    title: 'Three palettes.',
    description: 'Each comes in light and dark.',
    items: [
      { title: 'Dawn', description: 'Gold keywords, cyan types, and bold definitions.' },
      { title: 'Rainbow', description: 'Teal keywords and distinct colors for variables, fields, and parameters.' },
      { title: 'Entropy', description: 'Blue keywords, pink operators, red types, and italic functions.' },
    ],
  },
  ports: [
    {
      name: 'Neovim',
      icon: 'neovim',
      description: 'Tree-sitter and LSP syntax highlighting.',
      installUrl: 'https://github.com/gloamingdev/nvim#installation',
    },
    {
      name: 'T3 Code',
      icon: 't3code',
      description: 'Light and dark themes for your workspace.',
      installUrl: 'https://github.com/gloamingdev/t3code#installation',
    },
    {
      name: 'Ghostty',
      icon: 'ghostty',
      description: 'Three terminal palettes in light and dark.',
      installUrl: 'https://github.com/gloamingdev/extras#ghostty',
    },
    {
      name: 'Zen Browser',
      icon: 'zen-browser',
      description: 'A stylesheet for tabs and browser chrome.',
      installUrl: 'https://github.com/gloamingdev/zen#installation',
    },
    {
      name: 'Firefox',
      icon: 'firefox',
      description: 'Light and dark browser theme add-ons.',
      installUrl: 'https://github.com/gloamingdev/firefox#installation',
    },
  ],
} satisfies Product;

export const products: readonly Product[] = [gloamingTheme];
