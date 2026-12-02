export const resumeContent = "mx-auto w-full px-7 md:w-[78%] md:max-w-300 md:px-0";

export type ResumeProject = {
  slug: string;
  title: string;
  meta: string;
  color: string;
  ink: string;
  brief: string;
  role: string;
  stack: string;
  context: string;
  flow: string[];
  paragraphs: [string, string][];
  result: string;
  /** [src, width, height, bg] */
  preview: [string, number, number, string];
};

export const resumeProfile = {
  name: "Claire",
  role: "AI 产品前端",
  phone: "15827566085",
  displayPhone: "+86 158 2756 6085",
  description: "6 年以上前端开发经验，参与 FineBI 与九数云开发；实践 AI 工具调用、图像生成，并设计维护 Codex Skills 研发工作流。",
};

export const resumeProjects: ResumeProject[] = [
  {
    slug: "storage",
    title: "Storage AI",
    meta: "个人项目 / 库存助手与知识管理",
    color: "#d7dad2",
    ink: "#272d26",
    brief: "接入大模型工具调用与图像生成，开发知识画布和 Codex 自动化日报。",
    role: "AI 助手、知识画布与 Codex 日报开发",
    stack: "React / TypeScript / DeepSeek / 阿里万相 / Supabase / React Flow / Web Worker / d3-force",
    context: "Storage 是个人库存与知识管理项目：库存助手支持自然语言查询和穿搭效果图生成，知识画布用于组织信息，Codex 日报展示自动化整理的会话数据。",
    flow: ["自然语言查询", "大模型工具调用", "结构化结果"],
    paragraphs: [
      ["自然语言与工具调用", "接入 DeepSeek 工具调用，支持基于当前用户库存的自然语言查询、分类汇总和缺失信息检查；在前端展示结构化结果与后续操作建议。"],
      ["穿搭效果图生成", "接入阿里万相，结合文字提示和库存图片生成穿搭效果图；用户明确提出生成图片时，通过工具调用触发生成。"],
      ["可编辑的知识画布", "基于 React Flow 实现知识画布，支持节点、连线及富文本编辑和图谱保存。"],
      ["将布局计算移出主线程", "使用 Web Worker 执行 d3-force 自动布局，将图谱布局计算移出主线程。"],
      ["Codex 日报与数据展示", "通过 Codex 自动化任务整理和分析本地会话材料，将会话记录与日报总结写入 Supabase；页面读取数据库，展示任务数、Token 用量、仓库占比、趋势和会话记录，并支持按日期、仓库及关键词查找。"],
    ],
    result: "已实现库存自然语言查询和穿搭效果图生成、知识画布编辑与自动布局，以及 Codex 日报数据的整理、入库和展示；库存助手供本人使用，Codex 日报用于日常查看。",
    preview: ["/resume/codex-daily-fullscreen.png", 1560, 1020, "#1c1d20"],
  },
  {
    slug: "cloud",
    title: "九数云",
    meta: "工作项目 / 2023.03 — 至今",
    color: "#455ce9",
    ink: "#ffffff",
    brief: "长期负责自动化模块，处理多平台通知、字段映射与配置恢复。",
    role: "自动化模块；独立交付字段设置与行列转换前端",
    stack: "React / TypeScript / Zustand / 编辑器扩展",
    context: "九数云是在线数据分析产品，支持数据准备、分析表配置、仪表板搭建及自动通知、数据回填。我长期负责自动化模块，并参与字段设置、仪表板迁移、筛选与样式等功能开发。",
    flow: ["触发条件", "执行动作", "通知 / 回填"],
    paragraphs: [
      ["多平台通知与配置恢复", "参与多平台通知编辑器开发，适配钉钉、企业微信和飞书的富文本与 Markdown 差异，处理字号、受限颜色、链接及动态字段的转换；在前端暂存各通知方式与消息类型的配置，切回时恢复已填写内容。"],
      ["字段映射与异常反馈", "对接飞书、简道云回填，维护来源字段与目标字段的映射。目标字段删除后，展示并支持清理失效匹配；将权限不足、循环回填等校验结果反馈到配置界面。"],
      ["字段操作整合", "独立完成字段设置的前端方案、开发和联调，将字段改名、类型转换和位置调整整合到同一步骤。配合产品从 FineUI 向 React 演进，在前端维护旧名称与新名称的映射并传给后端，由后端处理后续字段引用。"],
      ["多实例状态隔离", "针对同一页面同时编辑同一张表不同步骤字段的场景，沿用项目已有的 Zustand，将 Store 改为按实例创建，通过 Context 传递，使各步骤的字段数据与编辑状态独立管理。"],
      ["配置改版与仪表板迁移", "独立完成行列转换改版的前端方案、开发和联调，补充字段批量选择与互斥校验。参与 FVS 接入及仪表板 1.0 转 2.0，转换组件布局、Tab 父子层级、筛选绑定和主题配色。"],
    ],
    result: "字段设置和行列转换改版均已上线使用。独立完成两项功能的前端方案、开发与联调，并参与自动化配置和仪表板迁移等功能交付。",
    preview: ["/resume/jiushuyun-official.webp", 468, 421, "#e9ebef"],
  },
  {
    slug: "finebi",
    title: "FineBI",
    meta: "工作项目 / 2020.07 — 2023.03",
    color: "#e0dcd5",
    ink: "#363431",
    brief: "参与过滤条件、控件联动和样式配置开发，并参与 TypeScript 迁移。",
    role: "前端功能开发与类型迁移",
    stack: "JavaScript / TypeScript / TSX / 配置交互",
    context: "FineBI 是企业级自助式 BI 产品，支持业务人员进行数据分析与可视化。我参与过滤条件、控件联动、自定义样式配置以及模块类型迁移。",
    flow: ["过滤与配置", "条件依赖", "界面更新"],
    paragraphs: [
      ["配置与控件联动", "开发过滤条件、控件联动和自定义样式配置，处理条件依赖及配置变化后的界面更新。"],
      ["TypeScript / TSX 迁移", "参与 JavaScript 模块向 TypeScript / TSX 迁移，补充类型定义和接口约束，并处理原有业务的兼容差异。"],
    ],
    result: "参与交付过滤、联动和样式配置功能，并在模块迁移过程中补充类型定义、接口约束和兼容处理。",
    preview: ["/resume/finebi-official.png", 1252, 1063, "#ffffff"],
  },
  {
    slug: "workflow",
    title: "Codex Skills",
    meta: "个人项目 / AI 研发工作流",
    color: "#d6e1dc",
    ink: "#23352e",
    brief: "设计和维护需求读取、源码审查与缺陷修复等 Codex Skills 工作流。",
    role: "Skill 工作流设计、适配与维护",
    stack: "Codex Skills / MCP / Python / JavaScript / Figma / 飞书",
    context: "针对需求资料分散、源码审查需要追溯依据及国际化维护容易误判等问题，将任务路由、资料读取、检查步骤和交付边界整理为可复用的 Skills；结合现有方法进行本地适配，并维护配套脚本。",
    flow: ["识别任务与来源", "读取证据并检查", "输出结果与边界"],
    paragraphs: [
      ["多来源需求读取", "维护 claire-require，根据任务类型路由读取流程；通过 MCP 读取飞书和 Figma 资料，区分需求原文、已确认规则与待确认项，并记录未读取来源。"],
      ["需求与源码对照", "维护 claire-test，将需求规则与代码路径对应，检查边界和调用关系，输出问题依据与修改方案；审查默认只读，页面测试需明确指定。"],
      ["bugfix 工作流与人工确认", "设计并在日常工作中使用 bugfix，将工单读取、历史问题检索、源码分析、修复验证和提交交付分阶段组织。修改前说明原因、方案与范围并确认方向；提交、发布评论等动作分别受授权控制，使 AI 执行步骤与人工决策边界对应。"],
      ["按 Bug 隔离代码变更", "结合 Change Groups，以完整差异块按 Bug 归组。每批修改后核对实际差异与分组内容，保留工作区中其他未提交改动；插件界面不可用时通过 JSON 文档协议归组，让 AI 和编辑器使用同一份分组信息。"],
      ["验证与交付核验", "将修复验证和交付核验作为独立步骤：提交交付时在临时工作树中使用独立分支，仅提交对应 Bug 的变更；检查 PR 的源与目标、远端提交及审核人，确认后再清理原工作区对应变更。交付失败时保留变更与分组，便于继续处理。"],
      ["国际化静态检查", "维护 i18n-helper：从源码解析国际化调用的静态参数，识别未使用及同值 key 并生成报告；替换完整字符串后复扫，再清理确认不再使用的多语言 key。"],
      ["Codex 会话时间线", "维护 codex-session-timeline，按上海时间筛选本地会话及 token_count 事件，生成会话摘要和 HTML 时间线；对缺失用量明确标记，避免将部分数据当作完整统计。"],
    ],
    result: "形成需求读取、源码对照、缺陷修复、国际化检查与会话数据整理的可复用工作流；工具输出保留证据来源、未确认项及人工复核边界。",
    preview: ["/resume/codex-skills-cover-v2.png", 1254, 1254, "#202832"],
  },
  {
    slug: "extensions",
    title: "Developer Extensions",
    meta: "个人项目 / 浏览器与编辑器扩展",
    color: "#dbe3ef",
    ink: "#24324a",
    brief: "从实际研发与协作需求出发，设计并开发浏览器及编辑器扩展。",
    role: "产品设计、AI 辅助开发与测试",
    stack: "Chrome Extension / Chrome DevTools Protocol / VS Code Extension / JavaScript",
    context: "chrome-plugin 仓库由多位贡献者共同维护。我从零设计、使用 AI 辅助开发并测试以下五个工具，覆盖接口调试、国际化检索、页面样式查看和代码变更整理等场景。",
    flow: ["开发场景", "扩展工具", "辅助操作"],
    paragraphs: [
      ["接口调试：API Rewriter", "从零设计接口调试工具，通过 Chrome DevTools Protocol 记录和拦截当前标签页的 Fetch/XHR JSON 请求，支持编辑请求或响应 Body，保存字段规则和请求模板。本人及测试朋友参与测试。"],
      ["国际化检索：I18n Search Helper", "针对查找中文文案时需要先找国际化 key、再搜索代码的问题，设计 VS Code 扩展：输入中文即可查找 zh_CN.json 中对应的 key，并在当前文件或项目中搜索。"],
      ["JSY Tools｜Chrome", "针对九数云研发、测试中项目切换和企业搜索等需求，设计浏览器扩展提供快捷入口，还包含 Excel 快捷上传、最近操作和表格预览等功能。部分功能仍待真实登录页面验证。"],
      ["Style Inspector｜Chrome", "为视觉设计师查看已有页面样式而设计，支持点击或框选元素，标注其间距、尺寸、字体和颜色。"],
      ["Change Groups｜VS Code", "针对 AI 产生的代码变更涉及多个 Bug、难以分类查看的问题，设计变更分组工具，支持将未提交的变更按任务人工归组，并查看分组差异。"],
      ["任务跳转与工作区整理", "Feishu Task Jumper 和 Task Link 支持按任务编号跳转飞书项目或 Jira；Group 支持页面分组和批量打开，Todo / Claire Todo 提供待办与提醒。"],
      ["Codex Quota｜桌面应用", "基于 Electron 展示 Codex 额度、重置时间和托盘入口，并支持主题切换。"],
    ],
    result: "从产品设计到 AI 辅助开发和测试，完成五个面向研发与协作场景的扩展工具，并参与维护其他辅助工具。",
    preview: ["/resume/extensions-cover.png", 1672, 941, "#eee7e6"],
  },
];

export const getResumeProject = (slug: string) => resumeProjects.find(p => p.slug === slug);

export function getResumeMedia(project: ResumeProject) {
  const isStorage = project.slug === "storage";
  return {
    gallerySrc: isStorage ? "/resume/codex-daily.png" : `/resume/gallery-${project.slug}-v2.png`,
    galleryAlt: isStorage ? "Storage 的 Codex 日报页面" : `${project.title} 概念插画`,
    galleryClass: isStorage ? "object-contain pb-16" : "object-cover",
    caseKind: isStorage ? "产品截图" : "概念封面",
    caseCaption: isStorage ? "Codex 日报" : "功能链路示意 · 非产品截图",
    caseSrc: isStorage ? "/resume/codex-daily-fullscreen.png" : `/resume/gallery-${project.slug}-v2.png`,
    caseAlt: isStorage ? "Storage 的 Codex 日报页面，展示任务、Token 趋势和仓库占比" : `${project.title} 功能概念插画`,
    caseWidth: isStorage ? 1560 : 1672,
    caseHeight: isStorage ? 1020 : 941,
  };
}
