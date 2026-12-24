export interface ModuleCdr { HEAPU8: Uint8Array; _malloc(n: number): number; _free(p: number): void; _docCdr(p: number, n: number): number; UTF8ToString(p: number): string }
export default function tao(o?: { wasmBinary?: ArrayBuffer | Uint8Array }): Promise<ModuleCdr>;
