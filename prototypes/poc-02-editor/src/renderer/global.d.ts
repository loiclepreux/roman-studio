export {};

declare global {
  interface Window {
    romanStudio: Readonly<{
      name: string;
      version: string;
      mode: string;
    }>;
  }
}
