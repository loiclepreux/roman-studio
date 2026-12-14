/** API exposée par le preload (REQ-FUN-007.02). */
interface RomanStudioApi {
  invoke(command: string, request: unknown): Promise<unknown>;
}

interface Window {
  readonly romanStudio: RomanStudioApi;
}
