import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../src/app/(pages)/home/atlas/atlas-model.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const model = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

function fixture() {
  return {
    version: 1,
    categories: [{ id: "first", name: "原分类", color: "#123456" }, { id: "second", name: "新分类", color: "#abcdef" }],
    viewport: { x: 20, y: 40, zoom: 0.8 },
    nodes: ["A", "B", "C", "D", "X", "U", "V", "Z"].map((id, index) => ({
      id, title: id, categoryId: "first", tags: ["原标签", "保留"], fixed: false,
      position: { x: index * 50, y: index * 20 }, body: { type: "doc", content: [{ type: "paragraph" }] }, description: "",
    })),
    edges: [
      { id: "ab", source: "A", target: "B", directed: true, label: "" },
      { id: "bc", source: "B", target: "C", directed: true, label: "" },
      { id: "cd", source: "C", target: "D", directed: true, label: "" },
      { id: "xc", source: "X", target: "C", directed: true, label: "" },
      { id: "au", source: "A", target: "U", directed: false, label: "普通关联" },
      { id: "uv", source: "U", target: "V", directed: true, label: "" },
    ],
  };
}

test("collapsed state is optional for old graphs but rejects nonboolean saved values", () => {
  const graph = fixture();
  model.validateGraph(graph);
  graph.nodes[0].collapsed = true;
  model.validateGraph(JSON.parse(JSON.stringify(graph)));
  for (const value of ["true", 1, null, {}, []]) {
    graph.nodes[0].collapsed = value;
    assert.throws(() => model.validateGraph(graph), /节点/);
  }
});

test("branch scope follows outgoing directed edges, includes hidden/shared descendants and deduplicates roots", () => {
  assert.equal(typeof model.atlasBranchNodeIds, "function");
  const graph = fixture();
  graph.nodes[0].collapsed = true;
  assert.deepEqual([...model.atlasBranchNodeIds(graph, ["A", "B", "A", "missing"])].sort(), ["A", "B", "C", "D"]);
  assert.deepEqual([...model.atlasBranchNodeIds(graph, ["C"])].sort(), ["C", "D"]);
  assert.deepEqual([...model.atlasBranchNodeIds(graph, ["A", "X"])].sort(), ["A", "B", "C", "D", "X"]);
  assert.deepEqual([...model.atlasBranchNodeIds(graph, ["Z"])], ["Z"]);
});

test("collapse hides shared descendants even when another visible branch references them", () => {
  assert.equal(typeof model.atlasHiddenNodeIds, "function");
  const graph = fixture();
  assert.equal(model.atlasHiddenNodeIds(graph).size, 0);
  graph.nodes[0].collapsed = true;
  assert.deepEqual([...model.atlasHiddenNodeIds(graph)].sort(), ["B", "C", "D"]);
  assert.equal(model.atlasHiddenNodeIds(graph).has("X"), false);
});

test("reopening a parent retains a nested child's collapsed state and original positions", () => {
  assert.equal(typeof model.setAtlasNodeCollapsed, "function");
  const graph = fixture();
  const nested = model.setAtlasNodeCollapsed(graph, "B", true);
  const closed = model.setAtlasNodeCollapsed(nested, "A", true);
  assert.deepEqual([...model.atlasHiddenNodeIds(closed)].sort(), ["B", "C", "D"]);
  const reopened = model.setAtlasNodeCollapsed(closed, "A", false);
  assert.equal(reopened.nodes.find(node => node.id === "B").collapsed, true);
  assert.deepEqual([...model.atlasHiddenNodeIds(reopened)].sort(), ["C", "D"]);
  assert.deepEqual(reopened.nodes.map(node => node.position), graph.nodes.map(node => node.position));
  assert.equal(graph.nodes[0].collapsed, undefined);
  assert.equal(model.setAtlasNodeCollapsed(reopened, "A", false), reopened);
  const restored = JSON.parse(JSON.stringify(reopened));
  model.validateGraph(restored);
  assert.deepEqual([...model.atlasHiddenNodeIds(restored)].sort(), ["C", "D"]);
});

