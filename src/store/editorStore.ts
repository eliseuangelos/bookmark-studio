import {useSyncExternalStore} from 'react';
import type {ImposeOptions} from '../lib/impose';
import type {AddKind} from '../lib/templates';
import type {Unit} from '../lib/units';
import type {Project} from '../types/project';

/** Preferências de visualização do editor (não fazem parte do projeto). */
export interface ViewState {
  grid: boolean;
  margins: boolean; // mostrar as margens no canvas
  snap: boolean;
  hide: boolean; // ocultar auxiliares
  lock: boolean; // bloquear proporção do documento
  unit: Unit;
}

/** Estado publicado pelo controlador a cada redesenho (nova identidade a cada emissão). */
export interface Snapshot {
  v: number;
  pv: number; // muda só quando o controlador pede para recarregar os campos
  S: Project;
  sel: string | null;
  ids: string[];
  zoom: number; // px por mm
  svg: string; // conteúdo do canvas (arte + auxiliares)
  view: ViewState;
  canUndo: boolean;
  canRedo: boolean;
}

/** Parte de um evento de ponteiro usada pelo controlador (compatível com o evento do React). */
export interface PtrEv {
  target: EventTarget | null;
  shiftKey: boolean;
  ctrlKey: boolean;
  clientX: number;
  clientY: number;
  pointerId: number;
}

export interface SavedMeta { id: string; name: string; t: number }
export interface Projects {
  list(): Promise<SavedMeta[]>;
  save(name: string): Promise<void>;
  open(id: string): Promise<string | null>;
  duplicate(id: string): Promise<void>;
  remove(id: string): Promise<void>;
}

/** Ações que a interface React pede ao controlador. */
export interface EngineApi {
  // elementos selecionados
  setProp(key: string, value: string | number): void;
  endEdit(): void;
  act(kind: 'al' | 'rot' | 'grp', value: string | number): void;
  layerAction(action: string, id: string): void;
  // canvas e réguas
  pointerDown(ev: PtrEv): void;
  pointerMove(ev: PtrEv): void;
  pointerUp(): void;
  dblClick(ev: { target: EventTarget | null }): void;
  guideNew(a: 'h' | 'v', ev: PtrEv): void;
  art(b?: number, u?: number, f?: number): string;
  // barra superior
  undo(): void;
  redo(): void;
  zoom(op: 'in' | 'out' | 'fit' | 'width' | 'one'): void;
  newProject(): void;
  openJson(file: File): void;
  saveJson(): void;
  exportSvg(): void;
  exportDocx(): Promise<void>;
  exportPdf(a4: boolean, opts?: ImposeOptions): Promise<void>;
  // painéis
  add(kind: AddKind): void;
  addImages(files: FileList | File[] | null): void;
  template(name: string): void;
  setDoc(k: 'w' | 'h' | 'ml' | 'mr' | 'mt' | 'mb' | 'gs' | 'bg', v: number | string): void;
  orient(): void;
  setView<K extends keyof ViewState>(k: K, v: ViewState[K]): void;
  bgImage(file: File): void;
  bgFit(v: '' | 'slice' | 'meet'): void;
  clearGuides(): void;
  fitToMargins(): void;
  resetCrop(): void;
  textToCurves(): Promise<void>;
  projects: Projects;
}

let snapshot: Snapshot | null = null;
let api: EngineApi | null = null;
const subs = new Set<() => void>();

export const publish = (s: Snapshot): void => {
  snapshot = s;
  subs.forEach((f) => f());
};
export const register = (a: EngineApi): void => {
  api = a;
};
export const getApi = (): EngineApi | null => api;

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useSnapshot = (): Snapshot | null => useSyncExternalStore(subscribe, () => snapshot);
