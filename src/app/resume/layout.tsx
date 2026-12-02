import type { Metadata } from "next";
import type { ReactNode } from "react";
import { resumeProfile } from "./resume-data";
import { ResumeShell } from "./resume-ui";
import "./resume-motion.less";

export const metadata: Metadata = {
  title: { default: "Claire — AI 产品前端", template: "%s — Claire" },
  description: resumeProfile.description,
  openGraph: { title: "Claire — AI 产品前端", description: resumeProfile.description, type: "profile" },
};

export default function ResumeLayout({ children }: { children: ReactNode }) {
  return <ResumeShell>{children}</ResumeShell>;
}
