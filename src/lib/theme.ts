/** Alterna entre EXECUTIVE LIGHT e EXECUTIVE DARK e guarda a preferência. */
export function toggleTheme(): void {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem('bs-theme', t);
  } catch {
    /* armazenamento indisponível */
  }
}
