"use client";

import { ShareAltOutlined } from "@ant-design/icons";
import { App, Button, Input, Modal } from "antd";
import { useState } from "react";
import { resumeShareUrl } from "./resume-data";

export function ResumeShare({ slug }: { slug?: string }) {
  const [url, setUrl] = useState("");
  const { message } = App.useApp();

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      void message.success("分享链接已复制");
    } catch {
      // Clipboard access can be denied or unavailable on non-HTTPS origins.
      void message.error("复制失败，请选中链接手动复制");
    }
  }

  return <>
    <Button type="text" className="min-h-11! text-inherit!" icon={<ShareAltOutlined />} onClick={() => setUrl(resumeShareUrl(window.location.origin, slug))}>分享</Button>
    <Modal title={slug ? "分享项目" : "分享个人简历"} open={Boolean(url)} onCancel={() => setUrl("")} onOk={copy} okText="复制链接" cancelText="关闭">
      <p className="mb-4 leading-7">获得链接的人无需登录即可查看，包括公开的手机号。</p>
      <label htmlFor="resume-share-url" className="mb-2 block">分享链接</label>
      <Input id="resume-share-url" value={url} readOnly onFocus={event => event.currentTarget.select()} />
      <p className="mt-2 text-xs text-neutral-500">也可以选中链接手动复制。</p>
    </Modal>
  </>;
}
