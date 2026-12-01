import type {Project} from '../types/project';

/** Cores institucionais EXECUTIVE DIGITAL e neutras úteis. */
export const PRESET_COLORS = ['#1D4263', '#2563EB', '#0B7E82', '#162638', '#526579', '#FFFFFF', '#F4F7FB', '#E9EFF5', '#F2C14E', '#E63946', '#2A9D8F', '#000000'];

/** Cores em uso no projeto (fundo, preenchimentos, contornos e sombras), da mais usada para a menos usada. */
export function projectColors(S: Project): string[] {
  const n = new Map<string, number>();
  const add = (c: string): void => {
    const k = c.toLowerCase();
    n.set(k, (n.get(k) ?? 0) + 1);
  };
  add(S.bg);
  for (const e of S.els) {
    if (e.t !== 'image') add(e.fill);
    if (e.sw > 0 && e.t !== 'image') add(e.stroke);
    if (e.t === 'text' && e.shd === 'drop') add(e.shc);
  }
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}
