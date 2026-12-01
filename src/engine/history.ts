import type {Project} from '../types/project';

/** Histórico de desfazer/refazer baseado em instantâneos JSON do projeto. */
export class History {
  private past: string[] = [];
  private future: string[] = [];

  constructor(private readonly limit = 80) {}

  /** Registra o estado atual antes de uma alteração (limpa o "refazer"). */
  push(p: Project): void {
    this.past.push(JSON.stringify(p));
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }

  /** Devolve o estado anterior (ou null) e guarda o atual para refazer. */
  undo(current: Project): Project | null {
    const s = this.past.pop();
    if (s === undefined) return null;
    this.future.push(JSON.stringify(current));
    return JSON.parse(s) as Project;
  }

  redo(current: Project): Project | null {
    const s = this.future.pop();
    if (s === undefined) return null;
    this.past.push(JSON.stringify(current));
    return JSON.parse(s) as Project;
  }

  get canUndo(): boolean {
    return this.past.length > 0;
  }
  get canRedo(): boolean {
    return this.future.length > 0;
  }
}
