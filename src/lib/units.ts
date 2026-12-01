export type Unit = 'mm' | 'cm' | 'pol';

/** Quantos milímetros vale cada unidade. */
export const UNIT_MM: Record<Unit, number> = {mm: 1, cm: 10, pol: 25.4};

/** Milímetros -> unidade escolhida (até 3 casas). */
export const toUnit = (mm: number, u: Unit): number => +(mm / UNIT_MM[u]).toFixed(3);

/** Unidade escolhida -> milímetros. */
export const fromUnit = (v: number, u: Unit): number => v * UNIT_MM[u];
