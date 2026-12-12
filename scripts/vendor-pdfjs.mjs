// Copies the parts of pdfjs-dist the phone needs at run time into
// public/vendor/pdfjs/: the worker, the image decoders for scanned PDFs (JPEG
// 2000, JBIG2; they run inside the worker, which src/proxy.ts leaves without
// the page's Content-Security-Policy), the character maps, and the standard
// fonts that PDFs often use without embedding (Helvetica, Times). Run after upgrading
// pdfjs-dist: `node scripts/vendor-pdfjs.mjs`. A unit test checks the copy
// matches the installed version.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const from = "node_modules/pdfjs-dist";
const to = "public/vendor/pdfjs";
const { version } = JSON.parse(readFileSync(`${from}/package.json`, "utf8"));
rmSync(to, { recursive: true, force: true });
mkdirSync(`${to}/wasm`, { recursive: true });
cpSync(`${from}/legacy/build/pdf.worker.min.mjs`, `${to}/pdf.worker.min.mjs`);
// Everything except the JavaScript sandbox (quickjs): PDF scripts are never run.
for (const f of readdirSync(`${from}/wasm`)) if (!/quickjs/i.test(f)) cpSync(`${from}/wasm/${f}`, `${to}/wasm/${f}`);
cpSync(`${from}/cmaps`, `${to}/cmaps`, { recursive: true });
cpSync(`${from}/standard_fonts`, `${to}/standard_fonts`, { recursive: true });
cpSync(`${from}/LICENSE`, `${to}/LICENSE`);
writeFileSync(`${to}/VERSION`, `${version}\n`);
console.log(`pdfjs-dist ${version} copied to ${to}`);
