import {
  deleteOwnOssObject,
  type DeleteOwnOssObjectDirectory,
} from "@/utils/oss-server";
import { NextResponse } from "next/server";
import { auth } from "../../../../auth";

export type ItemIdField = "b_id" | "c_id" | "h_id" | "p_id" | "s_id" | "t_id";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ message }, { status });
}

export async function requireAuthUserId(): Promise<
  | { response: NextResponse<{ message: string }>; userId: null }
  | { response: null; userId: string }
> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { response: jsonError("请先登录", 401), userId: null };
  }

  return { response: null, userId };
}

export function isDateString(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function parsePrice(value: unknown) {
  return typeof value === "number" && Number.isFinite(value)
    ? Number(value.toFixed(2))
    : null;
}

export function parseCategory(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

export function parseCount(value: unknown) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.floor(value)
    : null;
}

export function getPayloadId(
  payload: Partial<Record<ItemIdField, string | number>>,
  idFields: readonly ItemIdField[],
) {
  for (const field of idFields) {
    const value = payload[field];

    if (typeof value === "number" || typeof value === "string") {
      const id = String(value).trim();

      if (id) {
        return id;
      }
    }
  }

  return "";
}

export async function deleteOwnOssObjects(
  urls: Array<string | null | undefined>,
  userId: string,
  allowedDirectories: DeleteOwnOssObjectDirectory[],
) {
  for (const url of urls) {
    if (url) {
      await deleteOwnOssObject(url, userId, allowedDirectories);
    }
  }
}
