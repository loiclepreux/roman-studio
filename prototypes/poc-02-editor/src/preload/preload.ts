import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld(
  'romanStudio',
  Object.freeze({
    name: 'Roman Studio',
    version: '0.1.0',
    mode: 'prototype',
  }),
);
