"use client";

import { UploadOutlined } from "@ant-design/icons";
import type { FormInstance } from "antd";
import {
  Button,
  Checkbox,
  ColorPicker,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Select,
  Typography,
} from "antd";
import { bookCategoryOptions } from "../constant";
import {
  fallbackColor,
  formControlWidthClassName,
  seasons,
  type ClothesCreateFormValues,
} from "./item-edit-types";

export type ItemEditFormProps = {
  bookFileInputRef: React.RefObject<HTMLInputElement | null>;
  bookFileName: string;
  categoryOptions?: { label: string; value: string }[];
  chooseBookFile: (files: ArrayLike<File> | null) => void;
  color: string;
  form: FormInstance<ClothesCreateFormValues>;
  focusPriceInput: (event: React.FocusEvent<HTMLInputElement>) => void;
  hasBookCategory: boolean;
  hasBookFile: boolean;
  hasColor: boolean;
  hasCount: boolean;
  hasDate: boolean;
  hasPrice: boolean;
  hasSeason: boolean;
  hasSelectedCategory: boolean;
  hasUrl: boolean;
  isEditing: boolean;
  itemCategoryOptions?: { label: string; value: number }[];
  itemLabel: string;
  nameDraft: string;
  nameError: string;
  onCategoryHrefChange?: (categoryHref: string) => void;
  onFinish: (values: ClothesCreateFormValues) => void;
  resolvedNamePlaceholder: string;
  selectedCategoryHref?: string;
  setColor: (color: string) => void;
  setNameDraft: (name: string) => void;
  setNameError: (error: string) => void;
  showCategorySelect: boolean;
};

export function ItemEditForm({
  bookFileInputRef,
  bookFileName,
  categoryOptions,
  chooseBookFile,
  color,
  form,
  focusPriceInput,
  hasBookCategory,
  hasBookFile,
  hasColor,
  hasCount,
  hasDate,
  hasPrice,
  hasSeason,
  hasSelectedCategory,
  hasUrl,
  isEditing,
  itemCategoryOptions,
  itemLabel,
  nameDraft,
  nameError,
  onCategoryHrefChange,
  onFinish,
  resolvedNamePlaceholder,
  selectedCategoryHref,
  setColor,
  setNameDraft,
  setNameError,
  showCategorySelect,
}: ItemEditFormProps) {
  const itemFormCategoryOptions = itemCategoryOptions ?? bookCategoryOptions;

  return (
    <div className="flex flex-col">
      <Form
        autoComplete="off"
        colon={false}
        form={form}
        id="clothes-create-form"
        labelAlign="left"
        labelCol={{ flex: "76px" }}
        layout="horizontal"
        onFinish={onFinish}
        requiredMark={false}
        wrapperCol={{ flex: "200px" }}
      >
        {showCategorySelect && categoryOptions?.length ? (
          <Form.Item
            label="分类"
            help={!hasSelectedCategory && nameError ? nameError : undefined}
            validateStatus={
              !hasSelectedCategory && nameError ? "error" : undefined
            }
          >
            <Select
              className={formControlWidthClassName}
              disabled={isEditing}
              onChange={(value) => {
                setNameError("");
                onCategoryHrefChange?.(value);
              }}
              options={categoryOptions}
              placeholder="先选择分类"
              value={selectedCategoryHref}
            />
          </Form.Item>
        ) : null}

        <Form.Item
          label="名称"
          help={nameError || undefined}
          validateStatus={nameError ? "error" : undefined}
        >
          <Input
            autoComplete="off"
            className={formControlWidthClassName}
            name="clothes-create-item-title"
            onChange={(event) => {
              setNameDraft(event.target.value);

              if (nameError) {
                setNameError("");
              }
            }}
            placeholder={`例如：${resolvedNamePlaceholder}`}
            value={nameDraft}
          />
        </Form.Item>

        {hasDate ? (
          <Form.Item
            label="日期"
            name="timeStamp"
            rules={[{ message: "请选择购买日期", required: true }]}
          >
            <DatePicker
              className={formControlWidthClassName}
              format="YYYY-MM-DD"
              placeholder="请选择购买日期"
            />
          </Form.Item>
        ) : null}

        {hasPrice ? (
          <Form.Item
            label="价格"
            name="price"
            rules={[{ message: "请输入价格", required: true }]}
          >
            <InputNumber
              className={formControlWidthClassName}
              min={0}
              onFocus={focusPriceInput}
              precision={2}
              prefix="¥"
            />
          </Form.Item>
        ) : null}

        {hasUrl ? (
          <Form.Item
            label="链接"
            name="url"
            rules={[
              { message: "请输入链接", required: true },
              { type: "url", message: "请输入有效链接" },
            ]}
          >
            <Input
              autoComplete="off"
              className={formControlWidthClassName}
              placeholder="https://example.com"
            />
          </Form.Item>
        ) : null}

        {hasSelectedCategory ? (
          <>
            {hasBookCategory || itemCategoryOptions?.length ? (
              <Form.Item
                label="分类"
                name="category"
                rules={[{ message: "请选择分类", required: true }]}
              >
                <Select<number>
                  className={formControlWidthClassName}
                  options={itemFormCategoryOptions}
                  placeholder="请选择分类"
                />
              </Form.Item>
            ) : null}

            {hasBookFile ? (
              <Form.Item label="文件">
                <div className="flex max-w-full items-center gap-2">
                  <Button
                    icon={<UploadOutlined />}
                    onClick={() => bookFileInputRef.current?.click()}
                  >
                    选择文件
                  </Button>
                  <Typography.Text
                    className="min-w-0 flex-1"
                    ellipsis={{ tooltip: bookFileName || "未选择文件" }}
                    type={bookFileName ? undefined : "secondary"}
                  >
                    {bookFileName || "未选择文件"}
                  </Typography.Text>
                  <input
                    className="hidden!"
                    onChange={(event) => chooseBookFile(event.target.files)}
                    ref={bookFileInputRef}
                    type="file"
                  />
                </div>
              </Form.Item>
            ) : null}

            {hasCount ? (
              <Form.Item
                label="数量"
                name="count"
                rules={[{ message: "请输入数量", required: true }]}
              >
                <InputNumber
                  className={formControlWidthClassName}
                  min={1}
                  precision={0}
                />
              </Form.Item>
            ) : null}

            {hasColor ? (
              <Form.Item label="颜色">
                <div className="flex items-center gap-3">
                  <ColorPicker
                    aria-label={`选择${itemLabel}颜色`}
                    className="clothes-create-color-picker size-8 shrink-0 cursor-pointer rounded border p-0"
                    disabledAlpha
                    onChange={(value) => setColor(value.toHexString())}
                    showText={false}
                    value={color || fallbackColor}
                  />
                  <Input
                    autoComplete="new-password"
                    className={formControlWidthClassName}
                    name="clothes-create-color-text"
                    onChange={(event) => setColor(event.target.value)}
                    placeholder="#rrggbb"
                    value={color}
                  />
                </div>
              </Form.Item>
            ) : null}

            {hasSeason ? (
              <Form.Item
                label="季节"
                name="season"
                rules={[
                  {
                    message: "请选择季节",
                    required: true,
                    type: "array",
                  },
                ]}
              >
                <Checkbox.Group
                  className="clothes-create-season-checkboxes flex w-50 max-w-full flex-nowrap gap-2.5"
                  options={seasons}
                />
              </Form.Item>
            ) : null}
          </>
        ) : null}
      </Form>
    </div>
  );
}
