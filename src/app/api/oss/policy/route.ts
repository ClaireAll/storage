import {
  createOssFileObjectKey,
  createUniqueOssObjectKey,
  encodeOssObjectKey,
  getOssConfig,
  isAllowedOssDirectory,
  isAllowedOssKind,
  signOssRequest,
  type OssUploadKind,
} from "@/utils/oss-server";
import { NextResponse } from "next/server";
import { auth } from "../../../../../auth";

/** OSS PostObject 签名接口返回给前端的字段结构。 */
type OssPolicyResponse = {
  /** 前端提交表单上传的 OSS 地址。 */
  host: string;
  /** 文件在 OSS 中保存的对象 Key。 */
  key: string;
  /** 上传成功后可写入数据库的公开访问地址。 */
  url: string;
  /** 前端直传 OSS 时需要携带的表单字段。 */
  fields: Record<string, string>;
};

/** 生成 OSS PostObject 策略字符串，参数 objectKey 为本次允许上传的对象 Key。 */
function createPolicy(objectKey: string, kind: OssUploadKind) {
  const expiration = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const contentTypePrefix = kind === "image" ? "image/" : "";
  const maxFileSize = kind === "image" ? 5 * 1024 * 1024 : 50 * 1024 * 1024;

  return Buffer.from(
    JSON.stringify({
      conditions: [
        ["eq", "$key", objectKey],
        ["starts-with", "$Content-Type", contentTypePrefix],
        ["eq", "$x-oss-object-acl", "public-read"],
        ["content-length-range", 1, maxFileSize],
      ],
      expiration,
    }),
  ).toString("base64");
}

/** 为当前登录用户生成一次图片直传 OSS 的 PostObject 签名。 */
export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ message: "请先登录" }, { status: 401 });
  }

  const {
    directory = "avatars",
    fileName,
    kind = "image",
  } = (await request.json()) as {
    directory?: string;
    fileName?: string;
    kind?: string;
  };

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

  try {
    const ossConfig = getOssConfig();
    const key =
      kind === "file"
        ? createOssFileObjectKey(session.user.id, fileName, directory)
        : await createUniqueOssObjectKey({
            directory,
            fileName,
            ossConfig,
            userId: session.user.id,
          });
    const policy = createPolicy(key, kind);
    const signature = signOssRequest(policy, ossConfig.accessKeySecret);
    const result: OssPolicyResponse = {
      fields: {
        "Content-Type":
          kind === "image" ? "image/" : "application/octet-stream",
        OSSAccessKeyId: ossConfig.accessKeyId,
        Signature: signature,
        key,
        policy,
        success_action_status: "204",
        "x-oss-object-acl": "public-read",
      },
      host: ossConfig.host,
      key,
      url: `${ossConfig.publicBaseUrl}/${encodeOssObjectKey(key)}`,
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "生成 OSS 签名失败",
      },
      { status: 500 },
    );
  }
}
