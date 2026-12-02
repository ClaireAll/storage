import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getResumeMedia, getResumeProject, resumeContent, resumeProjects } from "../../resume-data";
import { ResumeHeader } from "../../resume-ui";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => resumeProjects.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getResumeProject((await params).slug);
  if (!project) notFound();
  return { title: project.title, description: project.brief, openGraph: { title: `${project.title} — Claire`, description: project.brief } };
}

export default async function ResumeProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = getResumeProject(slug);
  if (!project) notFound();
  const media = getResumeMedia(project);

  return (
    <article data-resume-case aria-labelledby="resume-project-title">
      <ResumeHeader slug={slug} />
      <section className={`${resumeContent} pt-16 pb-13 md:pt-25 md:pb-19`}>
        <span className="mb-8 block text-xs text-[#737479]">{project.meta}</span>
        <h1 id="resume-project-title" className="mb-10 text-[55px] leading-[1.1] font-normal wrap-break-word md:text-[110px]">{project.title}</h1>
        <p className="mb-10 max-w-200 text-xl leading-relaxed md:mb-16 md:text-[27px]">{project.brief}</p>
        <dl className="grid gap-6 md:grid-cols-[1fr_1fr_1.2fr] md:gap-10">
          {[["项目 / 时间", project.meta], ["我的职责", project.role], ["技术与能力", project.stack]].map(([label, value]) => (
            <div key={label} className="border-t border-[#ccc] pt-5">
              <dt className="mb-4 text-xs text-[#737479]">{label}</dt>
              <dd className="text-base leading-relaxed">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <figure className="flex min-h-85 flex-col justify-between gap-12 py-9 md:min-h-112.5 md:py-13" style={{ background: project.color, color: project.ink }}>
        <figcaption className={`${resumeContent} flex justify-between gap-7 text-[10px] md:text-xs`}>
          <span>PROJECT / {media.caseKind}</span>
          <span>{media.caseCaption}</span>
        </figcaption>
        <div className={resumeContent}>
          <Image src={media.caseSrc} alt={media.caseAlt} width={media.caseWidth} height={media.caseHeight} className="h-auto w-full rounded-sm" />
        </div>
        <div className={`${resumeContent} flex justify-between gap-3 md:gap-5`}>
          {project.flow.map((step, i) => (
            <span key={step} className="flex-1 border-t border-current pt-4 text-[13px] leading-relaxed md:text-lg">
              {step}{i < project.flow.length - 1 && <span aria-hidden="true" className="float-right md:mr-5">↗</span>}
            </span>
          ))}
        </div>
      </figure>

      <div className={`${resumeContent} pt-6 pb-14 md:py-19`}>
        {[["项目背景", project.context], ...project.paragraphs].map(([title, text], i) => (
          <section className="grid gap-6 border-b border-[#d4d4d5] py-10 md:grid-cols-[1fr_2fr] md:gap-18 md:py-14" key={title}>
            <h2 className="text-[23px] font-normal md:text-2xl">
              <small className="mb-3 block text-xs text-[#737479] md:mb-5">{String(i + 1).padStart(2, "0")}</small>
              {title}
            </h2>
            <p className="max-w-190 text-base leading-[1.95] md:text-xl">{text}</p>
          </section>
        ))}
        <section className="pt-14 pb-5">
          <span className="mb-8 block text-xs text-[#737479]">DELIVERY / 已完成的工作</span>
          <h2 className="mb-7 text-[28px] font-normal md:text-[35px]">从实现到交付</h2>
          <p className="max-w-212.5 text-base leading-[1.9] md:text-xl">{project.result}</p>
        </section>
      </div>

      <footer className="bg-[#1c1d20] py-11 text-white md:py-16">
        <div className={`${resumeContent} flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center`}>
          <a href={`/resume#work-${slug}`} className="inline-flex min-h-11 items-center text-xl text-inherit! md:text-2xl">↖ 返回项目列表</a>
          <span className="text-xs text-white/60">Claire / AI 产品前端</span>
          <a href="/resume#contact" className="inline-flex min-h-11 items-center text-xl text-inherit! md:text-2xl">联系 Claire ↗</a>
        </div>
      </footer>
    </article>
  );
}
