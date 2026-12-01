import {
  createUniqueOssObjectKey,
  encodeOssObjectKey,
  getObjectKeyFromPublicUrl,
  getOssConfig,
  isAllowedOssDirectory,
  isAllowedOssKind,
  isOwnAllowedObjectKey,
  signOssRequest,
} from "@/utils/oss-server";
import { NextResponse } from "next/server";
import { auth } from "../../../../../auth";

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ message: "请先登录" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const directory = String(formData.get("directory") ?? "avatars");
    const fileName = String(formData.get("fileName") ?? "");
    const kind = String(formData.get("kind") ?? "image");
    const replaceFileUrl = String(formData.get("replaceFileUrl") ?? "");

    if (!(file instanceof File)) {
      return NextResponse.json({ message: "缺少文件" }, { status: 400 });
    }

    if (!fileName) {
      return NextResponse.json({ message: "缺少文件名" }, { status: 400 });
    }

    if (!isAllowedOssDirectory(directory)) {
      return NextResponse.json({ message: "上传目录无效" }, { status: 400 });
    }

    if (!isAllowedOssKind(kind)) {
      return NextResponse.json({ message: "上传类型无效" }, { status: 400 });
    }

    if (kind === "file" && directory !== "books") {
      return NextResponse.json(
        { message: "文件只能上传到图书目录" },
        { status: 400 },
      );
    }

    if (kind === "image" && !file.type.startsWith("image/")) {
      return NextResponse.json({ message: "请选择图片文件" }, { status: 400 });
    }

    const maxFileSize = kind === "image" ? 5 * 1024 * 1024 : 50 * 1024 * 1024;

    if (file.size <= 0 || file.size > maxFileSize) {
      return NextResponse.json({ message: "文件大小无效" }, { status: 400 });
    }

    const ossConfig = getOssConfig();
    const replaceObjectKey = replaceFileUrl
      ? getObjectKeyFromPublicUrl(replaceFileUrl, ossConfig.publicBaseUrl)
      : "";
    const objectKey =
      replaceObjectKey &&
      isOwnAllowedObjectKey(replaceObjectKey, session.user.id, [directory])
        ? replaceObjectKey
        : await createUniqueOssObjectKey({
            directory,
            fallbackBaseName: kind === "image" ? "image" : "file",
            fileName,
            ossConfig,
            userId: session.user.id,
          });
    const date = new Date().toUTCString();
    const contentType =
      file.type ||
      (kind === "image" ? "image/jpeg" : "application/octet-stream");
    const resource = `/${ossConfig.bucket}/${objectKey}`;
    const signature = signOssRequest(
      `PUT\n\n${contentType}\n${date}\nx-oss-object-acl:public-read\n${resource}`,
      ossConfig.accessKeySecret,
    );
    const uploadResponse = await fetch(
      `${ossConfig.host}/${encodeOssObjectKey(objectKey)}`,
      {
        body: await file.arrayBuffer(),
        headers: {
          Authorization: `OSS ${ossConfig.accessKeyId}:${signature}`,
          "Content-Type": contentType,
          Date: date,
          "x-oss-object-acl": "public-read",
        },
        method: "PUT",
      },
    );

    if (!uploadResponse.ok) {
      return NextResponse.json(
        { message: "文件上传 OSS 失败" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      key: objectKey,
      url: `${ossConfig.publicBaseUrl}/${encodeOssObjectKey(objectKey)}`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "文件上传 OSS 失败",
      },
      { status: 500 },
    );
  }
}
