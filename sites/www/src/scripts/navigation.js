// The disclosures and their links also work with scripts disabled.
const nav = document.querySelector('.site-nav');
const expanded = () => nav.querySelector('details[open]');

function dismiss(event) {
  const menu = expanded();
  if (menu && !menu.contains(event.target)) menu.open = false;
}

document.addEventListener('focusin', dismiss);
document.addEventListener('click', (event) => {
  dismiss(event);
  // Home page section links can stay on the same document.
  if (event.target.closest('.site-nav a')) expanded()?.removeAttribute('open');
});
document.addEventListener('keydown', (event) => {
  const menu = expanded();
  if (event.key !== 'Escape' || !menu) return;
  menu.open = false;
  menu.querySelector('summary').focus({ preventScroll: true });
});
window.addEventListener('resize', () => {
  const menu = expanded();
  if (menu && !menu.getClientRects().length) menu.open = false;
});
