import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../src/app/(pages)/home/atlas/atlas-workspace.tsx", import.meta.url), "utf8");
const modelSource = await readFile(new URL("../src/app/(pages)/home/atlas/atlas-model.ts", import.meta.url), "utf8");
const compiledModel = ts.transpileModule(modelSource, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { removeAtlasNodes } = await import(`data:text/javascript;base64,${Buffer.from(compiledModel).toString("base64")}`);
const ast = ts.createSourceFile("workspace.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const attributes = new Map();
function visit(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(ast) === "deleteElements")
    attributes.set("deleteElements", node.initializer.getText(ast));
  if (ts.isJsxAttribute(node) && ts.isJsxOpeningElement(node.parent.parent) && node.parent.parent.tagName.getText(ast) === "ReactFlow" && ["deleteKeyCode", "onBeforeDelete", "onDelete"].includes(node.name.getText(ast))) {
    attributes.set(node.name.getText(ast), node.initializer.expression.getText(ast));
  }
  ts.forEachChild(node, visit);
}
visit(ast);
function evaluate(name, scope) {
  assert.ok(attributes.has(name), `missing ${name}`);
  const compiled = ts.transpileModule(`const callback = ${attributes.get(name)};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  return Function(...Object.keys(scope), `${compiled}; return callback;`)(...Object.values(scope));
}

test("native deletion keys are enabled only when editing", () => {
  assert.deepEqual(evaluate("deleteKeyCode", { readOnly: false, saving: false }), ["Delete", "Backspace"]);
  assert.equal(evaluate("deleteKeyCode", { readOnly: true, saving: false }), null);
  assert.equal(evaluate("deleteKeyCode", { readOnly: false, saving: true }), null);
});

test("confirmed native deletion removes nodes and connected edges in one snapshot", () => {
  let next;
  let snapshots = 0;
  const scope = {
    readOnly: false, savingRef: { current: false }, newNodeRef: { current: null },
    removeAtlasNodes,
    graphRef: { current: { nodes: [{ id: "a" }, { id: "b" }, { id: "c" }], edges: [{ id: "ab", source: "a", target: "b" }, { id: "bc", source: "b", target: "c" }] } },
    change: graph => { next = graph; snapshots++; },
    setSelection: () => {}, setSelectedNodeIds: () => {}, setSelectedEdgeIds: () => {},
  };
  const deletion = { nodes: [{ id: "a" }], edges: [{ id: "ab" }] };
  const deleteElements = evaluate("deleteElements", scope);
  evaluate("onDelete", { ...scope, deleteElements })(deletion);
  assert.deepEqual(next.nodes.map(node => node.id), ["b", "c"]);
  assert.deepEqual(next.edges.map(edge => edge.id), ["bc"]);
  assert.equal(snapshots, 1);
  scope.savingRef.current = true;
  deleteElements(deletion.nodes, deletion.edges);
  assert.equal(snapshots, 1);
});
