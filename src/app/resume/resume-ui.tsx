"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CircleCheck, CircleX, Menu, Share2, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Toaster, toast } from "sonner";

const NAV_ITEMS = [["home", "首页"], ["work", "项目"], ["experience", "经历"], ["contact", "联系 ↗"]] as const;

export function ResumeHeader({ slug }: { slug?: string }) {
  const [url, setUrl] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("分享链接已复制");
    } catch {
      toast.error("复制失败，请选中链接手动复制");
    }
  }

  return (
    <Dialog
      open={Boolean(url)}
      onOpenChange={(open) =>
        setUrl(open ? new URL(slug ? `/resume/projects/${encodeURIComponent(slug)}` : "/resume", location.origin).href : "")
      }
    >
      <header className={`z-5 flex items-center justify-between gap-4 px-6 py-7 md:px-11 md:py-9 ${slug ? "relative flex-wrap" : "absolute inset-x-0 top-0"}`}>
        <a className="group flex min-h-11 items-center gap-2 text-base text-inherit! md:text-lg" href="/resume#home" aria-label="Claire 首页">
          <span className="inline-block transition-transform duration-500 group-hover:rotate-360 motion-reduce:transition-none">©</span> Code by Claire
        </a>
        <nav aria-label="简历主导航" className={`flex items-center gap-4 text-sm md:gap-9 md:text-base [&>a]:py-3 [&>a]:text-inherit! ${slug ? "w-full justify-between md:w-auto" : ""}`}>
          {slug
            ? <a className="inline-flex min-h-11 items-center whitespace-nowrap" href={`/resume#work-${slug}`}>↖ 返回项目列表</a>
            : NAV_ITEMS.slice(1).map(([id, label]) => <a key={id} className="max-md:hidden" href={`#${id}`}>{label}</a>)}
          <DialogTrigger asChild>
            <Button type="button" variant="ghost" className="min-h-11 px-[15px] font-normal text-inherit has-[>svg]:px-[15px] hover:text-inherit">
              <Share2 className="size-3.5" aria-hidden="true" />
              分享
            </Button>
          </DialogTrigger>
        </nav>
      </header>
      <DialogContent
        showCloseButton={false}
        className="top-[100px] block max-h-[calc(100dvh-116px)] w-[520px] translate-y-0 overflow-y-auto border-0 px-6 py-5 text-sm leading-[1.5715] text-foreground max-md:top-[108px] max-md:max-w-[calc(100%-16px)]! sm:max-w-[calc(100%-2rem)]"
      >
        <DialogClose asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="关闭分享弹窗" className="absolute top-4 right-4 text-black/45 hover:text-foreground">
            <X aria-hidden="true" />
          </Button>
        </DialogClose>
        <DialogTitle className="mb-2 pr-9 text-base leading-6">{slug ? "分享项目" : "分享个人简历"}</DialogTitle>
        <DialogDescription className="mb-4 leading-7 text-foreground">获得链接的人无需登录即可查看，包括公开的手机号。</DialogDescription>
        <label htmlFor="resume-share-url" className="mb-2 block">分享链接</label>
        <Input id="resume-share-url" value={url} readOnly onFocus={e => e.currentTarget.select()} className="h-8 px-[11px] text-sm shadow-none hover:border-primary focus-visible:ring-2 focus-visible:ring-primary/20" />
        <p className="mt-2 text-xs text-neutral-500">也可以选中链接手动复制。</p>
        <DialogFooter className="mt-3 flex-row justify-end">
          <DialogClose asChild>
            <Button type="button" variant="outline" size="sm" className="border-input px-[15px] font-normal hover:border-primary hover:bg-background hover:text-primary">关闭</Button>
          </DialogClose>
          <Button type="button" size="sm" className="px-[15px] font-normal" onClick={copy}>复制链接</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function bindMarquee(root: HTMLElement, reduced: MediaQueryList, signal: AbortSignal) {
  const hero = root.querySelector<HTMLElement>("[data-resume-hero]");
  const track = root.querySelector<HTMLElement>("[data-resume-marquee]");
  if (!hero || !track) return () => {};

  const marquee = track.animate([{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }], { duration: 22000, iterations: Infinity });
  const opt = { signal };
  const passiveOpt = { passive: true, signal };
  let visible = true;

  const sync = () => {
    if (reduced.matches) { marquee.pause(); marquee.currentTime = 0; }
    else if (visible && !document.hidden) marquee.play();
    else marquee.pause();
  };

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    root.querySelector<HTMLElement>("[data-resume-menu]")?.classList.toggle("scale-0", visible);
    sync();
  });
  observer.observe(hero);

  const setDir = (delta: number) => {
    if (!visible || reduced.matches || delta === 0) return;
    const t = Number(marquee.currentTime);
    if (t < 22000) marquee.currentTime = t + 22_000_000;
    marquee.updatePlaybackRate(delta > 0 ? 1 : -1);
  };

  let touchY = 0;
  reduced.addEventListener("change", sync, opt);
  document.addEventListener("visibilitychange", sync, opt);
  root.addEventListener("wheel", e => setDir(e.deltaY), passiveOpt);
  root.addEventListener("touchstart", e => { touchY = e.touches[0].clientY; }, passiveOpt);
  root.addEventListener("touchmove", e => { const y = e.touches[0].clientY; setDir(touchY - y); touchY = y; }, passiveOpt);
  root.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "PageDown") setDir(1);
    else if (e.key === "ArrowUp" || e.key === "PageUp") setDir(-1);
  }, opt);
  sync();

  return () => { observer.disconnect(); marquee.cancel(); };
}

