/** Baixa um arquivo gerado no navegador. */
export const dl = (name: string, data: BlobPart, type: string): void => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], {type}));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
};
