"use client";

import { MenuOutlined } from "@ant-design/icons";
import { App, Button, ConfigProvider, Drawer } from "antd";
import { useRef, useState, type ReactNode } from "react";
import { useResumeMotion } from "./resume-motion";

export function ResumeShell({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  useResumeMotion(root);
  return <ConfigProvider theme={{ token: { colorPrimary: "#455ce9" } }}>
    <App>
      <div ref={root} data-resume-shell className="resume-shell relative z-2 flex h-dvh flex-col overflow-hidden bg-[#f8f8f6] font-[Arial,'Microsoft_YaHei_UI',sans-serif] text-[#1c1d20] [letter-spacing:0] [&_a:focus-visible]:outline-2! [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-current">
        <a href="#resume-content" className="absolute -top-20 left-5 z-30 bg-white! p-4 text-[#1c1d20]! focus:top-4">跳到内容</a>
        <main id="resume-content" tabIndex={-1} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto scroll-smooth motion-reduce:scroll-auto" style={{ scrollbarGutter: "stable" }}>
          {children}
        </main>
        <div data-resume-menu className="fixed top-7 right-7 z-20 scale-0 transition-transform duration-300 motion-reduce:transition-none">
          <Button aria-label="打开导航菜单" shape="circle" size="large" icon={<MenuOutlined />} className="size-16! border-0! bg-[#1c1d20]! text-white!" onClick={() => setMenuOpen(true)} />
        </div>
        <Drawer title="导航" open={menuOpen} onClose={() => setMenuOpen(false)} size={480} classNames={{ title: "text-white!", close: "text-white!", header: "border-white/20!" }} styles={{ section: { background: "#1c1d20", color: "white" } }}>
          <nav className="flex flex-col items-start gap-7 pt-10 text-4xl sm:text-5xl [&>a]:text-white! [&>a:focus-visible]:outline-2! [&>a:focus-visible]:outline-offset-4 [&>a:focus-visible]:outline-white" aria-label="简历导航">
            {[["home", "首页"], ["work", "项目"], ["experience", "经历"], ["contact", "联系 ↗"]].map(([id, label]) => <a href={`/resume#${id}`} key={id} onClick={() => setMenuOpen(false)}>{label}</a>)}
          </nav>
        </Drawer>
      </div>
    </App>
  </ConfigProvider>;
}
