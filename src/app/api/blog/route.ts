import { randomUUID } from "crypto";
import { blogCategoryOptions } from "@/app/(pages)/home/constant";
import {
  getPayloadId,
  jsonError,
  parseCategory,
  requireAuthUserId,
} from "@/app/api/_utils/route-helpers";
import { createItem, deleteItem, updateItem } from "@/app/utils/database";
import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

type BlogCreatePayload = {
  category?: number;
  name?: string;
  url?: string;
};

type BlogIdPayload = {
  b_id?: string | number;
  c_id?: string | number;
};

type BlogUpdatePayload = BlogCreatePayload & BlogIdPayload;

const supportedBlogCategories = blogCategoryOptions.map(({ value }) => value);
const blogIdFields = ["b_id", "c_id"] as const;

function normalizeBlogUrl(url: string) {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function parseBlogValues(payload: BlogCreatePayload) {
  const url = payload.url?.trim() ?? "";

  return {
    category: parseCategory(payload.category),
    name: payload.name?.trim() ?? "",
    url: url ? normalizeBlogUrl(url) : "",
  };
}

function validateBlogValues({
  category,
  name,
  url,
}: ReturnType<typeof parseBlogValues>) {
  if (!name) {
    return "请输入笔记名称";
  }

  if (category === null || !supportedBlogCategories.includes(category)) {
    return "请选择笔记分类";
  }

  try {
    new URL(url);
  } catch {
    return "请输入有效链接";
  }

  return "";
}

function toBlogWriteValues(values: ReturnType<typeof parseBlogValues>) {
  return {
    category: values.category ?? supportedBlogCategories[0],
    name: values.name,
    url: values.url,
  };
}

export async function POST(request: Request) {
  const authResult = await requireAuthUserId();
  if (authResult.response) return authResult.response;
  const { userId } = authResult;

  const values = parseBlogValues((await request.json()) as BlogCreatePayload);
  const validationMessage = validateBlogValues(values);
  if (validationMessage) return jsonError(validationMessage);

  const supabase = await createClient();
  const { data, error } = await createItem(supabase, "blog", userId, {
    b_id: randomUUID(),
    ...toBlogWriteValues(values),
  });

  return error ? jsonError(error.message, 500) : NextResponse.json(data);
}

export async function PUT(request: Request) {
  const authResult = await requireAuthUserId();
  if (authResult.response) return authResult.response;
  const { userId } = authResult;

  const payload = (await request.json()) as BlogUpdatePayload;
  const blogId = getPayloadId(payload, blogIdFields);
  if (!blogId) return jsonError("缺少笔记标识");

  const values = parseBlogValues(payload);
  const validationMessage = validateBlogValues(values);
  if (validationMessage) return jsonError(validationMessage);

  const supabase = await createClient();
  const { data, error } = await updateItem(
    supabase,
    "blog",
    userId,
    blogId,
    toBlogWriteValues(values),
  );

  return error ? jsonError(error.message, 500) : NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const authResult = await requireAuthUserId();
  if (authResult.response) return authResult.response;
  const { userId } = authResult;

  const blogId = getPayloadId(
    (await request.json()) as BlogIdPayload,
    blogIdFields,
  );
  if (!blogId) return jsonError("缺少笔记标识");

  const supabase = await createClient();
  const { error } = await deleteItem(supabase, "blog", userId, blogId);

  return error ? jsonError(error.message, 500) : NextResponse.json({ ok: true });
}
