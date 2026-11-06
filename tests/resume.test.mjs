import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const root = new URL("../src/app/(share)/resume/", import.meta.url);
const read = (name) => readFile(new URL(name, root), "utf8");
async function load(name) {
  const source = await read(name);
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
}

test("public resume resolves the approved projects", async () => {
  const { resumeProjects, getResumeProject, resumeProfile, resumeShareUrl } = await load("resume-data.ts");
  assert.deepEqual(resumeProjects.map(p => p.slug), ["storage", "cloud", "finebi", "workflow", "extensions"]);
  for (const p of resumeProjects) {
    assert.equal(getResumeProject(p.slug), p);
    assert.ok(p.context && p.role && p.result && p.paragraphs.length >= 2);
  }
  for (const slug of ["review", "missing", "__proto__", "constructor", "../home"]) assert.equal(getResumeProject(slug), undefined);
  assert.equal(resumeProfile.name, "Claire");
  assert.equal(resumeProfile.phone, "15827566085");
  assert.equal(resumeShareUrl("https://storage.example"), "https://storage.example/resume");
  assert.equal(resumeShareUrl("https://storage.example", "cloud"), "https://storage.example/resume/projects/cloud");
});

test("resume and project pages do not require a session or read private inventories", async () => {
  const pages = await Promise.all([read("page.tsx"), read("layout.tsx"), read("projects/[slug]/page.tsx")]);
  for (const source of pages) assert.doesNotMatch(source, /\bauth\(|supabase|renderHomePage|\/login/);
  assert.match(pages[2], /notFound\(\)/);
  const home = await readFile(new URL("../src/app/(pages)/home/page.tsx", import.meta.url), "utf8");
  assert.match(home, /redirect\("\/login"\)/);
});

test("resume scrolling has a single scrollport and no scroll event or React state hot path", async () => {
  const [shell, motion, styles] = await Promise.all([read("resume-shell.tsx"), read("resume-motion.ts"), read("resume-motion.less")]);
  assert.match(shell, /h-dvh[^"\n]*overflow-hidden/);
  assert.match(shell, /min-h-0[^"\n]*overflow-y-auto/);
  assert.match(shell, /scrollbarGutter: "stable"/);
  assert.doesNotMatch(motion, /scrollTop|scrollHeight|clientHeight|scrollY|getComputedStyle|onScroll|addEventListener\(["']scroll|useState|requestAnimationFrame/);
  assert.match(motion, /IntersectionObserver/);
  assert.match(motion, /\.disconnect\(\)/);
  assert.match(motion, /\.cancel\(\)/);
  assert.match(styles, /animation-timeline: --resume-hero/);
  assert.match(styles, /animation-timeline: --resume-footer/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
  assert.match(styles, /@view-transition/);
});

test("gallery initially exposes its first card and fits the daily report image", async () => {
  const [page, styles] = await Promise.all([read("page.tsx"), read("resume-motion.less")]);
  const track = page.match(/className="resume-gallery-track[^\"]*"/)?.[0];
  assert.ok(track);
  assert.doesNotMatch(track, /-ml-/);
  assert.match(styles, /@keyframes resume-gallery-shift\s*\{\s*from\s*\{\s*transform:\s*translateX\(0(?:px)?\)/);
  assert.match(styles, /animation-timeline:\s*--resume-gallery;\s*animation-range:\s*entry 100% contain 70%/);
  assert.match(page, /project\.slug === "storage" \? "object-contain pb-16" : "object-cover"/);
});

test("gallery travel reaches the last card for different container widths", async () => {
  const [page, styles] = await Promise.all([read("page.tsx"), read("resume-motion.less")]);
  assert.match(page, /aria-label="项目概念封面"[^>]*\[container-type:inline-size\]/);
  assert.match(styles, /to\s*\{\s*transform:\s*translateX\(min\(0px,\s*calc\(100cqw - 100%\)\)\)/);
});

test("sharing exposes a public URL and retains manual copy when the clipboard fails", async () => {
  const share = await read("resume-share.tsx");
  assert.match(share, /resumeShareUrl/);
  assert.match(share, /clipboard.writeText/);
  assert.match(share, /readOnly/);
  assert.match(share, /手动复制/);
  const entry = await readFile(new URL("../src/app/(pages)/home/home-view.tsx", import.meta.url), "utf8");
  assert.match(entry, /href="\/resume"/);
});

test("metal sculpture geometry is finite and inside its viewBox", async () => {
  const { createSculptureFaces } = await load("resume-sculpture-geometry.ts");
  const faces = createSculptureFaces();
  assert.equal(faces.length, 144 * 18);
  assert.ok(faces.every(face => Number.isFinite(face.depth)));
  for (const face of faces) {
    assert.doesNotMatch(face.path, /NaN|Infinity/);
    assert.ok(face.path.match(/-?\d+\.\d+/g).map(Number).every(n => Math.abs(n) < 400));
  }
});

test("external sculpture preserves the original geometry and shading", async () => {
  const { createSculptureFaces } = await load("resume-sculpture-geometry.ts");
  const svg = await readFile(new URL("../public/resume/sculpture.svg", import.meta.url), "utf8");
  const paths = [...svg.matchAll(/<path d="([^"]+)" fill="([^"]+)" stroke="([^"]+)" stroke-width=".55"\/>/g)];
  assert.deepEqual(paths.map(([, path, fill, stroke]) => ({ path, fill, stroke })),
    createSculptureFaces().map(({ path, fill }) => ({ path, fill, stroke: fill })));
  assert.match(svg, /viewBox="-400 -400 800 800"/);
  assert.match(svg, /<ellipse cx="0" cy="290" rx="255" ry="65"/);
  const component = await read("resume-sculpture.tsx");
  assert.match(component, /src="\/resume\/hero-ribbon-v2.png"/);
  assert.doesNotMatch(component, /createSculptureFaces|<path/);
});

test("project header keeps a visible return link on mobile", async () => {
  const header = await read("resume-header.tsx");
  const link = header.match(/<a\b[^>]*href=\{`\/resume#work-\$\{slug\}`\}[^>]*>/)?.[0];
  assert.ok(link);
  assert.doesNotMatch(link, /hidden/);
});

test("contact button has only absolute positioning and keeps its light link colors", async () => {
  const page = await read("page.tsx");
  const round = page.match(/const round = "([^"]+)"/)[1];
  const contact = page.match(/className=\{`\$\{round\} ([^`]+)`\}><span[^>]*>联系 Claire/)[1];
  const positions = `${round} ${contact}`.split(/\s+/).filter(value => ["relative", "absolute", "fixed", "static", "sticky"].includes(value));
  assert.deepEqual(positions, ["absolute"]);
  assert.match(contact, /right-0.*md:right-\[6%\]/);
  assert.match(round, /text-white!/);
  assert.match(page, /className="[^"]*text-inherit![^"]*">\{resumeProfile.displayPhone\}/);
});

test("round links keep visible default backgrounds without conflicting shared colors", async () => {
  const page = await read("page.tsx");
  const round = page.match(/const round = "([^"]+)"/)[1];
  const experience = page.match(/className=\{`\$\{round\} ([^`]+)`\}><span[^>]*>我的经历/)[1];
  const contact = page.match(/className=\{`\$\{round\} ([^`]+)`\}><span[^>]*>联系 Claire/)[1];
  assert.match(experience, /(?:^|\s)bg-\[#1c1d20\]!(?:\s|$)/);
  assert.match(contact, /(?:^|\s)bg-\[#455ce9\]!(?:\s|$)/);
  assert.doesNotMatch(round, /(?:^|\s)bg-/);
  assert.match(round, /text-white!/);
  assert.match(round, /before:bg-\[#455ce9\]/);
  assert.match(round, /hover:before:translate-y-0/);
});
