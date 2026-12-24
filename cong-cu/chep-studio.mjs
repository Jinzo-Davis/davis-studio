// Chép nguyên studio/ vào dist/ để Vercel phục vụ Studio ở gốc, DS File ở /ds-file.
import { cpSync } from 'node:fs';
cpSync(new URL('../studio', import.meta.url), new URL('../dist', import.meta.url), { recursive: true });
