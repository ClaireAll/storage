import { randomUUID } from "crypto";
import { hobbyCategoryOptions } from "@/app/(pages)/home/constant";
import {
  deleteOwnOssObjects,
  getPayloadId,
  isDateString,
  jsonError,
  parseCategory,
  parsePrice,
  requireAuthUserId,
} from "@/app/api/_utils/route-helpers";
import {
  createItem,
  deleteItem,
  getItemPicture,
  updateItem,
} from "@/app/utils/database";
import { renameOwnOssObject } from "@/utils/oss-server";
import { createClient } from "@/utils/supabase/server";
import { NextResponse } from "next/server";

type HobbyCreatePayload = {
  category?: number;
  name?: string;
  pic_urls?: string[] | string;
  price?: number;
  timeStamp?: string;
};

type HobbyIdPayload = {
  c_id?: string | number;
  h_id?: string | number;
};

type HobbyUpdatePayload = HobbyCreatePayload & HobbyIdPayload;

const supportedHobbyCategories = hobbyCategoryOptions.map(({ value }) => value);
const hobbyIdFields = ["h_id", "c_id"] as const;

function parseHobbyImageUrls(value: HobbyCreatePayload["pic_urls"]) {
  if (Array.isArray(value)) {
    return value
      .map((url) => (typeof url === "string" ? url.trim() : ""))
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value.trim() ? [value.trim()] : [];
  }

  return [];
}

function parseHobbyValues(payload: HobbyCreatePayload) {
  return {
    category: parseCategory(payload.category),
    name: payload.name?.trim() ?? "",
    picUrls: parseHobbyImageUrls(payload.pic_urls),
    price: parsePrice(payload.price),
    timeStamp: payload.timeStamp?.trim() ?? "",
  };
}

async function renameKeptHobbyImages({
  currentImageUrls,
  nextImageUrls,
  nextName,
  userId,
}: {
  currentImageUrls: string[];
  nextImageUrls: string[];
  nextName: string;
  userId: string;
}) {
  const currentImageUrlSet = new Set(currentImageUrls);
  const renamedImageUrls: string[] = [];

  for (const pictureUrl of nextImageUrls) {
    if (!currentImageUrlSet.has(pictureUrl)) {
      renamedImageUrls.push(pictureUrl);
      continue;
    }

    renamedImageUrls.push(
      await renameOwnOssObject({
        allowedDirectories: ["hobby"],
        fileUrl: pictureUrl,
        nextBaseName: nextName,
        userId,
      }),
    );
  }

  return renamedImageUrls;
}

function validateHobbyValues({
  category,
  name,
  price,
  timeStamp,
}: ReturnType<typeof parseHobbyValues>) {
  if (!name) {
    return "请输入爱好名称";
  }

  if (!timeStamp || !isDateString(timeStamp)) {
    return "请选择日期";
  }

  if (category === null || !supportedHobbyCategories.includes(category)) {
    return "请选择爱好分类";
  }

  if (price === null || price < 0) {
    return "请输入有效价格";
  }

  return "";
}

export async function POST(request: Request) {
  const authResult = await requireAuthUserId();
  if (authResult.response) return authResult.response;
  const { userId } = authResult;

  const values = parseHobbyValues((await request.json()) as HobbyCreatePayload);
  const validationMessage = validateHobbyValues(values);
  if (validationMessage) return jsonError(validationMessage);

  const supabase = await createClient();
  const { data, error } = await createItem(supabase, "hobby", userId, {
    category: values.category ?? supportedHobbyCategories[0],
    h_id: randomUUID(),
    name: values.name,
    pic_urls: values.picUrls,
    price: values.price ?? 0,
    timeStamp: values.timeStamp,
  });

  return error ? jsonError(error.message, 500) : NextResponse.json(data);
}

export async function PUT(request: Request) {
  const authResult = await requireAuthUserId();
  if (authResult.response) return authResult.response;
  const { userId } = authResult;

  const payload = (await request.json()) as HobbyUpdatePayload;
  const hobbyId = getPayloadId(payload, hobbyIdFields);
  if (!hobbyId) return jsonError("缺少爱好标识");

  const values = parseHobbyValues(payload);
  const validationMessage = validateHobbyValues(values);
  if (validationMessage) return jsonError(validationMessage);

  const supabase = await createClient();
  const { data: currentHobby, error: currentHobbyError } = await getItemPicture(
    supabase,
    "hobby",
    userId,
    hobbyId,
  );
  if (currentHobbyError) return jsonError(currentHobbyError.message, 500);

  try {
    const nextPictureUrlSet = new Set(values.picUrls);
    const removedPictureUrls = (currentHobby?.pic_urls ?? []).filter(
      (pictureUrl) => !nextPictureUrlSet.has(pictureUrl),
    );
    await deleteOwnOssObjects(removedPictureUrls, userId, ["hobby"]);
  } catch (deleteError) {
    return jsonError(
      deleteError instanceof Error ? deleteError.message : "删除图片失败",
      500,
    );
  }

  let nextPicUrls = values.picUrls;

  if (currentHobby?.name && currentHobby.name !== values.name) {
    try {
      nextPicUrls = await renameKeptHobbyImages({
        currentImageUrls: currentHobby.pic_urls ?? [],
        nextImageUrls: values.picUrls,
        nextName: values.name,
        userId,
      });
    } catch (renameError) {
      return jsonError(
        renameError instanceof Error
          ? renameError.message
          : "重命名爱好图片失败",
        500,
      );
    }
  }

  const { data, error } = await updateItem(supabase, "hobby", userId, hobbyId, {
    category: values.category ?? supportedHobbyCategories[0],
    name: values.name,
    pic_urls: nextPicUrls,
    price: values.price ?? 0,
    timeStamp: values.timeStamp,
  });

  return error ? jsonError(error.message, 500) : NextResponse.json(data);
}

export async function DELETE(request: Request) {
  const authResult = await requireAuthUserId();
  if (authResult.response) return authResult.response;
  const { userId } = authResult;

  const hobbyId = getPayloadId(
    (await request.json()) as HobbyIdPayload,
    hobbyIdFields,
  );
  if (!hobbyId) return jsonError("缺少爱好标识");

  const supabase = await createClient();
  const { data: currentHobby, error: currentHobbyError } = await getItemPicture(
    supabase,
    "hobby",
    userId,
    hobbyId,
  );
  if (currentHobbyError) return jsonError(currentHobbyError.message, 500);
  if (!currentHobby) return jsonError("爱好不存在", 404);

  try {
    await deleteOwnOssObjects(currentHobby.pic_urls ?? [], userId, ["hobby"]);
  } catch (deleteError) {
    return jsonError(
      deleteError instanceof Error ? deleteError.message : "删除图片失败",
      500,
    );
  }

  const { error } = await deleteItem(supabase, "hobby", userId, hobbyId);
  return error ? jsonError(error.message, 500) : NextResponse.json({ ok: true });
}