function bindPreview(root: HTMLElement, canHover: () => boolean, signal: AbortSignal) {
  const preview = root.querySelector<HTMLElement>("[data-resume-preview]");
  const hide = () => preview?.classList.add("invisible");
  const move = (e: PointerEvent) => { if (preview) preview.style.transform = `translate(${e.clientX - 170}px,${e.clientY - 150}px)`; };
  const opt = { signal };

  for (const row of root.querySelectorAll<HTMLAnchorElement>("[data-resume-project]")) {
    row.addEventListener("click", e => {
      hide();
      if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        history.replaceState(history.state, "", `/resume#${row.id}`);
      }
    }, opt);
    if (!preview) continue;
    row.addEventListener("pointerenter", e => {
      if (!canHover()) return;
      preview.dataset.project = row.id;
      move(e);
      preview.classList.remove("invisible");
    }, opt);
    row.addEventListener("pointermove", e => { if (!preview.classList.contains("invisible")) move(e); }, opt);
    row.addEventListener("pointerleave", hide, opt);
  }
}

function bindMagnetic(root: HTMLElement, canHover: () => boolean, signal: AbortSignal) {
  const opt = { signal };
  for (const el of root.querySelectorAll<HTMLElement>("[data-resume-magnetic]")) {
    let rect: DOMRect;
    el.addEventListener("pointerenter", () => { rect = el.getBoundingClientRect(); }, opt);
    el.addEventListener("pointermove", e => {
      if (canHover()) el.style.transform = `translate(${(e.clientX - rect.left - rect.width / 2) * 0.22}px,${(e.clientY - rect.top - rect.height / 2) * 0.22}px)`;
    }, opt);
    el.addEventListener("pointerleave", () => { el.style.transform = ""; }, opt);
  }
}

export function ResumeShell({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ac = new AbortController();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const canHover = () => fine.matches && !reduced.matches;

    const cleanupMarquee = bindMarquee(root, reduced, ac.signal);
    bindPreview(root, canHover, ac.signal);
    bindMagnetic(root, canHover, ac.signal);

    return () => { ac.abort(); cleanupMarquee(); };
  }, [pathname]);

  return (
    <>
      <div
        ref={rootRef}
        data-resume-shell
        className="resume-shell relative z-2 flex h-dvh flex-col overflow-hidden bg-[#f8f8f6] font-[Arial,'Microsoft_YaHei_UI',sans-serif] text-[#1c1d20] [letter-spacing:0] [&_a:focus-visible]:outline-2! [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-current"
      >
        <a href="#resume-content" className="absolute -top-20 left-5 z-30 bg-white! p-4 text-[#1c1d20]! focus:top-4">跳到内容</a>
        <main id="resume-content" tabIndex={-1} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto scroll-smooth motion-reduce:scroll-auto" style={{ scrollbarGutter: "stable" }}>
          {children}
        </main>
        <Sheet>
          <div data-resume-menu className="fixed top-7 right-7 z-20 scale-0 transition-transform duration-300 motion-reduce:transition-none">
            <SheetTrigger asChild>
              <Button type="button" aria-label="打开导航菜单" size="icon-lg" className="size-16 rounded-full bg-[#1c1d20] text-white hover:bg-[#1c1d20]">
                <Menu className="size-[18px]" aria-hidden="true" />
              </Button>
            </SheetTrigger>
          </div>
          <SheetContent side="right" showCloseButton={false} aria-describedby={undefined} className="w-[480px] max-w-full gap-0 border-l-0 bg-[#1c1d20] text-white sm:max-w-full data-[state=open]:duration-300">
            <SheetHeader className="flex-row items-center gap-2 border-b border-white/20 px-6 py-4">
              <SheetClose asChild>
                <Button type="button" variant="ghost" size="icon-xs" aria-label="关闭导航菜单" className="text-white hover:bg-white/15 hover:text-white">
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </SheetClose>
              <SheetTitle className="text-base leading-6 text-white">导航</SheetTitle>
            </SheetHeader>
            <nav className="flex min-h-0 flex-1 flex-col items-start gap-7 overflow-y-auto px-6 pt-16 pb-6 text-4xl sm:text-5xl [&>a]:text-white! [&>a:focus-visible]:outline-2! [&>a:focus-visible]:outline-offset-4 [&>a:focus-visible]:outline-white" aria-label="简历导航">
              {NAV_ITEMS.map(([id, label]) => (
                <SheetClose asChild key={id}><a href={`/resume#${id}`}>{label}</a></SheetClose>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
      <Toaster
        position="top-center"
        theme="light"
        offset={8}
        mobileOffset={{ top: 8, left: 0, right: 0 }}
        duration={3000}
        icons={{
          success: <CircleCheck className="size-3.5 text-[#52c41a]" aria-hidden="true" />,
          error: <CircleX className="size-3.5 text-[#ff4d4f]" aria-hidden="true" />,
        }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: "right-auto! left-1/2! flex w-max! max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-2 rounded-lg bg-background px-3 py-2 text-sm leading-[1.5715] text-foreground shadow-lg",
            icon: "shrink-0",
          },
        }}
      />
    </>
  );
}
