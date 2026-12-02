import { ArrowUpRight, Globe } from "lucide-react";
import Image from "next/image";
import { getResumeMedia, resumeContent, resumeProfile, resumeProjects } from "./resume-data";
import { ResumeHeader } from "./resume-ui";

const eyebrow = "mb-8 block text-xs font-normal text-[#737479]";
const roundBtn =
  "group isolate grid size-30 shrink-0 place-items-center overflow-hidden rounded-full text-base leading-snug text-white! md:size-40 md:text-lg " +
  "before:absolute before:inset-0 before:-z-1 before:translate-y-full before:rounded-full before:bg-primary before:transition-transform before:duration-500 hover:before:translate-y-0 motion-reduce:before:transition-none";

const previewActive: Record<string, string> = {
  storage: "group-data-[project=work-storage]:block",
  cloud: "group-data-[project=work-cloud]:block",
  finebi: "group-data-[project=work-finebi]:block",
  workflow: "group-data-[project=work-workflow]:block",
  extensions: "group-data-[project=work-extensions]:block",
};

const experiences = [
  ["2020.07 — 至今", "帆软软件公司 · 前端开发工程师", "先后参与 FineBI 与九数云开发，长期负责自动化模块，覆盖触发条件、执行动作、通知与回填配置。参与代码审查、研发规范制定与新人指导。"],
  ["2019.03 — 2019.06", "武汉网明无障碍科技有限公司 · 前端实习生", "根据 UI 设计完成界面开发，配合后端进行接口对接与联调。"],
  ["2016.09 — 2020.06", "华中科技大学 · 本科", "数字媒体技术"],
] as const;

