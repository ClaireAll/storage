import { randomUUID } from "crypto";
import { bookCategoryOptions } from "@/app/(pages)/home/constant";
import {
  deleteOwnOssObjects,
  getPayloadId,
  jsonError,
  parseCategory,
  parsePrice,
  requireAuthUserId,
} from "@/app/api/_utils/route-helpers";
import {
  createItem,
  deleteItem,
  getItemAssets,
  updateItem,
} from "@/app/utils/database";
import { deleteOwnOssObject } from "@/utils/oss-server";
import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

type BookCreatePayload = {
  category?: number;
  download_url?: string;
  name?: string;
  pic_url?: string;
  price?: number;
};

type BookIdPayload = {
  b_id?: string | number;
  c_id?: string | number;
};

type BookUpdatePayload = BookCreatePayload & BookIdPayload;

const supportedBookCategories = bookCategoryOptions.map(({ value }) => value);
const bookIdFields = ["b_id", "c_id"] as const;

function parseBookValues(payload: BookCreatePayload) {
  return {
    category: parseCategory(payload.category),
    downloadUrl: payload.download_url?.trim() ?? "",
    name: payload.name?.trim() ?? "",
    picUrl: payload.pic_url?.trim() ?? "",
    price: parsePrice(payload.price),
  };
}

function validateBookValues({
  category,
  name,
  price,
}: ReturnType<typeof parseBookValues>) {
  if (!name) {
    return "请输入图书名称";
  }

  if (price === null || price < 0) {
    return "请输入有效价格";
  }

  if (category === null || !supportedBookCategories.includes(category)) {
    return "请选择图书分类";
  }

  return "";
}

function toBookWriteValues(values: ReturnType<typeof parseBookValues>) {
  return {
    category: values.category ?? supportedBookCategories[0],
    download_url: values.downloadUrl,
    name: values.name,
    pic_url: values.picUrl,
    price: values.price ?? 0,
  };
}

export async function POST(request: Request) {
  const authResult = await requireAuthUserId();
  if (authResult.response) return authResult.response;
  const { userId } = authResult;

  const values = parseBookValues((await request.json()) as BookCreatePayload);
  const validationMessage = validateBookValues(values);
  if (validationMessage) return jsonError(validationMessage);

  const supabase = await createClient();
  const { data, error } = await createItem(supabase, "books", userId, {
    b_id: randomUUID(),
    ...toBookWriteValues(values),
  });

  return error ? jsonError(error.message, 500) : NextResponse.json(data);
}

export async function PUT(request: Request) {
  const authResult = await requireAuthUserId();
  if (authResult.response) return authResult.response;
  const { userId } = authResult;

  const payload = (await request.json()) as BookUpdatePayload;
  const bookId = getPayloadId(payload, bookIdFields);
  if (!bookId) return jsonError("缺少图书标识");

  const values = parseBookValues(payload);
  const validationMessage = validateBookValues(values);
  if (validationMessage) return jsonError(validationMessage);

  const supabase = await createClient();
  const { data: currentBook, error: currentBookError } = await getItemAssets(
    supabase,
    "books",
    userId,
    bookId,
  );
  if (currentBookError) return jsonError(currentBookError.message, 500);
  if (!currentBook) return jsonError("图书不存在", 404);

  const { data, error } = await updateItem(
    supabase,
    "books",
    userId,
    bookId,
    toBookWriteValues(values),
  );
  if (error) return jsonError(error.message, 500);

  if (
    currentBook.download_url &&
    values.downloadUrl &&
    currentBook.download_url !== values.downloadUrl
  ) {
    try {
      await deleteOwnOssObject(currentBook.download_url, userId, ["books"]);
    } catch (deleteError) {
      return jsonError(
        deleteError instanceof Error
          ? deleteError.message
          : "删除原下载文件失败",
        500,
      );
    }
  }

  return NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const authResult = await requireAuthUserId();
  if (authResult.response) return authResult.response;
  const { userId } = authResult;

  const bookId = getPayloadId(
    (await request.json()) as BookIdPayload,
    bookIdFields,
  );
  if (!bookId) return jsonError("缺少图书标识");

  const supabase = await createClient();
  const { data: currentBook, error: currentBookError } = await getItemAssets(
    supabase,
    "books",
    userId,
    bookId,
  );
  if (currentBookError) return jsonError(currentBookError.message, 500);
  if (!currentBook) return jsonError("图书不存在", 404);

  try {
    await deleteOwnOssObjects(
      [currentBook.pic_url, currentBook.download_url],
      userId,
      ["books"],
    );
  } catch (deleteError) {
    return jsonError(
      deleteError instanceof Error ? deleteError.message : "删除图片失败",
      500,
    );
  }

  const { error } = await deleteItem(supabase, "books", userId, bookId);
  return error ? jsonError(error.message, 500) : NextResponse.json({ ok: true });
}