test("cycles terminate and a collapsed root is not hidden by its own cycle", () => {
  assert.equal(typeof model.atlasBranchNodeIds, "function");
  const graph = fixture();
  graph.edges.push({ id: "ca", source: "C", target: "A", directed: true, label: "" });
  graph.nodes[0].collapsed = true;
  assert.deepEqual([...model.atlasBranchNodeIds(graph, ["A"])].sort(), ["A", "B", "C", "D"]);
  assert.deepEqual([...model.atlasHiddenNodeIds(graph)].sort(), ["B", "C", "D"]);
});

test("a folded cycle keeps one usable entry unless an outside folded ancestor intentionally hides it", () => {
  const graph = fixture();
  graph.edges.push({ id: "ca", source: "C", target: "A", directed: true, label: "" });
  graph.nodes[0].collapsed = true;
  graph.nodes[1].collapsed = true;
  assert.deepEqual([...model.atlasHiddenNodeIds(graph)].sort(), ["B", "C", "D"]);
  graph.nodes.find(node => node.id === "X").collapsed = true;
  assert.deepEqual([...model.atlasHiddenNodeIds(graph)].sort(), ["A", "B", "C", "D"]);
});

test("fold visibility matches directed reachability across every three-node topology and collapse combination", () => {
  const graph = fixture();
  graph.nodes = graph.nodes.slice(0, 3);
  const pairs = graph.nodes.flatMap((source, from) => graph.nodes.flatMap((target, to) => from === to ? [] : [[from, to, source.id, target.id]]));
  for (let edgesMask = 0; edgesMask < 64; edgesMask++) {
    graph.edges = pairs.filter((_, index) => edgesMask & (1 << index)).map(([from, to, source, target]) => ({ id: `${from}-${to}`, source, target, directed: true, label: "" }));
    const reach = graph.nodes.map((_, from) => graph.nodes.map((_, to) => from === to || graph.edges.some(edge => edge.source === graph.nodes[from].id && edge.target === graph.nodes[to].id)));
    for (let middle = 0; middle < 3; middle++)
      for (let from = 0; from < 3; from++)
        for (let to = 0; to < 3; to++) reach[from][to] ||= reach[from][middle] && reach[middle][to];
    for (let collapseMask = 0; collapseMask < 8; collapseMask++) {
      const roots = [0, 1, 2].filter(index => collapseMask & (1 << index));
      graph.nodes.forEach((node, index) => { node.collapsed = roots.includes(index); });
      const expected = new Set([0, 1, 2].filter(index => roots.some(root => root !== index && reach[root][index])));
      for (const root of roots) {
        if (roots.some(ancestor => reach[ancestor][root] && !reach[root][ancestor])) continue;
        const cycle = roots.filter(other => reach[root][other] && reach[other][root]);
        if (cycle.every(other => expected.has(other))) expected.delete(root);
      }
      assert.deepEqual([...model.atlasHiddenNodeIds(graph)].sort(), [...expected].map(index => graph.nodes[index].id).sort(), `edges=${edgesMask}, collapsed=${collapseMask}`);
    }
  }
});

test("batch category edits include all descendants once and preserve unrelated nodes and the prior snapshot", () => {
  assert.equal(typeof model.batchUpdateAtlasNodes, "function");
  const graph = fixture();
  const before = structuredClone(graph);
  const next = model.batchUpdateAtlasNodes(graph, ["A", "B"], { type: "category", categoryId: "second" });
  assert.deepEqual(graph, before);
  assert.deepEqual(next.nodes.filter(node => node.categoryId === "second").map(node => node.id), ["A", "B", "C", "D"]);
  assert.equal(next.nodes[4], graph.nodes[4]);
  assert.equal(next.edges, graph.edges);
  assert.equal(model.batchUpdateAtlasNodes(next, ["A"], { type: "category", categoryId: "second" }), next);
  assert.throws(() => model.batchUpdateAtlasNodes(graph, ["A"], { type: "category", categoryId: "missing" }), /分类/);
});

