import type { Dayjs } from "dayjs";
import type { ItemCategoryOption } from "../constant";
import type { ClothesItem } from "./clothes-type";

/** 添加/编辑物品弹窗接收的属性。 */
export type ClothesCreateModalProps = {
  /** 新增和编辑接口地址。 */
  apiPath: string;
  /** 正在编辑的物品；为空时表示新增。 */
  editingClothes?: ClothesItem | null;
  /** 是否展示图书分类字段。 */
  hasBookCategory?: boolean;
  /** 是否展示图书文件上传字段。 */
  hasBookFile?: boolean;
  /** 是否展示颜色字段。 */
  hasColor?: boolean;
  /** 是否展示购买日期字段。 */
  hasDate?: boolean;
  /** 是否展示图片上传区域。 */
  hasImage?: boolean;
  /** 是否允许同一条记录管理多张图片。 */
  hasMultipleImages?: boolean;
  /** 是否展示价格字段。 */
  hasPrice?: boolean;
  /** 是否展示季节字段。 */
  hasSeason?: boolean;
  /** 是否展示数量字段。 */
  hasCount?: boolean;
  /** 是否展示链接字段。 */
  hasUrl?: boolean;
  /** 物品名称文案，用于表单提示。 */
  itemLabel?: string;
  /** 名称输入框示例。 */
  namePlaceholder?: string;
  /** 弹窗是否打开。 */
  open: boolean;
  /** 当前主页主题色，用于弹窗内选中态。 */
  themeColor: string;
  /** OSS 上传目录。 */
  uploadDirectory:
    | "clothes"
    | "pants"
    | "toiletries"
    | "books"
    | "hobby"
    | "cosmetic"
    | "skincare"
    | "blog";
  categoryOptions?: { label: string; value: string }[];
  itemCategoryOptions?: ItemCategoryOption[];
  showCategorySelect?: boolean;
  selectedCategoryHref?: string;
  onCategoryHrefChange?: (categoryHref: string) => void;
  /** 关闭弹窗。 */
  onClose: () => void;
  /** 保存成功后的回调。 */
  onSaved?: () => void;
};

/** 物品编辑表单字段。 */
export type ClothesCreateFormValues = {
  /** 物品分类。 */
  category?: number;
  /** 数量。 */
  count?: number | null;
  /** 购买日期。 */
  timeStamp?: Dayjs;
  /** 价格。 */
  price?: number;
  /** 季节。 */
  season?: string[];
  /** 外部链接。 */
  url?: string;
};

export type UploadableDirectory = Exclude<
  ClothesCreateModalProps["uploadDirectory"],
  "blog"
>;

export type ImageDraft = {
  file?: File;
  id: string;
  sourceFileName: string;
  url: string;
};

export const seasons = ["春", "夏", "秋", "冬"];
export const formControlWidthClassName = "w-50 max-w-full";
export const fallbackColor = "#8b8b8b";

export function getFileNameFromUrl(fileUrl: string) {
  try {
    const pathname = new URL(fileUrl).pathname;

    return decodeURIComponent(pathname.split("/").pop() ?? "");
  } catch {
    return fileUrl.split("/").pop() ?? "";
  }
}

export function createNamedImageFileName(
  itemName: string,
  sourceFileName: string,
) {
  const extension = sourceFileName.includes(".")
    ? sourceFileName.split(".").pop()
    : "png";

  return `${itemName.trim() || "image"}.${extension || "png"}`;
}

export function getItemImageUrls(item?: ClothesItem | null) {
  if (item?.pic_urls?.length) {
    return item.pic_urls;
  }

  return item?.pic_url ? [item.pic_url] : [];
}

export function getClipboardImageFiles(clipboardData: DataTransfer) {
  const itemFiles = Array.from(clipboardData.items ?? [])
    .filter((item) => item.type.startsWith("image/"))
    .map((item) => item.getAsFile())
    .filter((file): file is File => Boolean(file));

  if (itemFiles.length) {
    return itemFiles;
  }

  return Array.from(clipboardData.files ?? []).filter((file) =>
    file.type.startsWith("image/"),
  );
}
