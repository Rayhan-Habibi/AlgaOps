// Minimal ambient declarations for Node.js built-ins used exclusively by
// Playwright config (playwright.config.ts) and E2E specs (e2e/*.spec.ts).
// Keeps TypeScript IDE diagnostics zero-error without modifying package.json.

declare const process: {
  readonly env: Record<string, string | undefined>;
  readonly platform: string;
};

declare module "node:path" {
  export function join(...paths: string[]): string;
  export function resolve(...paths: string[]): string;
  export function dirname(p: string): string;
  export function basename(p: string, suffix?: string): string;
  const _path: {
    join: typeof join;
    resolve: typeof resolve;
    dirname: typeof dirname;
    basename: typeof basename;
  };
  export default _path;
}

declare module "node:url" {
  export function fileURLToPath(url: string | URL): string;
}

declare module "node:fs" {
  export function mkdtempSync(prefix: string): string;
  export function readFileSync(path: string, encoding: "utf8" | "utf-8"): string;
  export function readFileSync(path: string): Uint8Array;
  export function writeFileSync(
    path: string,
    data: string | Uint8Array,
    encoding?: "utf8" | "utf-8",
  ): void;
  export function existsSync(path: string): boolean;
}

declare module "node:os" {
  export function tmpdir(): string;
}

declare module "node:child_process" {
  export interface ExecFileSyncOptions {
    encoding?: "utf8" | "utf-8";
    cwd?: string;
    env?: Record<string, string | undefined>;
    stdio?: unknown;
  }
  export function execFileSync(
    file: string,
    args?: readonly string[],
    options?: ExecFileSyncOptions,
  ): string;
}