export default function ResumePage() {
  return (
    <div data-resume-home>
      <section
        id="home"
        data-resume-hero
        aria-label="Claire，AI 产品前端"
        className="relative isolate h-dvh min-h-162.5 overflow-hidden bg-[#5b6570] text-white [view-timeline-name:--resume-hero] md:min-h-185"
      >
        <ResumeHeader />
        <div className="resume-art pointer-events-none absolute top-[55%] left-1/2 -z-1 size-137.5 -translate-1/2 md:top-[46%] md:left-[38%] md:size-[clamp(35rem,60vw,58rem)]">
          <Image src="/resume/hero-ribbon-v2.png" alt="" width={1792} height={896} loading="eager" fetchPriority="high" className="size-full object-contain" />
        </div>
        <div className="absolute top-[42%] left-0 hidden items-center gap-6 rounded-r-full bg-[#1c1d20] py-5 pr-5 pl-10 text-sm leading-relaxed md:flex">
          <span>用代码连接<br />想法与体验</span>
          <Globe className="size-12 stroke-[1.1]" aria-hidden="true" />
        </div>
        <div className="absolute top-31 left-6 text-xl leading-snug md:top-[31%] md:left-3/4 md:text-[27px]">
          <span aria-hidden="true" className="mb-7 hidden text-6xl md:block">↘</span>
          Frontend<br />Engineer<br /><span>{resumeProfile.role}</span>
          <p className="mt-4 text-sm leading-relaxed">6 年以上前端经验<br />FineBI / 九数云<br />AI 产品实践与研发工作流</p>
        </div>
        <div aria-hidden="true" className="resume-name absolute top-[66%] left-0 w-full md:top-[65%]">
          <div className="overflow-hidden">
            <div data-resume-marquee className="flex w-max text-[142px] leading-[1.05] font-normal whitespace-nowrap md:text-[190px] xl:text-[240px] min-[1600px]:text-[320px]">
              {[0, 1].map(i => <span className="block pr-10.5" key={i}>Build · Explore · Create — </span>)}
            </div>
          </div>
        </div>
        <div className="absolute inset-x-6 bottom-7 flex items-center justify-between gap-4 text-xs md:inset-x-11 md:bottom-9 md:text-sm">
          <span>React · TypeScript · AI Products</span>
          <a href="#intro" className="flex min-h-11 shrink-0 items-center gap-3 text-inherit!">向下探索 <span aria-hidden="true" className="text-3xl">↓</span></a>
        </div>
      </section>

      <section id="intro" className={`${resumeContent} grid gap-8 py-20 md:grid-cols-[2fr_1fr] md:gap-[12%] md:pt-38 md:pb-30`}>
        <div>
          <span className={eyebrow}>ABOUT / 关于我</span>
          <h1 className="resume-reveal text-[28px] leading-relaxed font-normal md:text-[43px]">把复杂交互，<br />做成清晰好用的产品。</h1>
        </div>
        <div>
          <p className="mb-9 text-[15px] leading-[1.9] md:text-[17px]">
            6 年以上前端开发经验，参与 FineBI 与九数云开发，长期负责自动化模块。使用 React 和 TypeScript 开发复杂配置交互、编辑器扩展与多实例状态隔离。个人项目接入大模型工具调用和图像生成；同时设计并维护 Codex Skills，将需求理解、缺陷定位与修复验证整理为可复用的研发流程。
          </p>
          <a href="#experience" data-resume-magnetic className={`${roundBtn} relative ml-auto bg-[#1c1d20]! md:ml-0`}>
            <span className="inline-flex items-center gap-2">我的经历<ArrowUpRight className="size-[1em]" aria-hidden="true" /></span>
          </a>
        </div>
      </section>

      <section id="work" aria-label="精选项目" className={`${resumeContent} pb-18 md:pb-28`}>
        <div className="flex justify-between pb-7 text-xs text-[#75767a]">
          <span>SELECTED WORK / 精选项目</span>
          <span className="max-md:hidden">方向 / 点击查看</span>
        </div>
        {resumeProjects.map(p => (
          <a
            key={p.slug}
            id={`work-${p.slug}`}
            href={`/resume/projects/${p.slug}`}
            data-resume-project
            className="group grid grid-cols-[minmax(0,1fr)_25px] items-center gap-3.5 border-t border-[#d4d4d5] py-8 text-left text-inherit! transition-colors last:border-b hover:text-[#76777b]! md:py-13 lg:grid-cols-[minmax(0,1fr)_auto_35px] lg:gap-11"
          >
            <h2 className="text-[34px] font-normal transition-transform duration-400 motion-reduce:transition-none md:text-5xl md:group-hover:-translate-x-3.5 xl:text-[66px]">{p.title}</h2>
            <span className="row-start-2 text-sm leading-relaxed text-[#707176] md:text-[15px] lg:row-auto lg:max-w-64">{p.meta.split(" / ")[0]} · {p.brief}</span>
            <span aria-hidden="true" className="col-start-2 row-start-1 text-2xl transition-transform duration-400 group-hover:translate-x-1.5 group-hover:-translate-y-1.5 motion-reduce:transition-none md:text-3xl lg:col-auto lg:row-auto">↗</span>
          </a>
        ))}
      </section>

      <section aria-label="项目概念封面" className="overflow-hidden pb-15 [container-type:inline-size] [view-timeline-name:--resume-gallery] md:pb-22">
        <div className="resume-gallery-track flex w-max gap-4 md:gap-7">
          {resumeProjects.map(p => {
            const media = getResumeMedia(p);
            return (
              <div className="relative h-56 w-70 overflow-hidden md:h-74 md:w-107.5" key={p.slug} style={{ background: p.color, color: p.ink }}>
                <Image src={media.gallerySrc} alt={media.galleryAlt} fill sizes="(min-width: 768px) 430px, 280px" className={media.galleryClass} />
                <div className="absolute inset-x-0 bottom-0 bg-[#1c1d20]/80 px-5 py-3 text-white">
                  <small className="block text-xs">{p.title}</small>
                  <strong className="text-lg font-normal">{p.flow[1]}</strong>
                </div>
              </div>
            );
          })}
        </div>
        <p className={`${resumeContent} mt-6 text-xs text-[#747579]`}>Storage 展示产品截图 · 其他为项目概念封面</p>
      </section>

      <section id="experience" className={`${resumeContent} pt-5 pb-22 md:pt-10 md:pb-35`}>
        <span className={eyebrow}>EXPERIENCE / 经历与能力</span>
        <h2 className="resume-reveal mb-10 text-[33px] font-normal md:mb-14 md:text-5xl">在真实产品里，<br />持续打磨。</h2>
        {experiences.map(([time, title, body]) => (
          <article key={title} className="grid gap-4 border-t border-[#d4d4d5] py-7 md:grid-cols-[1fr_2.2fr] md:gap-12">
            <span className="text-sm text-[#737479]">{time}</span>
            <div>
              <h3 className="mb-3 text-xl font-normal md:text-[22px]">{title}</h3>
              <p className="text-base leading-[1.9] text-[#68696e]">{body}</p>
            </div>
          </article>
        ))}
        <div className="mt-9 grid gap-4 text-base leading-[1.9] md:grid-cols-[1fr_2.2fr] md:gap-12">
          <span className={eyebrow}>TOOLKIT / 技术能力</span>
          <p>React / TypeScript / JavaScript / Zustand<br />编辑器扩展 / 复杂配置交互 / 公共组件<br />Vite / Webpack / Rollup / pnpm / Vitest<br />Skills / MCP / AI 辅助研发</p>
        </div>
      </section>

      <footer id="contact" className="relative overflow-hidden bg-[#1c1d20] pt-30 pb-8 text-[#f8f8f8] [view-timeline-name:--resume-footer] md:pt-42.5">
        <div aria-hidden="true" className="resume-footer-curve absolute -top-px -left-[10%] h-16 w-[120%] origin-top bg-[#f8f8f6] [border-radius:0_0_50%_50%/0_0_100%_100%] md:h-31" />
        <div className={`${resumeContent} resume-contact-content relative`}>
          <span className="mb-8 block text-xs text-white/60">LET’S WORK TOGETHER</span>
          <div className="flex items-center justify-between gap-6">
            <h2 className="mb-14 text-4xl leading-tight font-normal sm:text-[47px] md:text-[64px] lg:text-[82px]">一起做出<br />好用的产品。</h2>
            <span aria-hidden="true" className="mr-6 hidden text-[85px] lg:block">↘</span>
          </div>
          <div className="relative mt-16 mb-22 h-px bg-[#46474a] md:mt-20 md:mb-28">
            <a data-resume-magnetic href={`tel:${resumeProfile.phone}`} className={`${roundBtn} absolute right-0 -top-15 bg-primary! md:right-[6%] md:-top-20`}>
              <span className="inline-flex items-center gap-2">联系 Claire<ArrowUpRight className="size-[1em]" aria-hidden="true" /></span>
            </a>
          </div>
          <a href={`tel:${resumeProfile.phone}`} className="inline-block rounded-full border border-[#5b5c5e] px-5 py-5 text-base whitespace-nowrap text-inherit! transition-colors hover:border-white sm:px-7 sm:py-6 sm:text-lg md:px-10 md:text-xl">
            {resumeProfile.displayPhone}
          </a>
          <div className="mt-16 flex items-center justify-between gap-7 text-xs leading-relaxed text-white/60 md:mt-26">
            <span>CLAIRE<br />AI 产品前端</span>
            <a href="#home" className="inline-flex min-h-11 items-center text-sm text-white!">回到顶部 ↑</a>
          </div>
        </div>
      </footer>

      <div data-resume-preview aria-hidden="true" className="group pointer-events-none invisible fixed top-0 left-0 z-15 hidden h-75 w-85 overflow-hidden md:grid">
        {resumeProjects.map(({ slug, preview: [src, width, height, background] }) => (
          <Image key={slug} src={src} alt="" width={width} height={height} style={{ background }} className={`absolute inset-0 hidden size-full object-contain ${previewActive[slug]}`} />
        ))}
        <span className="absolute bottom-3 left-3 hidden rounded bg-black/75 px-2 py-1 text-xs text-white group-data-[project=work-cloud]:block group-data-[project=work-finebi]:block">官方示意图</span>
        <span className="absolute right-4 bottom-4 grid size-20 place-items-center rounded-full bg-primary text-xs text-white">查看 ↗</span>
      </div>
    </div>
  );
}