test("batch tags add and remove exact tags without overwriting other tags or producing duplicates", () => {
  assert.equal(typeof model.batchUpdateAtlasNodes, "function");
  const graph = fixture();
  const added = model.batchUpdateAtlasNodes(graph, ["A"], { type: "tags", mode: "add", tags: [" 新标签 ", "原标签", "新标签"] });
  assert.deepEqual(added.nodes[0].tags, ["原标签", "保留", "新标签"]);
  assert.deepEqual(added.nodes[3].tags, ["原标签", "保留", "新标签"]);
  assert.deepEqual(added.nodes[4].tags, ["原标签", "保留"]);
  assert.equal(model.batchUpdateAtlasNodes(added, ["A"], { type: "tags", mode: "add", tags: ["新标签"] }), added);
  const removed = model.batchUpdateAtlasNodes(added, ["A"], { type: "tags", mode: "remove", tags: ["原标签"] });
  assert.deepEqual(removed.nodes[0].tags, ["保留", "新标签"]);
  assert.deepEqual(removed.nodes[4].tags, ["原标签", "保留"]);
  assert.equal(model.batchUpdateAtlasNodes(removed, ["A"], { type: "tags", mode: "remove", tags: ["不存在"] }), removed);
});

test("invalid or overflowing batch tags fail atomically without mutating any node", () => {
  assert.equal(typeof model.batchUpdateAtlasNodes, "function");
  const graph = fixture();
  graph.nodes[2].tags = Array.from({ length: 100 }, (_, index) => `tag-${index}`);
  const before = structuredClone(graph);
  assert.throws(() => model.batchUpdateAtlasNodes(graph, ["A"], { type: "tags", mode: "add", tags: ["新标签"] }), /100/);
  assert.throws(() => model.batchUpdateAtlasNodes(graph, ["A"], { type: "tags", mode: "add", tags: ["a".repeat(101)] }), /标签/);
  assert.deepEqual(graph, before);
});

test("branch deletion removes shared descendants and all incident edges in one immutable result", () => {
  assert.equal(typeof model.removeAtlasNodes, "function");
  const graph = fixture();
  graph.nodes[0].collapsed = true;
  const before = structuredClone(graph);
  const next = model.removeAtlasNodes(graph, ["A", "B"]);
  assert.deepEqual(next.nodes.map(node => node.id), ["X", "U", "V", "Z"]);
  assert.deepEqual(next.edges.map(edge => edge.id), ["uv"]);
  assert.deepEqual(graph, before);
  assert.equal(next.nodes[0], graph.nodes[4]);
  assert.equal(model.removeAtlasNodes(graph, ["missing"]), graph);
  const edgeOnly = model.removeAtlasNodes(graph, [], ["uv"]);
  assert.equal(edgeOnly.nodes, graph.nodes);
  assert.equal(edgeOnly.edges.some(edge => edge.id === "uv"), false);
  model.validateGraph(next);
});

test("long directed chains are traversed iteratively without dropping descendants", () => {
  assert.equal(typeof model.atlasBranchNodeIds, "function");
  const graph = fixture();
  const template = graph.nodes[0];
  graph.nodes = Array.from({ length: 3000 }, (_, index) => ({ ...template, id: `node-${index}` }));
  graph.edges = graph.nodes.slice(1).map((node, index) => ({ id: `edge-${index}`, source: `node-${index}`, target: node.id, directed: true, label: "" }));
  const ids = model.atlasBranchNodeIds(graph, ["node-0"]);
  assert.equal(ids.size, 3000);
  assert.equal(ids.has("node-2999"), true);
});

test("fold visibility visits adjacency a bounded number of times at the supported graph limit", () => {
  let adjacencyReads = 0;
  class CountedMap extends Map {
    get(key) { adjacencyReads++; return super.get(key); }
  }
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const loaded = { exports: {} };
  Function("Map", "module", "exports", output)(CountedMap, loaded, loaded.exports);
  const graph = fixture();
  graph.nodes = Array.from({ length: 3000 }, (_, index) => ({ ...graph.nodes[0], id: `node-${index}`, collapsed: true }));
  graph.edges = Array.from({ length: 20000 }, (_, index) => ({
    id: `edge-${index}`, source: `node-${index % 3000}`, target: `node-${(index % 3000 + 1 + Math.floor(index / 3000)) % 3000}`, directed: true, label: "",
  }));
  const hidden = loaded.exports.atlasHiddenNodeIds(graph);
  assert.equal(hidden.size, 2999);
  assert.equal(hidden.has("node-0"), false);
  assert.ok(adjacencyReads < 20 * (graph.nodes.length + graph.edges.length), `expected linear graph traversal, got ${adjacencyReads} adjacency reads`);
});
