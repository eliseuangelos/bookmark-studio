import type {BookmarkElement, ElementType} from '../types/project';

export type FieldKind = 'text' | 'number' | 'color' | 'area' | 'font' | 'select';
export interface Field {
  k: keyof BookmarkElement;
  label: string;
  kind: FieldKind;
  options?: (string | [string, string])[]; // valor ou [valor, rótulo]
  scale?: number; // multiplicador de exibição (ex.: fração -> %)
}

const fill: Field = {k: 'fill', label: 'Cor', kind: 'color'};
const stroke: Field = {k: 'stroke', label: 'Contorno', kind: 'color'};
const sw: Field = {k: 'sw', label: 'Espessura', kind: 'number'};

export const COMMON: Field[] = [
  {k: 'name', label: 'Nome', kind: 'text'},
  {k: 'x', label: 'Posição X', kind: 'number'},
  {k: 'y', label: 'Posição Y', kind: 'number'},
  {k: 'w', label: 'Largura', kind: 'number'},
  {k: 'h', label: 'Altura', kind: 'number'},
  {k: 'r', label: 'Rotação °', kind: 'number'},
  {k: 'op', label: 'Opacidade', kind: 'number'},
];

export const FIELDS: Record<ElementType, Field[]> = {
  text: [
    {k: 'text', label: 'Texto', kind: 'area'},
    {k: 'fs', label: 'Tamanho', kind: 'number'},
    {k: 'fw', label: 'Peso', kind: 'select', options: ['400', '700']},
    {k: 'ff', label: 'Fonte', kind: 'font'},
    {k: 'al', label: 'Alinhar', kind: 'select', options: ['start', 'middle', 'end']},
    {k: 'fst', label: 'Estilo', kind: 'select', options: ['normal', 'italic']},
    {k: 'td', label: 'Decoração', kind: 'select', options: ['none', 'underline']},
    {k: 'ls', label: 'Espaç. letras', kind: 'number'},
    {k: 'lh', label: 'Altura da linha', kind: 'number'},
    {k: 'wrap', label: 'Quebra automática', kind: 'select', options: [['1', 'Sim'], ['0', 'Não']]},
    fill, stroke, sw,
    {k: 'shd', label: 'Sombra', kind: 'select', options: [['none', 'Nenhuma'], ['drop', 'Projetada']]},
    {k: 'shc', label: 'Cor da sombra', kind: 'color'},
    {k: 'shx', label: 'Sombra X (mm)', kind: 'number'},
    {k: 'shy', label: 'Sombra Y (mm)', kind: 'number'},
    {k: 'sha', label: 'Opacidade da sombra', kind: 'number'},
  ],
  rect: [fill, stroke, sw, {k: 'rx', label: 'Raio', kind: 'number'}],
  ellipse: [fill, stroke, sw],
  image: [
    {k: 'fit', label: 'Ajuste', kind: 'select', options: ['cover', 'contain']},
    {k: 'pos', label: 'Foco do recorte', kind: 'select', options: ['xMidYMid', 'xMinYMid', 'xMaxYMid', 'xMidYMin', 'xMidYMax']},
    {k: 'cl', label: 'Recorte esq. (%)', kind: 'number', scale: 100},
    {k: 'cr', label: 'Recorte dir. (%)', kind: 'number', scale: 100},
    {k: 'ct', label: 'Recorte sup. (%)', kind: 'number', scale: 100},
    {k: 'cb', label: 'Recorte inf. (%)', kind: 'number', scale: 100},
  ],
  line: [fill, sw],
  arrow: [fill, sw],
  star: [fill, stroke, sw],
  path: [fill, stroke, sw],
};
