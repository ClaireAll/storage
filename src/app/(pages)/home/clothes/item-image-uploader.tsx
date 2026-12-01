"use client";

import { OverlayScrollArea } from "@/app/(pages)/common/overlay-scrollbar";
import {
  DeleteOutlined,
  PlusOutlined,
  StarOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { Button, Slider, Tooltip, Typography } from "antd";
import type { ClothesItem } from "./clothes-type";
import type { ImageDraft } from "./item-edit-types";

export type ImageUploaderProps = {
  cropFrameRef: React.RefObject<HTMLDivElement | null>;
  cropSourceUrl: string;
  dragCrop: (event: React.PointerEvent<HTMLDivElement>) => void;
  dragLeaveUpload: (event: React.DragEvent<HTMLDivElement>) => void;
  dragOverUpload: (event: React.DragEvent<HTMLDivElement>) => void;
  dropUpload: (event: React.DragEvent<HTMLDivElement>) => void;
  editingClothes?: ClothesItem | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  focusUploadForPaste: (event: React.MouseEvent<HTMLDivElement>) => void;
  getCropImageStyle: () => React.CSSProperties;
  handleImageChange: (files: ArrayLike<File> | null) => void;
  hasMultipleImages: boolean;
  imageDrafts: ImageDraft[];
  isCropImageReady: boolean;
  isCropping: boolean;
  isDragOverUpload: boolean;
  isUploadPasteReady: boolean;
  itemLabel: string;
  keyDownUpload: (event: React.KeyboardEvent<HTMLDivElement>) => void;
  openUploadFilePicker: (event: React.MouseEvent<HTMLDivElement>) => void;
  pasteUpload: (event: React.ClipboardEvent<HTMLElement>) => void;
  prepareNewImageDraft: () => void;
  removeImageDraft: (draftId: string) => void;
  selectedImageDraft?: ImageDraft;
  selectImageDraft: (draftId: string) => void;
  setCropImageAspectRatio: (aspectRatio: number) => void;
  setIsCropImageReady: (isReady: boolean) => void;
  setImageDraftAsCover: (draftId: string) => void;
  setIsUploadPasteReady: (isReady: boolean) => void;
  startDragCrop: (event: React.PointerEvent<HTMLDivElement>) => void;
  stopDragCrop: (event: React.PointerEvent<HTMLDivElement>) => void;
  uploadAreaRef: React.RefObject<HTMLDivElement | null>;
};

export function ImageUploader({
  cropFrameRef,
  cropSourceUrl,
  dragCrop,
  dragLeaveUpload,
  dragOverUpload,
  dropUpload,
  editingClothes,
  fileInputRef,
  focusUploadForPaste,
  getCropImageStyle,
  handleImageChange,
  hasMultipleImages,
  imageDrafts,
  isCropImageReady,
  isCropping,
  isDragOverUpload,
  isUploadPasteReady,
  itemLabel,
  keyDownUpload,
  openUploadFilePicker,
  pasteUpload,
  prepareNewImageDraft,
  removeImageDraft,
  selectedImageDraft,
  selectImageDraft,
  setCropImageAspectRatio,
  setIsCropImageReady,
  setImageDraftAsCover,
  setIsUploadPasteReady,
  startDragCrop,
  stopDragCrop,
  uploadAreaRef,
}: ImageUploaderProps) {
  const selectedImageDraftIndex = selectedImageDraft
    ? imageDrafts.findIndex((draft) => draft.id === selectedImageDraft.id)
    : -1;
  const isSelectedImageCover = selectedImageDraftIndex === 0;

  if (hasMultipleImages) {
    return (
      <div
        className="clothes-multi-image-uploader space-y-3"
        onClick={() => uploadAreaRef.current?.focus()}
        onDragLeave={dragLeaveUpload}
        onDragOver={dragOverUpload}
        onDrop={dropUpload}
        onKeyDown={keyDownUpload}
        onPaste={pasteUpload}
        ref={uploadAreaRef}
        role="button"
        tabIndex={0}
      >
        <div
          className={`clothes-multi-image-preview relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg border ${
            !selectedImageDraft ? "is-empty border-dashed" : ""
          } ${isDragOverUpload ? "is-drag-over" : ""} ${
            isUploadPasteReady ? "is-paste-ready" : ""
          }`}
          onClick={focusUploadForPaste}
          onDoubleClick={openUploadFilePicker}
          onPaste={pasteUpload}
        >
          {selectedImageDraft ? (
            <>
              {cropSourceUrl && isCropping ? (
                <div
                  className="clothes-multi-image-crop relative size-full cursor-grab touch-none overflow-hidden active:cursor-grabbing"
                  onPointerCancel={stopDragCrop}
                  onPointerDown={startDragCrop}
                  onPointerMove={dragCrop}
                  onPointerUp={stopDragCrop}
                  ref={cropFrameRef}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={`${itemLabel}调整预览`}
                    className={
                      isCropImageReady
                        ? "pointer-events-none absolute left-1/2 top-1/2 max-h-none max-w-none select-none"
                        : "pointer-events-none size-full object-cover select-none"
                    }
                    key={cropSourceUrl}
                    onLoad={(event) => {
                      const image = event.currentTarget;

                      if (image.naturalWidth && image.naturalHeight) {
                        setCropImageAspectRatio(
                          image.naturalWidth / image.naturalHeight,
                        );
                        setIsCropImageReady(true);
                      }
                    }}
                    src={cropSourceUrl}
                    style={isCropImageReady ? getCropImageStyle() : undefined}
                  />
                  <span className="pointer-events-none absolute inset-0 border-2 border-white/80 shadow-[inset_0_0_0_9999px_rgb(0_0_0/12%)]" />
                </div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  alt={`${itemLabel}封面预览`}
                  className="size-full object-cover"
                  src={selectedImageDraft.url}
                />
              )}
              <span className="clothes-multi-image-cover-badge absolute right-3 top-3 rounded-lg px-2.5 py-1 text-[13px] font-semibold">
                封面
              </span>
              <div className="clothes-multi-image-preview-toolbar absolute inset-x-0 bottom-0 flex justify-center gap-4.5 p-2.5">
                {!isSelectedImageCover ? (
                  <Button
                    icon={<StarOutlined />}
                    onClick={() => setImageDraftAsCover(selectedImageDraft.id)}
                    size="small"
                    type="text"
                  >
                    设为封面
                  </Button>
                ) : null}
                <Button
                  icon={<DeleteOutlined />}
                  onClick={() => removeImageDraft(selectedImageDraft.id)}
                  size="small"
                  type="text"
                >
                  删除
                </Button>
              </div>
            </>
          ) : (
            <button
              className="clothes-multi-image-empty inline-flex cursor-pointer flex-col items-center gap-2 border-0 bg-transparent text-sm font-semibold"
              type="button"
            >
              <PlusOutlined className="text-2xl" />
              双击 / 拖拽 / 粘贴上传
            </button>
          )}
        </div>
        <OverlayScrollArea
          className="clothes-multi-image-strip"
          horizontal
          vertical={false}
          viewportClassName="flex gap-2.5 pb-0.5"
        >
          {imageDrafts.map((draft, index) => (
            <button
              className={`clothes-multi-image-thumb relative size-18 flex-[0_0_72px] cursor-pointer overflow-hidden rounded-lg border ${
                draft.id === selectedImageDraft?.id ? "is-active" : ""
              }`}
              key={draft.id}
              onClick={() => selectImageDraft(draft.id)}
              type="button"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={`${itemLabel}图片 ${index + 1}`}
                className="size-full object-cover"
                src={draft.url}
              />
              {index === 0 ? (
                <span className="clothes-multi-image-thumb-cover absolute left-1 top-1 rounded-[5px] px-1.25 py-px text-[11px]">
                  封面
                </span>
              ) : null}
              <span
                className="clothes-multi-image-thumb-delete absolute right-1 top-1 inline-flex size-4.5 items-center justify-center rounded-full"
                onClick={(event) => {
                  event.stopPropagation();
                  removeImageDraft(draft.id);
                }}
              >
                <DeleteOutlined />
              </span>
            </button>
          ))}
          <button
            className="clothes-multi-image-add relative inline-flex size-18 flex-[0_0_72px] cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed text-[22px]"
            onClick={prepareNewImageDraft}
            type="button"
          >
            <PlusOutlined />
          </button>
        </OverlayScrollArea>
        <input
          accept="image/*"
          className="hidden"
          multiple
          onChange={(event) => handleImageChange(event.target.files)}
          ref={fileInputRef}
          type="file"
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="w-full">
        <div
          aria-label={`${itemLabel}图片上传区域`}
          className={`clothes-create-upload flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg border border-dashed text-sm transition-colors ${
            isDragOverUpload ? "is-drag-over" : ""
          } ${isUploadPasteReady ? "is-paste-ready" : ""}`}
          onBlur={() => setIsUploadPasteReady(false)}
          onClick={focusUploadForPaste}
          onDoubleClick={openUploadFilePicker}
          onDragLeave={dragLeaveUpload}
          onDragOver={dragOverUpload}
          onDrop={dropUpload}
          onKeyDown={keyDownUpload}
          onPaste={pasteUpload}
          ref={uploadAreaRef}
          role="button"
          tabIndex={0}
        >
          {cropSourceUrl && isCropping ? (
            <div
              className="relative size-full cursor-grab touch-none overflow-hidden active:cursor-grabbing"
              onPointerCancel={stopDragCrop}
              onPointerDown={startDragCrop}
              onPointerMove={dragCrop}
              onPointerUp={stopDragCrop}
              ref={cropFrameRef}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={`${itemLabel}裁剪预览`}
                className="pointer-events-none absolute left-1/2 top-1/2 max-h-none max-w-none select-none"
                onLoad={(event) => {
                  const image = event.currentTarget;

                  if (image.naturalWidth && image.naturalHeight) {
                    setCropImageAspectRatio(
                      image.naturalWidth / image.naturalHeight,
                    );
                  }
                }}
                src={cropSourceUrl}
                style={getCropImageStyle()}
              />
              <span className="pointer-events-none absolute inset-0 border-2 border-white/80 shadow-[inset_0_0_0_9999px_rgb(0_0_0/12%)]" />
            </div>
          ) : editingClothes?.pic_url ? (
            <span className="relative size-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={editingClothes.name}
                className="size-full object-cover"
                src={editingClothes.pic_url}
              />
              <span className="absolute inset-x-0 bottom-0 bg-black/55 px-2 py-1.5 text-xs text-white">
                双击 / 拖拽 / 粘贴更换
              </span>
            </span>
          ) : (
            <span className="flex flex-col items-center gap-2">
              <UploadOutlined className="text-2xl" />
              双击 / 拖拽 / 粘贴上传
            </span>
          )}
        </div>
      </div>
      <input
        accept="image/*"
        className="hidden"
        onChange={(event) => handleImageChange(event.target.files)}
        ref={fileInputRef}
        type="file"
      />
    </div>
  );
}

export type ImageToolbarProps = {
  changeCropScale: (value: number) => void;
  cropScale: number;
  cropSourceUrl: string;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  imageError: string;
  isCropping: boolean;
};

export function ImageToolbar({
  changeCropScale,
  cropScale,
  cropSourceUrl,
  fileInputRef,
  imageError,
  isCropping,
}: ImageToolbarProps) {
  return (
    <div className="h-8">
      {cropSourceUrl && isCropping ? (
        <div className="clothes-create-crop-toolbar grid max-w-full grid-cols-[44px_minmax(0,1fr)_32px] items-center gap-2 rounded-md">
          <Typography.Text type="secondary">缩放</Typography.Text>
          <Slider
            max={2.5}
            min={1}
            onChange={changeCropScale}
            step={0.01}
            value={cropScale}
          />
          <Tooltip title="重新选择">
            <Button
              aria-label="重新选择"
              icon={<UploadOutlined />}
              onClick={() => fileInputRef.current?.click()}
              size="small"
            />
          </Tooltip>
        </div>
      ) : imageError ? (
        <Typography.Text type="danger">{imageError}</Typography.Text>
      ) : null}
    </div>
  );
}
