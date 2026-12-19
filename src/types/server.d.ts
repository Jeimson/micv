declare module "*/server/app.mjs" {
  import type { IncomingMessage, Server, ServerResponse } from "node:http";

  export interface ApiHandlerOptions {
    dataFile?: string;
    publicDir?: string;
  }

  export type ApiHandler = (
    req: IncomingMessage,
    res: ServerResponse,
  ) => void | Promise<void>;

  export function createApiHandler(options?: ApiHandlerOptions): ApiHandler;

  export function createAuthHandler(options?: ApiHandlerOptions): ApiHandler;

  export function createAppServer(options?: ApiHandlerOptions): Server;
}
