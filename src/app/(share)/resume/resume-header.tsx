import { ResumeShare } from "./resume-share";

export function ResumeHeader({ slug }: { slug?: string }) {
  return <header className={`z-5 flex items-center justify-between gap-4 px-6 py-7 md:px-11 md:py-9 ${slug ? "relative flex-wrap" : "absolute inset-x-0 top-0"}`}>
    <a className="group flex min-h-11 items-center gap-2 text-base text-inherit! md:text-lg" href="/resume#home" aria-label="Claire 首页"><span className="inline-block transition-transform duration-500 group-hover:rotate-360 motion-reduce:transition-none">©</span> Code by Claire</a>
    <nav aria-label="简历主导航" className={`flex items-center gap-4 text-sm md:gap-9 md:text-base [&>a]:py-3 [&>a]:text-inherit! ${slug ? "w-full justify-between md:w-auto" : ""}`}>
      {slug ? <a className="inline-flex min-h-11 items-center whitespace-nowrap" href={`/resume#work-${slug}`}>↖ 返回项目列表</a> : <><a className="max-md:hidden" href="#work">项目</a><a className="max-md:hidden" href="#experience">经历</a><a className="max-md:hidden" href="#contact">联系 ↗</a></>}
      <ResumeShare slug={slug} />
    </nav>
  </header>;
}
