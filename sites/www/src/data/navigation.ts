// Shared by the header, compact menu, footer and links out of the guided examples.
export const playground = { href: 'https://cblang.run', label: 'Playground' };
export const docs = [
  { href: '/learn/', label: 'Learn' },
  { href: '/spec/', label: 'Spec' },
];
export const language = {
  title: 'Language',
  links: [
    { href: '/#try-it', label: 'Try it' },
    { href: '/#vision', label: 'Language design' },
    { href: '/#diagnostics', label: 'Diagnostics' },
    { href: '/#differences', label: 'Compare with Go' },
    { href: '/#proof', label: 'Formal verification' },
  ],
};
export const project = {
  title: 'Project',
  links: [
    { href: '/#status', label: 'Status' },
    { href: '/#foreword', label: 'About comeback' },
    { href: '/#acknowledgements', label: 'Acknowledgements' },
    { href: 'https://github.com/comeback-lang/comeback', label: 'GitHub' },
  ],
};
export const community = {
  title: 'Community',
  links: [
    { href: '/comebackify/', label: 'Comebackify', note: 'Make a Comby avatar', icon: 'avatar' },
    { href: '/wallpapers/', label: 'Wallpapers', note: 'Download desktop backgrounds', icon: 'picture' },
    { href: 'https://cblang.store', label: 'Merch', note: 'Shop at cblang.store', icon: 'bag' },
  ],
} as const;

export const quickLinks = [...docs, playground];
export const groups = [language, project, community];
