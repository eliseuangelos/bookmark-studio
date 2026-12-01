const ESC: Record<string, string> = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'};

/** querySelector tipado (assume que o elemento existe). */
export const $ = <T extends Element = HTMLElement>(s: string): T => document.querySelector(s) as T;

/** Escapa texto para uso em HTML/SVG. */
export const E = (s: unknown): string => String(s).replace(/[&<>"]/g, (c) => ESC[c]);
