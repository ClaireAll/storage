"use client";

import { useEffect, type RefObject } from "react";
import { usePathname } from "next/navigation";

export function useResumeMotion(rootRef: RefObject<HTMLDivElement | null>) {
  const pathname = usePathname();
  useEffect(() => {
    const root = rootRef.current!;
    const controller = new AbortController();
    const { signal } = controller;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = matchMedia("(hover: hover) and (pointer: fine)");
    const hero = root.querySelector<HTMLElement>("[data-resume-hero]");
    const track = root.querySelector<HTMLElement>("[data-resume-marquee]");
    let marquee: Animation | undefined;
    let observer: IntersectionObserver | undefined;
    if (hero && track) {
      marquee = track.animate([{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }], { duration: 22000, iterations: Infinity });
      let visible = true;
      const sync = () => {
        if (reduced.matches) { marquee!.pause(); marquee!.currentTime = 0; }
        else if (visible && !document.hidden) marquee!.play();
        else marquee!.pause();
      };
      observer = new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        root.querySelector<HTMLElement>("[data-resume-menu]")!.classList.toggle("scale-0", visible);
        sync();
      });
      observer.observe(hero);
      reduced.addEventListener("change", sync, { signal });
      document.addEventListener("visibilitychange", sync, { signal });
      const direction = (delta: number) => {
        if (!visible || reduced.matches || delta === 0) return;
        // Keep the loop away from time zero when playing backwards.
        if (Number(marquee!.currentTime) < 22000) marquee!.currentTime = Number(marquee!.currentTime) + 22_000_000;
        marquee!.updatePlaybackRate(delta > 0 ? 1 : -1);
      };
      root.addEventListener("wheel", event => direction(event.deltaY), { passive: true, signal });
      let touchY = 0;
      root.addEventListener("touchstart", event => { touchY = event.touches[0].clientY; }, { passive: true, signal });
      root.addEventListener("touchmove", event => { const next = event.touches[0].clientY; direction(touchY-next); touchY=next; }, { passive: true, signal });
      root.addEventListener("keydown", event => {
        if (["ArrowDown", "PageDown"].includes(event.key)) direction(1);
        if (["ArrowUp", "PageUp"].includes(event.key)) direction(-1);
      }, { signal });
      sync();
    }

    const preview = root.querySelector<HTMLElement>("[data-resume-preview]");
    for (const row of root.querySelectorAll<HTMLAnchorElement>("[data-resume-project]")) {
      row.addEventListener("click", event => {
        if (event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
          history.replaceState(history.state, "", `/resume#${row.id}`);
        }
      }, { signal });
      if (!preview) continue;
      row.addEventListener("pointerenter", event => {
        if (!pointer.matches || reduced.matches) return;
        preview.style.background = row.dataset.color!;
        preview.style.color = row.dataset.ink!;
        preview.dataset.project = row.id;
        preview.dataset.previewImage = String(["work-storage", "work-cloud", "work-finebi", "work-workflow", "work-extensions"].includes(row.id));
        preview.querySelector<HTMLElement>("[data-preview-symbol]")!.textContent = row.dataset.symbol!;
        preview.querySelector<HTMLElement>("[data-preview-title]")!.textContent = row.dataset.title!;
        preview.style.transform = `translate(${event.clientX-170}px,${event.clientY-150}px)`;
        preview.classList.remove("invisible");
      }, { signal });
      row.addEventListener("pointermove", event => {
        if (!preview.classList.contains("invisible")) preview.style.transform = `translate(${event.clientX-170}px,${event.clientY-150}px)`;
      }, { signal });
      row.addEventListener("pointerleave", () => preview.classList.add("invisible"), { signal });
      row.addEventListener("click", () => preview.classList.add("invisible"), { signal });
    }
    for (const target of root.querySelectorAll<HTMLElement>("[data-resume-magnetic]")) {
      let rect: DOMRect;
      target.addEventListener("pointerenter", () => { rect = target.getBoundingClientRect(); }, { signal });
      target.addEventListener("pointermove", event => {
        if (!pointer.matches || reduced.matches) return;
        target.style.transform = `translate(${(event.clientX-rect.left-rect.width/2)*.22}px,${(event.clientY-rect.top-rect.height/2)*.22}px)`;
      }, { signal });
      target.addEventListener("pointerleave", () => { target.style.transform = ""; }, { signal });
    }
    return () => { controller.abort(); observer?.disconnect(); marquee?.cancel(); };
  }, [pathname, rootRef]);
}
