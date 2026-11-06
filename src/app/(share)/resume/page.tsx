import { ArrowUpOutlined } from "./resume-icons";
import Image from "next/image";
import { resumeProfile, resumeProjects } from "./resume-data";
import { ResumeHeader } from "./resume-header";
import { ResumeSculpture } from "./resume-sculpture";
import { resumeContent } from "./resume-layout";

const eyebrow = "mb-8 block text-xs font-normal text-[#737479]";
const round = "group isolate grid size-30 shrink-0 place-items-center overflow-hidden rounded-full text-base leading-snug text-white! md:size-40 md:text-lg before:absolute before:inset-0 before:-z-1 before:translate-y-full before:rounded-full before:bg-[#455ce9] before:transition-transform before:duration-500 hover:before:translate-y-0 motion-reduce:before:transition-none";

export default function ResumePage() {
  return <div data-resume-home>
    <section id="home" data-resume-hero className="relative isolate h-dvh min-h-162.5 overflow-hidden bg-[#5b6570] text-white [view-timeline-name:--resume-hero] md:min-h-185" aria-label="Claire，AI 产品前端">
      <ResumeHeader />
      <div className="resume-art pointer-events-none absolute top-[55%] left-1/2 -z-1 size-137.5 -translate-1/2 md:top-[46%] md:left-[38%] md:size-[clamp(35rem,60vw,58rem)]"><ResumeSculpture /></div>
      <div className="absolute top-[42%] left-0 hidden items-center gap-6 rounded-r-full bg-[#1c1d20] py-5 pr-5 pl-10 text-sm leading-relaxed md:flex"><span>用代码连接<br/>想法与体验</span><svg aria-hidden="true" className="size-13.5" viewBox="0 0 60 60" fill="none" stroke="currentColor" strokeWidth="1.2"><circle cx="30" cy="30" r="24"/><ellipse cx="30" cy="30" rx="12" ry="24"/><path d="M6 30h48M10 17h40M10 43h40"/></svg></div>
      <div className="absolute top-31 left-6 text-xl leading-snug md:top-[31%] md:left-3/4 md:text-[27px]"><span aria-hidden="true" className="mb-7 hidden text-6xl md:block">↘</span>Frontend<br/>Engineer<br/><span>{resumeProfile.role}</span><p className="mt-4 text-sm leading-relaxed">6 年以上前端经验<br/>FineBI / 九数云<br/>AI 产品实践与研发工作流</p></div>
      <div aria-hidden="true" className="resume-name absolute top-[66%] left-0 w-full md:top-[65%]"><div className="overflow-hidden"><div data-resume-marquee className="flex w-max text-[142px] leading-[1.05] font-normal whitespace-nowrap md:text-[190px] xl:text-[240px] min-[1600px]:text-[320px]">{[0,1].map(i => <span className="block pr-10.5" key={i}>Build · Explore · Create — </span>)}</div></div></div>
      <div className="absolute inset-x-6 bottom-7 flex items-center justify-between gap-4 text-xs md:inset-x-11 md:bottom-9 md:text-sm"><span>React · TypeScript · AI Products</span><a href="#intro" className="flex min-h-11 shrink-0 items-center gap-3 text-inherit!">向下探索 <span aria-hidden="true" className="text-3xl">↓</span></a></div>
    </section>
    <section id="intro" className={`${resumeContent} grid gap-8 py-20 md:grid-cols-[2fr_1fr] md:gap-[12%] md:pt-38 md:pb-30`}>
      <div><span className={eyebrow}>ABOUT / 关于我</span><h1 className="resume-reveal text-[28px] leading-relaxed font-normal md:text-[43px]">把复杂交互，<br/>做成清晰好用的产品。</h1></div>
      <div><p className="mb-9 text-[15px] leading-[1.9] md:text-[17px]">6 年以上前端开发经验，参与 FineBI 与九数云开发，长期负责自动化模块。使用 React 和 TypeScript 开发复杂配置交互、编辑器扩展与多实例状态隔离。个人项目接入大模型工具调用和图像生成；同时设计并维护 Codex Skills，将需求理解、缺陷定位与修复验证整理为可复用的研发流程。</p><a href="#experience" data-resume-magnetic className={`${round} relative ml-auto bg-[#1c1d20]! md:ml-0`}><span className="inline-flex items-center gap-2">我的经历<ArrowUpOutlined rotate={45} aria-hidden="true" /></span></a></div>
    </section>
    <section id="work" aria-label="精选项目" className={`${resumeContent} pb-18 md:pb-28`}>
      <div className="flex justify-between pb-7 text-xs text-[#75767a]"><span>SELECTED WORK / 精选项目</span><span className="max-md:hidden">方向 / 点击查看</span></div>
      {resumeProjects.map(project => <a key={project.slug} id={`work-${project.slug}`} href={`/resume/projects/${project.slug}`} data-resume-project data-title={project.title} data-symbol={project.symbol} data-color={project.color} data-ink={project.ink} className="group grid grid-cols-[minmax(0,1fr)_25px] items-center gap-3.5 border-t border-[#d4d4d5] py-8 text-left text-inherit! transition-colors last:border-b hover:text-[#76777b]! md:py-13 lg:grid-cols-[minmax(0,1fr)_auto_35px] lg:gap-11">
        <h2 className="text-[34px] font-normal transition-transform duration-400 motion-reduce:transition-none md:text-5xl md:group-hover:-translate-x-3.5 xl:text-[66px]">{project.title}</h2><span className="row-start-2 text-sm leading-relaxed text-[#707176] md:text-[15px] lg:row-auto lg:max-w-64">{project.meta.split(" / ")[0]} · {project.brief}</span><span aria-hidden="true" className="col-start-2 row-start-1 text-2xl transition-transform duration-400 group-hover:translate-x-1.5 group-hover:-translate-y-1.5 motion-reduce:transition-none md:text-3xl lg:col-auto lg:row-auto">↗</span>
      </a>)}
    </section>
    <section aria-label="项目概念封面" className="overflow-hidden pb-15 [container-type:inline-size] [view-timeline-name:--resume-gallery] md:pb-22">
      <div className="resume-gallery-track flex w-max gap-4 md:gap-7">{resumeProjects.map(project => <div className="relative h-56 w-70 overflow-hidden md:h-74 md:w-107.5" key={project.slug} style={{background:project.color,color:project.ink}}><Image src={project.slug === "storage" ? "/resume/codex-daily.png" : `/resume/gallery-${project.slug}-v2.png`} alt={project.slug === "storage" ? "Storage 的 Codex 日报页面" : `${project.title} 概念插画`} fill sizes="(min-width: 768px) 430px, 280px" className={project.slug === "storage" ? "object-contain pb-16" : "object-cover"} /><div className="absolute inset-x-0 bottom-0 bg-[#1c1d20]/80 px-5 py-3 text-white"><small className="block text-xs">{project.title}</small><strong className="text-lg font-normal">{project.flow[1]}</strong></div></div>)}</div>
      <p className={`${resumeContent} mt-6 text-xs text-[#747579]`}>Storage 展示产品截图 · 其他为项目概念封面</p>
    </section>
    <section id="experience" className={`${resumeContent} pt-5 pb-22 md:pt-10 md:pb-35`}><span className={eyebrow}>EXPERIENCE / 经历与能力</span><h2 className="resume-reveal mb-10 text-[33px] font-normal md:mb-14 md:text-5xl">在真实产品里，<br/>持续打磨。</h2>
      {[
        ["2020.07 — 至今", "帆软软件公司 · 前端开发工程师", "先后参与 FineBI 与九数云开发，长期负责自动化模块，覆盖触发条件、执行动作、通知与回填配置。参与代码审查、研发规范制定与新人指导。"],
        ["2019.03 — 2019.06", "武汉网明无障碍科技有限公司 · 前端实习生", "根据 UI 设计完成界面开发，配合后端进行接口对接与联调。"],
        ["2016.09 — 2020.06", "华中科技大学 · 本科", "数字媒体技术"],
      ].map(([time,title,body]) => <article key={title} className="grid gap-4 border-t border-[#d4d4d5] py-7 md:grid-cols-[1fr_2.2fr] md:gap-12"><span className="text-sm text-[#737479]">{time}</span><div><h3 className="mb-3 text-xl font-normal md:text-[22px]">{title}</h3><p className="text-base leading-[1.9] text-[#68696e]">{body}</p></div></article>)}
      <div className="mt-9 grid gap-4 text-base leading-[1.9] md:grid-cols-[1fr_2.2fr] md:gap-12"><span className={eyebrow}>TOOLKIT / 技术能力</span><p>React / TypeScript / JavaScript / Zustand<br/>编辑器扩展 / 复杂配置交互 / 公共组件<br/>Vite / Webpack / Rollup / pnpm / Vitest<br/>Skills / MCP / AI 辅助研发</p></div>
    </section>
    <footer id="contact" className="relative overflow-hidden bg-[#1c1d20] pt-30 pb-8 text-[#f8f8f8] [view-timeline-name:--resume-footer] md:pt-42.5">
      <div aria-hidden="true" className="resume-footer-curve absolute -top-px -left-[10%] h-16 w-[120%] origin-top bg-[#f8f8f6] [border-radius:0_0_50%_50%/0_0_100%_100%] md:h-31"/>
      <div className={`${resumeContent} resume-contact-content relative`}><span className="mb-8 block text-xs text-[#999a9f]">LET’S WORK TOGETHER</span><div className="flex items-center justify-between gap-6"><h2 className="mb-14 text-4xl leading-tight font-normal sm:text-[47px] md:text-[64px] lg:text-[82px]">一起做出<br/>好用的产品。</h2><span aria-hidden="true" className="mr-6 hidden text-[85px] lg:block">↘</span></div>
        <div className="relative mt-16 mb-22 h-px bg-[#46474a] md:mt-20 md:mb-28"><a data-resume-magnetic href={`tel:${resumeProfile.phone}`} className={`${round} absolute right-0 -top-15 bg-[#455ce9]! md:right-[6%] md:-top-20`}><span className="inline-flex items-center gap-2">联系 Claire<ArrowUpOutlined rotate={45} aria-hidden="true" /></span></a></div>
        <a href={`tel:${resumeProfile.phone}`} className="inline-block rounded-full border border-[#5b5c5e] px-5 py-5 text-base whitespace-nowrap text-inherit! transition-colors hover:border-white sm:px-7 sm:py-6 sm:text-lg md:px-10 md:text-xl">{resumeProfile.displayPhone}</a>
        <div className="mt-16 flex items-center justify-between gap-7 text-xs leading-relaxed text-[#999a9f] md:mt-26"><span>CLAIRE<br/>AI 产品前端</span><a href="#home" className="inline-flex min-h-11 items-center text-sm text-white!">回到顶部 ↑</a></div>
      </div>
    </footer>
    <div data-resume-preview aria-hidden="true" className="group pointer-events-none invisible fixed top-0 left-0 z-15 hidden h-75 w-85 content-center justify-items-center gap-6 overflow-hidden md:grid"><Image src="/resume/codex-daily-fullscreen.png" alt="" width={1560} height={1020} className="absolute inset-0 hidden size-full bg-[#1c1d20] object-contain group-data-[project=work-storage]:block"/><Image src="/resume/jiushuyun-official.webp" alt="" width={468} height={421} className="absolute inset-0 hidden size-full bg-[#e9ebef] object-contain group-data-[project=work-cloud]:block"/><Image src="/resume/finebi-official.png" alt="" width={1252} height={1063} className="absolute inset-0 hidden size-full bg-white object-contain group-data-[project=work-finebi]:block"/><Image src="/resume/codex-skills-cover-v2.png" alt="" width={1254} height={1254} className="absolute inset-0 hidden size-full bg-[#202832] object-contain group-data-[project=work-workflow]:block"/><Image src="/resume/extensions-cover.png" alt="" width={1672} height={941} className="absolute inset-0 hidden size-full bg-[#eee7e6] object-contain group-data-[project=work-extensions]:block"/><span data-preview-symbol className="text-6xl group-data-[preview-image=true]:hidden"/><strong data-preview-title className="text-[22px] font-normal group-data-[preview-image=true]:hidden"/><small className="text-[11px] opacity-65 group-data-[preview-image=true]:hidden">点击查看项目</small><span className="absolute bottom-3 left-3 hidden rounded bg-black/75 px-2 py-1 text-xs text-white group-data-[project=work-cloud]:block group-data-[project=work-finebi]:block">官方示意图</span><span className="absolute right-4 bottom-4 grid size-20 place-items-center rounded-full bg-[#455ce9] text-xs text-white">查看 ↗</span></div>
  </div>;
}
