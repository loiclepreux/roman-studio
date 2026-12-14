import { contextBridge, ipcRenderer } from 'electron';

/**
 * Preload minimal (REQ-FUN-007.02) : une seule méthode exposée, figée.
 * Aucune API Node.js ni Electron n'est transmise à la fenêtre.
 */
const api = Object.freeze({
  invoke(command: string, request: unknown): Promise<unknown> {
    return ipcRenderer.invoke('rs:invoke', command, request);
  },
});

contextBridge.exposeInMainWorld('romanStudio', api);
