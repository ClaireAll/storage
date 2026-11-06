import { mkdir, readFile, writeFile } from "node:fs/promises";
import ts from "typescript";

// Run with node scripts/generate-resume-sculpture.mjs after changing the geometry.
const source = await readFile(new URL("../src/app/(share)/resume/resume-sculpture-geometry.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { createSculptureFaces } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
const paths = createSculptureFaces().map(({ path, fill }) => `<path d="${path}" fill="${fill}" stroke="${fill}" stroke-width=".55"/>`).join("\n");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-400 -400 800 800">
<defs><radialGradient id="resume-shadow"><stop stop-color="#353b3f" stop-opacity=".35"/><stop offset="1" stop-color="#353b3f" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="0" cy="290" rx="255" ry="65" fill="url(#resume-shadow)"/>
${paths}
</svg>\n`;
const directory = new URL("../public/resume/", import.meta.url);
await mkdir(directory, { recursive: true });
await writeFile(new URL("sculpture.svg", directory), svg);
