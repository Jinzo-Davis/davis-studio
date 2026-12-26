export interface ModuleCdr { HEAPU8: Uint8Array; _malloc(n: number): number; _free(p: number): void; _docCdr(p: number, n: number): number; /** Ảnh thứ i của lần đọc gần nhất. */ _anhCdr(i: number): number; _coAnhCdr(i: number): number; _boAnhCdr(): void; UTF8ToString(p: number): string }
export default function tao(o?: { wasmBinary?: ArrayBuffer | Uint8Array }): Promise<ModuleCdr>;
