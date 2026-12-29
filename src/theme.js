export const THEMES = { light: 'Claro', dark: 'Oscuro', system: 'Sistema' };

const systemDark = matchMedia('(prefers-color-scheme: dark)');

export const getTheme = () => localStorage.getItem('theme') ?? 'system';

// index.html hace lo mismo antes de pintar, para que no haya un destello claro al abrir.
function apply() {
  const theme = getTheme();
  const dark = theme === 'dark' || (theme === 'system' && systemDark.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#f2f2f7');
}

export function setTheme(theme) {
  localStorage.setItem('theme', theme);
  apply();
}

systemDark.addEventListener('change', apply);
apply();
