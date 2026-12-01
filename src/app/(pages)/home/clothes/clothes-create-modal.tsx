"use client";

import { uploadFileToOss, uploadImageToOss } from "@/utils/oss";
import { reqDelete, reqPost, reqPut } from "@/utils/request";
import { DeleteOutlined } from "@ant-design/icons";
import { App, Button, Form, Modal, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useRef, useState } from "react";
import { bookCategoryOptions } from "../constant";
import type { ClothesItem } from "./clothes-type";
import {
  createCroppedImageFile,
  extractAverageColor,
  formatClothesSeasons,
  isHexColor,
  parseClothesSeasons,
  useDraggableModal,
  useImageCrop,
} from "./clothes-utils";
import { ItemEditForm } from "./item-edit-form";
import {
  createNamedImageFileName,
  getClipboardImageFiles,
  getFileNameFromUrl,
  getItemImageUrls,
  seasons,
  type ClothesCreateFormValues,
  type ClothesCreateModalProps,
  type ImageDraft,
  type UploadableDirectory,
} from "./item-edit-types";
import { ImageToolbar, ImageUploader } from "./item-image-uploader";

export { ImageToolbar, ImageUploader } from "./item-image-uploader";
export { ItemEditForm } from "./item-edit-form";

/** 添加衣服弹窗。 */
export function ItemEditDialog({
  apiPath,
  categoryOptions,
  editingClothes,
  hasBookCategory = false,
  hasBookFile = false,
  hasColor = true,
  hasCount = false,
  hasDate = true,
  hasImage = true,
  hasMultipleImages = false,
  hasPrice = true,
  hasSeason = true,
  hasUrl = false,
  itemCategoryOptions,
  itemLabel = "衣服",
  namePlaceholder,
  onCategoryHrefChange,
  onClose,
  onSaved,
  open,
  selectedCategoryHref,
  showCategorySelect = false,
  themeColor,
  uploadDirectory,
}: ClothesCreateModalProps) {
  const { message, modal } = App.useApp();
  const [form] = Form.useForm<ClothesCreateFormValues>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewObjectUrlRef = useRef<string | null>(null);
  const sourceObjectUrlRef = useRef<string | null>(null);
  const uploadAreaRef = useRef<HTMLDivElement>(null);
  const [color, setColor] = useState("");
  const [cropSourceUrl, setCropSourceUrl] = useState("");
  const [imageError, setImageError] = useState("");
  const [isCropImageReady, setIsCropImageReady] = useState(false);
  const [isDragOverUpload, setIsDragOverUpload] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadPasteReady, setIsUploadPasteReady] = useState(false);
  const [imageDrafts, setImageDrafts] = useState<ImageDraft[]>([]);
  const [selectedImageDraftId, setSelectedImageDraftId] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState("");
  const [sourceFileName, setSourceFileName] = useState("");
  const bookFileInputRef = useRef<HTMLInputElement>(null);
  const [bookFile, setBookFile] = useState<File | null>(null);
  const [bookFileName, setBookFileName] = useState("");
  const {
    changeCropScale,
    cropFrameRef,
    cropOffsetX,
    cropOffsetY,
    cropScale,
    dragCrop,
    getCropImageStyle,
    resetCrop,
    setCropImageAspectRatio,
    startDragCrop,
    stopDragCrop,
  } = useImageCrop();
  const {
    drag: dragModal,
    position: modalPosition,
    resetPosition: resetModalPosition,
    startDrag: startDragModal,
    stopDrag: stopDragModal,
  } = useDraggableModal();
  const isEditing = Boolean(editingClothes);
  const shouldChooseCategory = Boolean(
    showCategorySelect && categoryOptions?.length,
  );
  const hasSelectedCategory =
    !shouldChooseCategory || Boolean(selectedCategoryHref);
  const resolvedNamePlaceholder =
    namePlaceholder ??
    (itemLabel === "裤子"
      ? "黑色长裤"
      : itemLabel === "日用品"
        ? "牙膏"
        : "白色短袖");
  const modalWidth = hasImage ? (hasMultipleImages ? 960 : 608) : 360;
  const selectedImageDraft = imageDrafts.find(
    (draft) => draft.id === selectedImageDraftId,
  );

  /** 释放本地图片预览地址。 */
  function revokePreviewObjectUrl() {
    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
      previewObjectUrlRef.current = null;
    }
  }

  /** 释放裁剪源图本地地址。 */
  function revokeSourceObjectUrl() {
    if (sourceObjectUrlRef.current) {
      URL.revokeObjectURL(sourceObjectUrlRef.current);
      sourceObjectUrlRef.current = null;
    }
  }

  function revokeImageDraftObjectUrls() {
    imageDrafts.forEach((draft) => {
      if (draft.file) {
        URL.revokeObjectURL(draft.url);
      }
    });
  }

  /** 重置弹窗中的临时表单状态。 */
  function resetDraft(nextEditingClothes: ClothesItem | null = null) {
    revokePreviewObjectUrl();
    revokeSourceObjectUrl();
    revokeImageDraftObjectUrls();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setColor(nextEditingClothes?.color ?? "");
    resetCrop();
    setCropSourceUrl("");
    setImageError("");
    setIsCropImageReady(false);
    const nextImageDrafts = getItemImageUrls(nextEditingClothes).map(
      (url, index) => ({
        id: `saved-${index}-${url}`,
        sourceFileName: getFileNameFromUrl(url) || `${uploadDirectory}.jpg`,
        url,
      }),
    );

    setImageDrafts(nextImageDrafts);
    setSelectedImageDraftId(nextImageDrafts[0]?.id ?? "");
    setCropSourceUrl(hasMultipleImages ? (nextImageDrafts[0]?.url ?? "") : "");
    setIsCropping(hasMultipleImages && Boolean(nextImageDrafts[0]));
    setIsUploadPasteReady(false);
    setNameDraft(nextEditingClothes?.name ?? "");
    setNameError("");
    setSourceFileName("");
    setBookFile(null);
    setBookFileName(
      hasBookFile && nextEditingClothes?.download_url
        ? getFileNameFromUrl(nextEditingClothes.download_url)
        : "",
    );
    if (bookFileInputRef.current) {
      bookFileInputRef.current.value = "";
    }
    const resolvedItemCategoryOptions = itemCategoryOptions ?? [];

    form.setFieldsValue({
      category:
        hasBookCategory || resolvedItemCategoryOptions.length
        ? (nextEditingClothes?.category ??
          (hasBookCategory
            ? bookCategoryOptions[0].value
            : resolvedItemCategoryOptions[0]?.value))
        : undefined,
      count: hasCount ? (nextEditingClothes?.count ?? 1) : undefined,
      price: hasPrice ? (nextEditingClothes?.price ?? 0) : undefined,
      season: nextEditingClothes?.season
        ? parseClothesSeasons(nextEditingClothes.season)
        : [seasons[0]],
      timeStamp: hasDate
        ? nextEditingClothes?.timeStamp
          ? dayjs(nextEditingClothes.timeStamp)
          : dayjs()
        : undefined,
      url: hasUrl ? (nextEditingClothes?.url ?? "") : undefined,
    });
  }

  /** 关闭前先清理本次上传草稿，避免下次打开时闪过旧图片。 */
  function closeModal() {
    resetDraft();
    onClose();
  }

  useEffect(
    () => () => {
      revokePreviewObjectUrl();
      revokeSourceObjectUrl();
      revokeImageDraftObjectUrls();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    if (!open || !hasMultipleImages) {
      return;
    }

    function pasteDocumentImage(event: ClipboardEvent) {
      if (!event.clipboardData) {
        return;
      }

      const imageFiles = getClipboardImageFiles(event.clipboardData);

      if (!imageFiles.length) {
        return;
      }

      event.preventDefault();
      handleImageChange(imageFiles);
    }

    document.addEventListener("paste", pasteDocumentImage, true);

    return () => {
      document.removeEventListener("paste", pasteDocumentImage, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMultipleImages, open]);

  /** 选择衣服图片后创建预览，并尝试提取主色，参数 files 为用户选择、拖拽或粘贴的文件列表。 */
  async function handleImageChange(files: ArrayLike<File> | null) {
    setIsDragOverUpload(false);
    setIsUploadPasteReady(false);

    const imageFiles = Array.from(files ?? []).filter((item) =>
      item.type.startsWith("image/"),
    );
    const file = imageFiles[0];

    if (!file || !imageFiles.length) {
      setImageError("请选择图片文件");
      return;
    }

    fileInputRef.current?.blur();
    uploadAreaRef.current?.blur();

    if (imageFiles.some((imageFile) => imageFile.size > 5 * 1024 * 1024)) {
      setImageError("图片大小不能超过 5MB");
      return;
    }

    if (hasMultipleImages) {
      const nextDrafts = imageFiles.map((imageFile) => {
        const objectUrl = URL.createObjectURL(imageFile);

        return {
          file: imageFile,
          id: `${imageFile.name}-${imageFile.lastModified}-${objectUrl}`,
          sourceFileName: imageFile.name,
          url: objectUrl,
        };
      });

      setImageDrafts((currentDrafts) => [...currentDrafts, ...nextDrafts]);
      const firstDraft = nextDrafts[0];

      resetCrop();
      setCropSourceUrl(firstDraft?.url ?? "");
      setIsCropping(Boolean(firstDraft));
      setSelectedImageDraftId(firstDraft?.id ?? "");
      setImageError("");
      return;
    }

    revokePreviewObjectUrl();
    revokeSourceObjectUrl();
    setColor("");
    resetCrop();
    setIsCropping(true);
    setImageError("");
    setSourceFileName(file.name);

    const objectUrl = URL.createObjectURL(file);

    sourceObjectUrlRef.current = objectUrl;
    setCropSourceUrl(objectUrl);

    if (!hasColor) {
      return;
    }

    try {
      const extractedColor = await extractAverageColor(objectUrl);

      if (sourceObjectUrlRef.current === objectUrl) {
        setColor(extractedColor);
      }
    } catch {
      if (sourceObjectUrlRef.current === objectUrl) {
        setImageError("图片颜色提取失败，可手动选择颜色");
      }
    }
  }

  /** 文件拖入上传区时保持浏览器不打开图片，并显示上传区高亮。 */
  function dragOverUpload(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOverUpload(true);
  }

  /** 文件离开上传区时取消上传区高亮。 */
  function dragLeaveUpload(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOverUpload(false);
  }

  /** 在上传区释放文件时读取拖拽图片并进入裁剪流程。 */
  function dropUpload(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    handleImageChange(event.dataTransfer.files);
  }

  /** 在上传区粘贴图片时读取剪贴板图片并进入裁剪流程。 */
  function pasteUpload(event: React.ClipboardEvent<HTMLElement>) {
    const imageFiles = getClipboardImageFiles(event.clipboardData);

    if (!imageFiles.length) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    handleImageChange(imageFiles);
  }

  /** 判断当前设备是否更适合点按上传，触屏端无法稳定使用双击选择文件。 */
  function shouldOpenPickerOnUploadClick() {
    return (
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches
    );
  }

  /** 单击上传区时，触屏端打开文件选择器，桌面端只聚焦并标记为可粘贴。 */
  function focusUploadForPaste(event: React.MouseEvent<HTMLDivElement>) {
    if (isCropping) {
      event.preventDefault();
      return;
    }

    if (shouldOpenPickerOnUploadClick()) {
      fileInputRef.current?.click();
      return;
    }

    setIsUploadPasteReady(true);
  }

  /** 双击上传区时打开本地文件选择器。 */
  function openUploadFilePicker(event: React.MouseEvent<HTMLDivElement>) {
    if (isCropping) {
      event.preventDefault();
      return;
    }

    fileInputRef.current?.click();
  }

  function keyDownUpload(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();

    if (!isCropping) {
      fileInputRef.current?.click();
    }
  }

  function startMultiImageCrop(draft?: ImageDraft) {
    resetCrop();
    setCropSourceUrl(draft?.url ?? "");
    setIsCropImageReady(false);
    setIsCropping(Boolean(draft));
  }

  function prepareNewImageDraft() {
    setSelectedImageDraftId("");
    startMultiImageCrop();
    setImageError("");
    setIsUploadPasteReady(true);

    window.requestAnimationFrame(() => {
      uploadAreaRef.current?.focus();
    });
  }

  function selectImageDraft(draftId: string) {
    const draft = imageDrafts.find((item) => item.id === draftId);

    setSelectedImageDraftId(draftId);
    startMultiImageCrop(draft);
  }

  function setImageDraftAsCover(draftId: string) {
    const nextSelectedDraft = imageDrafts.find((item) => item.id === draftId);

    setImageDrafts((currentDrafts) => {
      const draft = currentDrafts.find((item) => item.id === draftId);

      if (!draft) {
        return currentDrafts;
      }

      return [draft, ...currentDrafts.filter((item) => item.id !== draftId)];
    });
    setSelectedImageDraftId(draftId);
    startMultiImageCrop(nextSelectedDraft);
  }

  function removeImageDraft(draftId: string) {
    setImageDrafts((currentDrafts) => {
      const nextDrafts = currentDrafts.filter((draft) => draft.id !== draftId);
      const removedDraft = currentDrafts.find((draft) => draft.id === draftId);

      if (removedDraft?.file) {
        URL.revokeObjectURL(removedDraft.url);
      }

      if (selectedImageDraftId === draftId) {
        setSelectedImageDraftId(nextDrafts[0]?.id ?? "");
        startMultiImageCrop(nextDrafts[0]);
      }

      return nextDrafts;
    });
  }

  function chooseBookFile(files: ArrayLike<File> | null) {
    const file = files?.[0];

    if (!file) {
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setImageError("文件大小不能超过 50MB");
      return;
    }

    setBookFile(file);
    setBookFileName(file.name);
    setImageError("");
  }

  /** 默认价格为 0 时聚焦全选，方便直接覆盖输入。 */
  function focusPriceInput(event: React.FocusEvent<HTMLInputElement>) {
    if (form.getFieldValue("price") !== 0) {
      return;
    }

    const priceInput = event.currentTarget;

    window.requestAnimationFrame(() => {
      priceInput.select();
    });
  }

  /** 提交衣服表单，新增时创建记录，编辑时更新当前记录。 */
  async function submitClothes(values: ClothesCreateFormValues) {
    const currentCropSourceUrl = cropSourceUrl;
    const currentEditingClothes = editingClothes ?? null;
    const clothesName = nameDraft.trim();
    const itemCount = Number(values.count ?? 0);
    const shouldUploadNewImage =
      Boolean(currentCropSourceUrl) && Boolean(sourceObjectUrlRef.current);
    const shouldRequireImage =
      hasImage && !hasBookCategory && !hasMultipleImages;

    if (!hasSelectedCategory) {
      setNameError("请先选择分类");
      return;
    }

    if (!clothesName) {
      setNameError(`请输入${itemLabel}名称`);
      return;
    }

    if (hasCount && (!Number.isFinite(itemCount) || itemCount < 1)) {
      setImageError("请输入有效数量");
      return;
    }

    if (hasDate && !values.timeStamp) {
      setImageError("请选择购买日期");
      return;
    }

    if (
      shouldRequireImage &&
      !shouldUploadNewImage &&
      !currentEditingClothes?.pic_url
    ) {
      setImageError(`请上传${itemLabel}图片`);
      return;
    }

    setIsSaving(true);
    setImageError("");
    setNameError("");

    try {
      let clothesColor = color;
      let picUrl = hasImage ? (currentEditingClothes?.pic_url ?? "") : "";
      let picUrls = hasMultipleImages
        ? imageDrafts.filter((draft) => !draft.file).map((draft) => draft.url)
        : [];
      let downloadUrl = currentEditingClothes?.download_url ?? "";
      let croppedFile: File | null = null;

      if (hasImage && shouldUploadNewImage && currentCropSourceUrl) {
        croppedFile = await createCroppedImageFile({
          cropOffsetX,
          cropOffsetY,
          cropScale,
          imageUrl: currentCropSourceUrl,
          sourceFileName: sourceFileName || `${uploadDirectory}.jpg`,
        });
        const croppedObjectUrl = URL.createObjectURL(croppedFile);

        revokePreviewObjectUrl();
        previewObjectUrlRef.current = croppedObjectUrl;

        if (hasColor && !isHexColor(clothesColor)) {
          clothesColor = await extractAverageColor(croppedObjectUrl);
          setColor(clothesColor);
        }
      }

      if (hasColor && !isHexColor(clothesColor)) {
        setImageError(`请选择${itemLabel}颜色`);
        return;
      }

      if (!hasMultipleImages) {
        closeModal();
      }

      if (croppedFile) {
        picUrl = await uploadImageToOss(croppedFile, {
          directory: uploadDirectory as UploadableDirectory,
          fileName: createNamedImageFileName(clothesName, croppedFile.name),
        });
      }

      if (hasMultipleImages) {
        const nextPicUrls: string[] = [];

        for (const draft of imageDrafts) {
          const shouldCropSelectedDraft =
            draft.id === selectedImageDraft?.id &&
            cropSourceUrl === draft.url &&
            isCropping;

          if (!draft.file && !shouldCropSelectedDraft) {
            nextPicUrls.push(draft.url);
            continue;
          }

          const uploadFile = shouldCropSelectedDraft
            ? await createCroppedImageFile({
                cropOffsetX,
                cropOffsetY,
                cropScale,
                imageUrl: draft.url,
                sourceFileName: draft.sourceFileName,
              })
            : draft.file;

          if (!uploadFile) {
            continue;
          }

          nextPicUrls.push(
            await uploadImageToOss(uploadFile, {
              directory: uploadDirectory as UploadableDirectory,
              fileName: createNamedImageFileName(
                clothesName,
                uploadFile.name || draft.sourceFileName,
              ),
              replaceFileUrl:
                shouldCropSelectedDraft && !draft.file ? draft.url : undefined,
            }),
          );
        }

        picUrls = nextPicUrls;
        closeModal();
      }

      if (hasBookFile && bookFile) {
        downloadUrl = await uploadFileToOss(bookFile, {
          directory: "books",
        });
      }

      const clothesPayload: {
        category?: number;
        color?: string;
        count?: number;
        download_url?: string;
        name: string;
        pic_url?: string;
        pic_urls?: string[];
        price?: number;
        season?: string;
        timeStamp?: string;
        url?: string;
      } = {
        name: clothesName,
      };

      if (hasMultipleImages) {
        clothesPayload.pic_urls = picUrls;
      } else if (hasImage) {
        clothesPayload.pic_url = picUrl;
      }

      if (hasPrice) {
        clothesPayload.price = Number((values.price ?? 0).toFixed(2));
      }

      if (hasDate && values.timeStamp) {
        clothesPayload.timeStamp = values.timeStamp.format("YYYY-MM-DD");
      }

      if (hasColor) {
        clothesPayload.color = clothesColor;
      }

      if (hasBookCategory) {
        clothesPayload.category =
          values.category ?? bookCategoryOptions[0].value;
      }

      if (hasBookFile) {
        clothesPayload.download_url = downloadUrl;
      }

      if (itemCategoryOptions?.length) {
        clothesPayload.category =
          values.category ?? itemCategoryOptions[0].value;
      }

      if (hasSeason) {
        clothesPayload.season = formatClothesSeasons(values.season ?? []);
      }

      if (hasCount) {
        clothesPayload.count = Math.floor(itemCount);
      }

      if (hasUrl) {
        clothesPayload.url = values.url?.trim() ?? "";
      }

      if (currentEditingClothes) {
        await reqPut(apiPath, {
          data: {
            ...clothesPayload,
            c_id: currentEditingClothes.c_id,
          },
        });
      } else {
        await reqPost(apiPath, {
          data: clothesPayload,
        });
      }

      onSaved?.();
      message.success("保存成功");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : `保存${itemLabel}信息失败`;

      setImageError(errorMessage);
      message.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  }

  function confirmDeleteClothes() {
    const currentEditingClothes = editingClothes ?? null;

    if (!currentEditingClothes) {
      return;
    }

    modal.confirm({
      cancelText: "取消",
      content: `删除后会同时删除${itemLabel}图片，且无法恢复。`,
      okButtonProps: { danger: true },
      okText: "删除",
      onOk: async () => {
        setIsDeleting(true);

        try {
          await reqDelete(apiPath, {
            data: {
              c_id: currentEditingClothes.c_id,
            },
          });
          closeModal();
          onSaved?.();
          message.success("删除成功");
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : `删除${itemLabel}失败`;

          message.error(errorMessage);
          throw error;
        } finally {
          setIsDeleting(false);
        }
      },
      title: `删除${itemLabel}`,
    });
  }

  return (
    <Modal
      afterOpenChange={(nextOpen) => {
        if (nextOpen) {
          resetModalPosition();
          resetDraft(editingClothes ?? null);
        }
      }}
      centered
      className="clothes-create-modal"
      destroyOnHidden
      footer={null}
      mask={{ closable: false }}
      modalRender={(modal) => (
        <div
          style={
            {
              "--clothes-create-theme-color": themeColor,
              marginLeft: modalPosition.x,
              marginTop: modalPosition.y,
            } as React.CSSProperties
          }
        >
          {modal}
        </div>
      )}
      onCancel={closeModal}
      open={open}
      title={
        <div
          className="cursor-move select-none"
          onPointerCancel={stopDragModal}
          onPointerDown={startDragModal}
          onPointerMove={dragModal}
          onPointerUp={stopDragModal}
        >
          {isEditing
            ? `编辑${itemLabel}`
            : `添加${hasSelectedCategory ? itemLabel : ""}`}
        </div>
      }
      width={modalWidth}
    >
      <div
        className={
          hasImage
            ? hasMultipleImages
              ? "grid grid-cols-[minmax(0,1.1fr)_1px_minmax(300px,0.9fr)] gap-x-8 gap-y-4 pt-4 max-sm:grid-cols-1"
              : "grid grid-cols-[260px_276px] gap-x-6 gap-y-2 pt-4 max-sm:grid-cols-1"
            : "grid grid-cols-[276px] gap-y-2 pt-4"
        }
      >
        {hasImage ? (
          <ImageUploader
            cropFrameRef={cropFrameRef}
            cropSourceUrl={cropSourceUrl}
            dragCrop={dragCrop}
            dragLeaveUpload={dragLeaveUpload}
            dragOverUpload={dragOverUpload}
            dropUpload={dropUpload}
            editingClothes={editingClothes}
            fileInputRef={fileInputRef}
            focusUploadForPaste={focusUploadForPaste}
            getCropImageStyle={getCropImageStyle}
            handleImageChange={handleImageChange}
            hasMultipleImages={hasMultipleImages}
            imageDrafts={imageDrafts}
            isCropImageReady={isCropImageReady}
            isCropping={isCropping}
            isDragOverUpload={isDragOverUpload}
            isUploadPasteReady={isUploadPasteReady}
            itemLabel={itemLabel}
            keyDownUpload={keyDownUpload}
            openUploadFilePicker={openUploadFilePicker}
            pasteUpload={pasteUpload}
            prepareNewImageDraft={prepareNewImageDraft}
            removeImageDraft={removeImageDraft}
            selectedImageDraft={selectedImageDraft}
            selectImageDraft={selectImageDraft}
            setCropImageAspectRatio={setCropImageAspectRatio}
            setIsCropImageReady={setIsCropImageReady}
            setImageDraftAsCover={setImageDraftAsCover}
            setIsUploadPasteReady={setIsUploadPasteReady}
            startDragCrop={startDragCrop}
            stopDragCrop={stopDragCrop}
            uploadAreaRef={uploadAreaRef}
          />
        ) : null}

        {hasMultipleImages ? <span className="clothes-create-divider" /> : null}

        <ItemEditForm
          categoryOptions={categoryOptions}
          color={color}
          form={form}
          focusPriceInput={focusPriceInput}
          bookFileInputRef={bookFileInputRef}
          bookFileName={bookFileName}
          chooseBookFile={chooseBookFile}
          hasBookCategory={hasBookCategory}
          hasBookFile={hasBookFile}
          hasColor={hasColor}
          hasCount={hasCount}
          hasDate={hasDate}
          hasPrice={hasPrice}
          hasSeason={hasSeason}
          hasSelectedCategory={hasSelectedCategory}
          hasUrl={hasUrl}
          isEditing={isEditing}
          itemLabel={itemLabel}
          itemCategoryOptions={itemCategoryOptions}
          nameDraft={nameDraft}
          nameError={nameError}
          onCategoryHrefChange={onCategoryHrefChange}
          onFinish={submitClothes}
          resolvedNamePlaceholder={resolvedNamePlaceholder}
          selectedCategoryHref={selectedCategoryHref}
          setColor={setColor}
          setNameDraft={setNameDraft}
          setNameError={setNameError}
          showCategorySelect={showCategorySelect}
        />
        <div
          className={
            hasImage
              ? hasMultipleImages
                ? "col-span-full grid grid-cols-[minmax(0,1.1fr)_1px_minmax(300px,0.9fr)] items-center gap-x-8 gap-y-2 max-sm:grid-cols-1"
                : "col-span-full grid grid-cols-[260px_276px] items-center gap-x-6 gap-y-2 max-sm:grid-cols-1"
              : "col-span-full grid gap-y-2"
          }
        >
          {hasImage && !hasMultipleImages ? (
            <ImageToolbar
              changeCropScale={changeCropScale}
              cropScale={cropScale}
              cropSourceUrl={cropSourceUrl}
              fileInputRef={fileInputRef}
              imageError={imageError}
              isCropping={isCropping}
            />
          ) : hasMultipleImages ? (
            imageError ? (
              <Typography.Text className="text-xs" type="danger">
                {imageError}
              </Typography.Text>
            ) : hasMultipleImages && selectedImageDraft && cropSourceUrl && isCropping ? (
              <ImageToolbar
                changeCropScale={changeCropScale}
                cropScale={cropScale}
                cropSourceUrl={cropSourceUrl}
                fileInputRef={fileInputRef}
                imageError={imageError}
                isCropping={isCropping}
              />
            ) : (
              <Typography.Text className="text-xs" type="secondary">
                共 {imageDrafts.length} 张图片
              </Typography.Text>
            )
          ) : null}
          {!hasImage && imageError ? (
            <Typography.Text className="text-xs" type="danger">
              {imageError}
            </Typography.Text>
          ) : null}
          <div
            className={
              isEditing ? "flex justify-between gap-3" : "flex justify-end gap-3"
            }
          >
            {isEditing ? (
              <Button
                danger
                icon={<DeleteOutlined />}
                loading={isDeleting}
                onClick={confirmDeleteClothes}
              >
                删除
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-3">
              <Button onClick={closeModal}>取消</Button>
              <Button
                form="clothes-create-form"
                htmlType="submit"
                loading={isSaving}
                type="primary"
              >
                保存
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export const ClothesCreateModal = ItemEditDialog;
