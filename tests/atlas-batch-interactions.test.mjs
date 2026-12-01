import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as antd from "antd";

const require = createRequire(import.meta.url);
const folder = new URL("../src/app/(pages)/home/atlas/", import.meta.url);
const workspace = await readFile(new URL("atlas-workspace.tsx", folder), "utf8");
const ast = ts.createSourceFile("workspace.tsx", workspace, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declarations = new Map();
function visit(node) {
  if (ts.isVariableDeclaration(node) && node.initializer) declarations.set(node.name.getText(ast), node.initializer);
  ts.forEachChild(node, visit);
}
visit(ast);
const modelSource = await readFile(new URL("atlas-model.ts", folder), "utf8");
const compiledModel = ts.transpileModule(modelSource, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const model = await import(`data:text/javascript;base64,${Buffer.from(compiledModel).toString("base64")}`);

function graphFixture() {
  const graph = model.createExampleGraph();
  graph.nodes = graph.nodes.slice(0, 4).map((node, index) => ({ ...node, id: ["A", "B", "C", "X"][index], title: ["A", "B", "C", "X"][index], tags: ["保留"] }));
  graph.edges = [
    { id: "ab", source: "A", target: "B", directed: true, label: "" },
    { id: "bc", source: "B", target: "C", directed: true, label: "" },
    { id: "xc", source: "X", target: "C", directed: true, label: "" },
  ];
  return graph;
}

function evaluate(expression, scope) {
  const compiled = ts.transpileModule(`const callback = ${expression};`, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText;
  return Function(...Object.keys(scope), `${compiled}; return callback;`)(...Object.values(scope));
}

function callback(name, scope) {
  const node = declarations.get(name);
  assert.ok(node, `${name} must connect the UI to graph operations`);
  const expression = ts.isCallExpression(node) ? node.arguments[0].getText(ast) : node.getText(ast);
  return evaluate(expression, scope);
}

function find(tree, predicate) {
  if (!React.isValidElement(tree)) return undefined;
  if (predicate(tree)) return tree;
  for (const child of React.Children.toArray(tree.props.children)) {
    const result = find(child, predicate);
    if (result) return result;
  }
}

async function toolbarHarness(props) {
  const source = await readFile(new URL("atlas-batch-toolbar.tsx", folder), "utf8").catch(() => "");
  assert.ok(source, "the selection toolbar must exist");
  const states = [];
  let cursor = 0;
  const loaded = { exports: {} };
  const code = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  Function("require", "module", "exports", code)(id => {
    if (id === "react") return { ...React, useState: initial => {
      const index = cursor++;
      if (!(index in states)) states[index] = initial;
      return [states[index], next => { states[index] = typeof next === "function" ? next(states[index]) : next; }];
    } };
    if (id === "./atlas-model") return model;
    return require(id);
  }, loaded, loaded.exports);
  return { render(next = props) { cursor = 0; return loaded.exports.AtlasBatchToolbar(next); } };
}

test("native group toolbar targets the selected IDs and announces the larger descendant scope", async () => {
  const graph = graphFixture();
  const props = { graph, nodeIds: ["A", "B"], visibleIds: new Set(["A", "X"]), disabled: false, onApply() {}, onDelete() {}, onClear() {} };
  const harness = await toolbarHarness(props);
  const tree = harness.render();
  const toolbar = find(tree, element => element.props.nodeId !== undefined);
  assert.deepEqual(toolbar.props.nodeId, ["A", "B"]);
  assert.equal(toolbar.props.isVisible, true);
  const markup = renderToStaticMarkup(toolbar.props.children);
  assert.match(markup, /选中[^<]*2/);
  assert.match(markup, /影响[^<]*3/);
  assert.match(markup, /不可见[^<]*2/);
});

test("batch category and tag dialogs apply one immutable update and preserve unrelated nodes", async () => {
  let graph = graphFixture();
  let snapshots = 0;
  const props = { graph, nodeIds: ["A"], visibleIds: new Set(["A", "B", "C", "X"]), disabled: false,
    onApply: (roots, action, expected) => {
      assert.equal(graph, expected);
      const next = model.batchUpdateAtlasNodes(graph, roots, action);
      if (next !== graph) { graph = next; snapshots++; }
    }, onDelete() {}, onClear() {},
  };
  const harness = await toolbarHarness(props);
  let tree = harness.render();
  find(tree, element => element.props["aria-label"] === "批量修改分类").props.onClick();
  tree = harness.render();
  find(tree, element => element.props["aria-label"] === "目标分类").props.onChange(graph.categories[1].id);
  tree = harness.render();
  find(tree, element => element.type === antd.Modal).props.onOk();
  assert.equal(snapshots, 1);
  assert.deepEqual(graph.nodes.slice(0, 3).map(node => node.categoryId), Array(3).fill(graph.categories[1].id));
  assert.equal(graph.nodes[3].categoryId, props.graph.nodes[3].categoryId);
  props.graph = graph;
  tree = harness.render();
  find(tree, element => element.props["aria-label"] === "批量修改标签").props.onClick();
  tree = harness.render();
  find(tree, element => element.props["aria-label"] === "批量标签").props.onChange(["新标签"]);
  tree = harness.render();
  find(tree, element => element.type === antd.Modal).props.onOk();
  assert.equal(snapshots, 2);
  assert.deepEqual(graph.nodes[2].tags, ["保留", "新标签"]);
  assert.deepEqual(graph.nodes[3].tags, ["保留"]);
  props.graph = graph;
  tree = harness.render();
  find(tree, element => element.props["aria-label"] === "批量修改标签").props.onClick();
  tree = harness.render();
  find(tree, element => element.props["aria-label"] === "批量标签").props.onChange(["保留"]);
  find(tree, element => element.props["aria-label"] === "标签操作方式").props.onChange("remove");
  tree = harness.render();
  find(tree, element => element.type === antd.Modal).props.onOk();
  assert.equal(snapshots, 3);
  assert.deepEqual(graph.nodes[2].tags, ["新标签"]);
  assert.deepEqual(graph.nodes[3].tags, ["保留"]);
});

test("a stale graph or saving state cannot silently apply a previously opened batch dialog", async () => {
  const graph = graphFixture();
  let changes = 0;
  const props = { graph, nodeIds: ["A"], visibleIds: new Set(["A"]), disabled: false, onApply() { changes++; }, onDelete() {}, onClear() {} };
  const harness = await toolbarHarness(props);
  find(harness.render(), element => element.props["aria-label"] === "批量修改分类").props.onClick();
  let tree = harness.render();
  find(tree, element => element.props["aria-label"] === "目标分类").props.onChange(graph.categories[1].id);
  tree = harness.render({ ...props, graph: { ...graph } });
  find(tree, element => element.type === antd.Modal).props.onOk();
  assert.equal(changes, 0);
  assert.match(renderToStaticMarkup(find(harness.render({ ...props, graph: { ...graph } }), element => element.type === antd.Modal).props.children), /图谱已变化/);
  tree = harness.render({ ...props, disabled: true });
  find(tree, element => element.type === antd.Modal).props.onOk();
  assert.equal(changes, 0);
});

test("desktop collapse is one draft snapshot; mobile collapse is view-only and saving blocks both", () => {
  const graph = graphFixture();
  const source = { current: graph };
  let nextGraph;
  let view = {};
  const scope = { graphRef: source, readOnly: false, savingRef: { current: false }, newNodeRef: { current: null },
    setViewCollapsed: update => { view = update(view); }, change: next => { nextGraph = next; }, setAtlasNodeCollapsed: model.setAtlasNodeCollapsed,
  };
  callback("toggleCollapse", scope)("A");
  assert.equal(nextGraph.nodes[0].collapsed, true);
  assert.equal(graph.nodes[0].collapsed, undefined);
  nextGraph = undefined;
  callback("toggleCollapse", { ...scope, readOnly: true })("A");
  assert.deepEqual(view, { A: true });
  assert.equal(nextGraph, undefined);
  scope.savingRef.current = true;
  callback("toggleCollapse", scope)("A");
  assert.equal(nextGraph, undefined);
});

test("native deletion confirmation includes hidden/shared descendants and cancellation preserves the graph", async () => {
  const graph = graphFixture();
  graph.nodes[0].collapsed = true;
  const flowNodes = graph.nodes.map(node => ({ id: node.id, data: {}, position: node.position }));
  let dialog;
  const scope = { graphRef: { current: graph }, readOnly: false, readOnlyRef: { current: false }, savingRef: { current: false }, newNodeRef: { current: null }, deletePending: { current: false },
    flowRef: { current: { getNodes: () => flowNodes, getEdges: () => graph.edges } }, modal: { confirm: config => { dialog = config; } },
    message: { warning() {} }, popupContainer: () => null, atlasBranchNodeIds: model.atlasBranchNodeIds, React,
  };
  const beforeDelete = callback("beforeDelete", scope);
  const cancelled = beforeDelete({ nodes: [flowNodes[0]], edges: [] });
  assert.match(String(dialog.title), /3/);
  assert.equal(await beforeDelete({ nodes: [flowNodes[0]], edges: [] }), false);
  dialog.onCancel();
  assert.equal(await cancelled, false);
  const accepted = beforeDelete({ nodes: [flowNodes[0]], edges: [] });
  dialog.onOk();
  const deletion = await accepted;
  assert.deepEqual(deletion.nodes.map(node => node.id), ["A", "B", "C"]);
  assert.deepEqual(deletion.edges.map(edge => edge.id), ["ab", "bc", "xc"]);
  assert.equal(graph.nodes.length, 4);
  scope.savingRef.current = true;
  assert.equal(await beforeDelete({ nodes: [flowNodes[0]], edges: [] }), false);
});

test("delete confirmation refuses a changed graph or a switch to read-only mode", async () => {
  const graph = graphFixture();
  const flowNodes = graph.nodes.map(node => ({ id: node.id, data: {}, position: node.position }));
  let dialog;
  const scope = { graphRef: { current: graph }, readOnly: false, readOnlyRef: { current: false }, savingRef: { current: false }, newNodeRef: { current: null }, deletePending: { current: false },
    flowRef: { current: { getNodes: () => flowNodes, getEdges: () => graph.edges } }, modal: { confirm: config => { dialog = config; } },
    message: { warning() {} }, popupContainer: () => null, atlasBranchNodeIds: model.atlasBranchNodeIds, React,
  };
  const beforeDelete = callback("beforeDelete", scope);
  const stale = beforeDelete({ nodes: [flowNodes[0]], edges: [] });
  scope.graphRef.current = { ...graph };
  dialog.onOk();
  assert.equal(await stale, false);
  const readOnly = beforeDelete({ nodes: [flowNodes[0]], edges: [] });
  scope.readOnlyRef.current = true;
  dialog.onOk();
  assert.equal(await readOnly, false);
  assert.equal(scope.graphRef.current.nodes.length, 4);
});

test("search temporarily reveals folded matches without overwriting saved collapse states", () => {
  const graph = graphFixture();
  graph.nodes[0].collapsed = true;
  const scope = { viewGraph: graph, query: "", searchGraph: model.searchGraph, atlasHiddenNodeIds: model.atlasHiddenNodeIds };
  assert.equal(callback("result", scope)().visible.has("B"), false);
  assert.equal(callback("result", { ...scope, query: "B" })().visible.has("B"), true);
  assert.equal(callback("result", scope)().visible.has("B"), false);
  assert.equal(graph.nodes[0].collapsed, true);
});

test("native selection synchronization drops hidden nodes and edges instead of reselecting them on reopen", () => {
  const { ReactFlowProvider, useStoreApi } = require("@xyflow/react");
  const graph = graphFixture();
  let nodeIds = new Set(["B"]);
  let edgeIds = new Set(["bc"]);
  let store;
  function Probe() { store = useStoreApi(); return null; }
  const flowNodes = graph.nodes.map(node => ({ id: node.id, position: node.position, data: {}, selected: nodeIds.has(node.id) }));
  renderToStaticMarkup(React.createElement(ReactFlowProvider, {
    initialNodes: flowNodes, initialEdges: graph.edges.map(edge => ({ ...edge, selected: edgeIds.has(edge.id) })),
  }, React.createElement(Probe)));
  const synchronize = callback("selectionChanged", {
    setSelection() {},
    setSelectedNodeIds: update => { nodeIds = update(nodeIds); },
    setSelectedEdgeIds: update => { edgeIds = update(edgeIds); },
  });
  const nativeSelection = () => ({
    nodes: store.getState().nodes.filter(node => node.selected),
    edges: store.getState().edges.filter(edge => edge.selected),
  });
  const originalNodes = nodeIds;
  const originalEdges = edgeIds;
  synchronize(nativeSelection());
  assert.equal(nodeIds, originalNodes, "unchanged native selection must not trigger another controlled render");
  assert.equal(edgeIds, originalEdges);
  const folded = model.setAtlasNodeCollapsed(graph, "A", true);
  const hidden = model.atlasHiddenNodeIds(folded);
  store.getState().setNodes(flowNodes.map(node => ({ ...node, hidden: hidden.has(node.id), selected: node.selected && !hidden.has(node.id) })));
  store.getState().setEdges(graph.edges.map(edge => ({ ...edge, hidden: hidden.has(edge.source) || hidden.has(edge.target), selected: false })));
  synchronize(nativeSelection());
  store.getState().unselectNodesAndEdges();
  synchronize(nativeSelection());
  assert.equal(nodeIds.size, 0);
  assert.equal(edgeIds.size, 0);
  const reopened = model.setAtlasNodeCollapsed(folded, "A", false);
  assert.equal(model.atlasHiddenNodeIds(reopened).has("B"), false);
  assert.equal(nodeIds.has("B"), false, "reopening must not resurrect an invisible selection");
  assert.equal(edgeIds.has("bc"), false);
});

test("applying a batch action uses one existing undo snapshot and refuses stale or saving drafts", () => {
  const graph = graphFixture();
  const history = { current: { undo: [], redo: [] } };
  const graphRef = { current: graph };
  const change = callback("change", { graphRef, history, setGraph() {}, setHistoryCount() {} });
  const scope = { graphRef, readOnly: false, savingRef: { current: false }, newNodeRef: { current: null }, batchUpdateAtlasNodes: model.batchUpdateAtlasNodes, change };
  const apply = callback("applyBatchUpdate", scope);
  apply(["A", "B"], { type: "category", categoryId: graph.categories[1].id }, graph);
  assert.equal(history.current.undo.length, 1);
  assert.equal(history.current.undo[0], graph);
  assert.equal(graphRef.current.nodes[2].categoryId, graph.categories[1].id);
  assert.throws(() => apply(["A"], { type: "category", categoryId: graph.categories[0].id }, graph), /图谱已变化/);
  scope.savingRef.current = true;
  assert.throws(() => apply(["A"], { type: "tags", mode: "add", tags: ["tag"] }, graphRef.current), /无法编辑/);
  assert.equal(history.current.undo.length, 1);
});

function knowledgeNode(scope = {}) {
  const icons = require("@ant-design/icons");
  return callback("KnowledgeNode", { React, useStore: () => false, Input: antd.Input, Tooltip: antd.Tooltip,
    NodeResizer: () => null, Handle: () => null, Position: require("@xyflow/react").Position,
    PlusOutlined: icons.PlusOutlined, MinusOutlined: icons.MinusOutlined, Button: antd.Button,
    canvasTextColor: model.canvasTextColor, ...scope,
  });
}

test("ordinary nodes display only their title inside the frame rather than below a dot", () => {
  const KnowledgeNode = knowledgeNode();
  const title = "Docker 镜像与容器的区别";
  const data = { title, color: "#ffffff", size: 40, dim: false, readOnly: false, fixed: true,
    hasChildren: false, editing: false, description: "不应展示的摘要", appearance: { labelMode: "all", glowStrength: 0 },
  };
  for (const [nodeStyle, backgroundColor, textColor] of [
    ["solid", "#ffffff", "#000000"],
    ["outline", "transparent", "var(--atlas-text)"],
    ["translucent", "color-mix(in srgb, #ffffff 16%, transparent)", "var(--atlas-text)"],
  ]) {
    const tree = KnowledgeNode({ id: "A", data: { ...data, appearance: { ...data.appearance, nodeStyle } }, selected: false });
    const frame = find(tree, element => element.type === "div" && element.props.style?.borderColor === data.color);
    assert.ok(frame, "a text node must have a visible frame");
    const frameMarkup = renderToStaticMarkup(frame);
    assert.ok(frameMarkup.includes(title), "the title belongs inside the frame, not in a separate caption");
    assert.doesNotMatch(frameMarkup, /rounded-full|不应展示的摘要| · 固定/);
    assert.equal(frame.props.style.width, undefined, "title frames must not retain the dot's fixed square dimensions");
    assert.equal(frame.props.style.height, undefined);
    assert.equal(frame.props.style.backgroundColor, backgroundColor);
    assert.equal(frame.props.style.color, textColor);
    const markup = renderToStaticMarkup(tree);
    assert.equal(markup.split(title).length - 1, 1, "do not duplicate the title below the frame");
  }
});

test("image nodes keep their image and caption while new text nodes retain inline naming", () => {
  const KnowledgeNode = knowledgeNode();
  const data = { title: "图片标题", image: "/atlas-example.svg", color: "#123456", size: 40, dim: false,
    readOnly: false, fixed: true, hasChildren: false, editing: false,
    appearance: { labelMode: "all", glowStrength: 0, nodeStyle: "solid" },
  };
  const imageTree = KnowledgeNode({ id: "A", data, selected: true });
  const image = find(imageTree, element => element.type === "img");
  assert.equal(image.props.src, "/atlas-example.svg");
  assert.equal(image.props.alt, "图片标题");
  assert.equal(image.props.style.borderColor, "#123456");
  assert.equal(find(imageTree, element => element.type === "span").props.children.join(""), "图片标题 · 固定");
  const names = [];
  const editTree = KnowledgeNode({ id: "new", data: { ...data, image: undefined, title: "", editing: true, finishCreate: title => names.push(title) }, selected: false });
  const input = find(editTree, element => element.type === antd.Input);
  assert.ok(input.props.autoFocus);
  input.props.onPressEnter({ currentTarget: { value: "新标题" } });
  input.props.onKeyDown({ key: "Escape", stopPropagation() {} });
  assert.deepEqual(names, ["新标题", ""]);
  assert.equal(find(editTree, element => element.type === "div" && element.props.style?.borderColor === data.color), undefined, "do not leave an empty dot or frame above the naming input");
});

test("title frames preserve adaptive label visibility and reveal the title when selected", () => {
  const KnowledgeNode = knowledgeNode({ useStore: selector => selector({ transform: [0, 0, 0.3] }) });
  const data = { title: "节点标题", color: "#123456", size: 40, dim: false, readOnly: true, fixed: false,
    hasChildren: false, editing: false, appearance: { labelMode: "adaptive", glowStrength: 0, nodeStyle: "outline" },
  };
  for (const image of [undefined, "/atlas-example.svg"]) {
    const tree = KnowledgeNode({ id: "A", data: { ...data, image }, selected: false });
    assert.equal(find(tree, element => element.type === "span").props.style.visibility, "hidden");
    const selected = KnowledgeNode({ id: "A", data: { ...data, image }, selected: true });
    assert.equal(find(selected, element => element.type === "span").props.style.visibility, "visible");
    const always = KnowledgeNode({ id: "A", data: { ...data, image, appearance: { ...data.appearance, labelMode: "all" } }, selected: false });
    assert.equal(find(always, element => element.type === "span").props.style.visibility, "visible");
  }
});

test("the actual node affordance toggles a branch without selecting or dragging the node", () => {
  const graphRef = { current: graphFixture() };
  const collapse = callback("toggleCollapse", { graphRef, savingRef: { current: false }, newNodeRef: { current: null }, readOnly: false,
    setViewCollapsed() {}, setAtlasNodeCollapsed: model.setAtlasNodeCollapsed, change: next => { graphRef.current = next; },
  });
  let button;
  const KnowledgeNode = knowledgeNode({
    Button: props => { button = props; return React.createElement(antd.Button, props); },
  });
  const data = { title: "A", color: "#123456", size: 40, dim: false, readOnly: false, fixed: false, appearance: { labelMode: "always", glowStrength: 0, nodeStyle: "solid" },
    hasChildren: true, collapsed: false, collapseDisabled: false, toggleCollapse: collapse,
  };
  const markup = renderToStaticMarkup(React.createElement(KnowledgeNode, { id: "A", data, selected: false }));
  assert.match(markup, /aria-expanded="true"/);
  let stopped = false;
  button.onClick({ stopPropagation() { stopped = true; } });
  assert.equal(stopped, true);
  assert.deepEqual([...model.atlasHiddenNodeIds(graphRef.current)].sort(), ["B", "C"]);
  const closed = renderToStaticMarkup(React.createElement(KnowledgeNode, { id: "A", data: { ...data, collapsed: true }, selected: false }));
  assert.match(closed, /aria-expanded="false"/);
  const leaf = renderToStaticMarkup(React.createElement(KnowledgeNode, { id: "C", data: { ...data, title: "C", hasChildren: false }, selected: false }));
  assert.doesNotMatch(leaf, /aria-expanded=/);
});

test("React Flow's real deletion pipeline accepts expanded hidden nodes and updates the draft once", async () => {
  const { ReactFlowProvider, useReactFlow, useStoreApi } = require("@xyflow/react");
  const graph = graphFixture();
  graph.nodes[0].collapsed = true;
  const hidden = model.atlasHiddenNodeIds(graph);
  const flowNodes = graph.nodes.map(node => ({ id: node.id, position: node.position, data: {}, hidden: hidden.has(node.id) }));
  let flow;
  let store;
  function Probe() { flow = useReactFlow(); store = useStoreApi(); return null; }
  renderToStaticMarkup(React.createElement(ReactFlowProvider, { initialNodes: flowNodes, initialEdges: graph.edges }, React.createElement(Probe)));
  const graphRef = { current: graph };
  let snapshots = 0;
  let dialog;
  const scope = { graphRef, readOnly: false, readOnlyRef: { current: false }, savingRef: { current: false }, newNodeRef: { current: null }, deletePending: { current: false },
    flowRef: { current: flow }, modal: { confirm: config => { dialog = config; } }, message: { warning() {} }, popupContainer: () => null,
    atlasBranchNodeIds: model.atlasBranchNodeIds, removeAtlasNodes: model.removeAtlasNodes, React,
    change: next => { graphRef.current = next; snapshots++; }, setSelection() {}, setSelectedNodeIds() {}, setSelectedEdgeIds() {},
  };
  const beforeDelete = callback("beforeDelete", scope);
  const deleteElements = callback("deleteElements", scope);
  store.setState({ onBeforeDelete: beforeDelete, onDelete: ({ nodes, edges }) => deleteElements(nodes, edges) });
  const pending = flow.deleteElements({ nodes: [{ id: "A" }] });
  assert.ok(dialog, "native deletion must request confirmation before it mutates state");
  assert.equal(snapshots, 0);
  dialog.onOk();
  const deleted = await pending;
  assert.deepEqual(deleted.deletedNodes.map(node => node.id), ["A", "B", "C"]);
  assert.deepEqual(graphRef.current.nodes.map(node => node.id), ["X"]);
  assert.deepEqual(graphRef.current.edges, []);
  assert.equal(snapshots, 1);
});
