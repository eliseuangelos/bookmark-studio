import {useSyncExternalStore} from 'react';

export type DialogName = 'projects' | 'impose' | 'help' | null;

let current: DialogName = null;
const dialogSubs = new Set<() => void>();
const emitDialog = () => dialogSubs.forEach((f) => f());

export const openDialog = (n: Exclude<DialogName, null>): void => {
  current = n;
  emitDialog();
};
export const closeDialog = (): void => {
  if (current !== null) {
    current = null;
    emitDialog();
  }
};
const subscribeDialog = (f: () => void) => {
  dialogSubs.add(f);
  return () => {
    dialogSubs.delete(f);
  };
};
export const useDialog = (): DialogName => useSyncExternalStore(subscribeDialog, () => current);

// Mensagens curtas ("Salvo localmente", "Cor copiada"...)
let message = '';
let timer: ReturnType<typeof setTimeout> | undefined;
const toastSubs = new Set<() => void>();
const emitToast = () => toastSubs.forEach((f) => f());

export const showToast = (m: string): void => {
  message = m;
  emitToast();
  clearTimeout(timer);
  timer = setTimeout(() => {
    message = '';
    emitToast();
  }, 2500);
};
const subscribeToast = (f: () => void) => {
  toastSubs.add(f);
  return () => {
    toastSubs.delete(f);
  };
};
export const useToast = (): string => useSyncExternalStore(subscribeToast, () => message);

// Painéis laterais (recolhíveis no celular)
let panelOpen = true;
const panelSubs = new Set<() => void>();
export const togglePanel = (): void => {
  panelOpen = !panelOpen;
  panelSubs.forEach((f) => f());
};
const subscribePanel = (f: () => void) => {
  panelSubs.add(f);
  return () => {
    panelSubs.delete(f);
  };
};
export const usePanelOpen = (): boolean => useSyncExternalStore(subscribePanel, () => panelOpen);
