"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { QuestTask } from "@/lib/types";
import { useEffect, useMemo, useState } from "react";
import {
  normalizeCustomTaskExpectedType,
  type CustomTaskExpectedType,
} from "@/lib/custom-task-fields";

type ExpectedType = CustomTaskExpectedType;

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const SUPPORTED_FILE_MIME_TYPES = new Set([
  "image/png",
  "image/jpg",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const SUPPORTED_FILE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "pdf",
  "doc",
  "docx",
]);
const IMAGE_FILE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "webp"]);
const URL_IN_TEXT_REGEX = /(https?:\/\/[^\s]+)/gi;

const getFileExtension = (filename: string) =>
  filename.split(".").pop()?.toLowerCase() || "file";

const isImageFile = (file: File) =>
  file.type.startsWith("image/") ||
  IMAGE_FILE_EXTENSIONS.has(getFileExtension(file.name));

const formatFileSize = (sizeInBytes: number) => {
  if (sizeInBytes < 1024) return `${sizeInBytes} B`;
  const sizeInKb = sizeInBytes / 1024;
  if (sizeInKb < 1024) return `${sizeInKb.toFixed(sizeInKb >= 100 ? 0 : 1)} KB`;
  const sizeInMb = sizeInKb / 1024;
  return `${sizeInMb.toFixed(sizeInMb >= 100 ? 0 : 1)} MB`;
};

type RequiredField = {
  field_id: number;
  field_title: string;
  field_subtitle?: string;
  doc_link?: string;
  expected_type: ExpectedType;
};

type SubmissionField = {
  field_id: number;
  expected_type: ExpectedType;
  value?: string;
  s3_path?: string;
  file?: File | null;
};

type UploadedFileMeta = {
  s3_path: string;
  file_type?: string;
  message?: string;
  original_name: string;
};

interface CustomTaskSubmissionModalProps {
  open: boolean;
  task: QuestTask | null;
  isSubmitting?: boolean;
  onOpenChange: (open: boolean) => void;
  onCancel: () => void;
  onSubmit: (submission: SubmissionField[]) => Promise<void> | void;
}

const toExpectedType = (value: unknown): ExpectedType => {
  return normalizeCustomTaskExpectedType(value);
};

const toFieldId = (value: unknown, fallback: number) => {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const numericMatch = value.trim().match(/\d+/);
    const parsed = numericMatch
      ? Number.parseInt(numericMatch[0], 10)
      : Number.NaN;
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return fallback;
};

const toArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;

  if (typeof value === "string" && value.trim().length > 0) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // Ignore invalid JSON and fallback to empty array.
    }
  }

  return [];
};

const isHttpUrl = (value: string) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const getUrlFileExtension = (url: string) => {
  try {
    const pathname = new URL(url).pathname;
    return pathname.split(".").pop()?.toLowerCase() || "";
  } catch {
    return "";
  }
};

const isImageUrl = (url: string) =>
  IMAGE_FILE_EXTENSIONS.has(getUrlFileExtension(url));

const formatUrlForDisplay = (url: string) => {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname}${parsed.pathname}`.replace(/\/$/, "");
  } catch {
    return url;
  }
};

const getDownloadFileNameFromUrl = (url: string) => {
  try {
    const pathname = new URL(url).pathname;
    const candidate = pathname.split("/").filter(Boolean).pop();
    if (candidate && candidate.trim().length > 0) {
      return decodeURIComponent(candidate);
    }
  } catch {
    // Ignore malformed URLs and fallback to default name.
  }
  return "reference-file";
};

const sanitizeFileName = (value: string) =>
  value.replace(/[\\/:*?"<>|]+/g, "_").trim();

const splitUrlAndTrailingPunctuation = (rawUrl: string) => {
  let url = rawUrl;
  let trailing = "";

  while (url.length > 0) {
    const lastChar = url[url.length - 1];
    if (!").,!?;".includes(lastChar)) break;

    const nextUrl = url.slice(0, -1);
    if (!isHttpUrl(nextUrl)) break;

    url = nextUrl;
    trailing = `${lastChar}${trailing}`;
  }

  return { url, trailing };
};

const renderTextWithLinks = (text: string) =>
  text.split(URL_IN_TEXT_REGEX).map((part, index) => {
    if (!/^https?:\/\//i.test(part)) {
      return <span key={`text-${index}`}>{part}</span>;
    }

    const { url, trailing } = splitUrlAndTrailingPunctuation(part);
    if (!isHttpUrl(url)) {
      return <span key={`text-${index}`}>{part}</span>;
    }

    return (
      <span key={`url-${index}`}>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-blue underline underline-offset-2 hover:text-blue break-all"
        >
          {url}
        </a>
        {trailing}
      </span>
    );
  });

export default function CustomTaskSubmissionModal({
  open,
  task,
  isSubmitting = false,
  onOpenChange,
  onCancel,
  onSubmit,
}: CustomTaskSubmissionModalProps) {
  const requiredFields = useMemo<RequiredField[]>(() => {
    const rawTaskCustomConfig = (task as any)?.task_custom_config;
    const rawTaskCustomConfigFields = toArray(
      rawTaskCustomConfig?.required_fields,
    );
    const rawRequiredFields = toArray((task as any)?.required_fields);
    const rawTaskQuestions = toArray((task as any)?.task_questions);

    const source =
      rawTaskCustomConfigFields.length > 0
        ? rawTaskCustomConfigFields
        : rawRequiredFields.length > 0
          ? rawRequiredFields
          : rawTaskQuestions;
    if (source.length === 0) return [];

    const usedIds = new Set<number>();

    return source.map((field: any, index: number) => {
      const parsedId = toFieldId(
        field?.field_id ?? field?.id ?? field?.question_id,
        index + 1,
      );

      let uniqueFieldId = parsedId;
      while (usedIds.has(uniqueFieldId)) {
        uniqueFieldId += 1;
      }
      usedIds.add(uniqueFieldId);

      return {
        field_id: uniqueFieldId,
        field_title:
          typeof field?.field_title === "string"
            ? field.field_title
            : typeof field?.question === "string"
              ? field.question
              : `Field ${index + 1}`,
        field_subtitle:
          typeof field?.field_subtitle === "string"
            ? field.field_subtitle
            : typeof field?.subtitle === "string"
              ? field.subtitle
              : undefined,
        doc_link:
          typeof field?.doc_link === "string" && field.doc_link.trim().length > 0
            ? field.doc_link.trim()
            : undefined,
        expected_type: toExpectedType(field?.expected_type ?? field?.input_type),
      };
    });
  }, [task]);

  const [textValues, setTextValues] = useState<Record<number, string>>({});
  const [fileValues, setFileValues] = useState<Record<number, File | null>>({});
  const [uploadedFiles, setUploadedFiles] = useState<
    Record<number, UploadedFileMeta | undefined>
  >({});
  const [uploadingFileIds, setUploadingFileIds] = useState<Set<number>>(
    new Set(),
  );
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [downloadingDocFieldIds, setDownloadingDocFieldIds] = useState<
    Set<number>
  >(new Set());
  const [docDownloadErrors, setDocDownloadErrors] = useState<
    Record<number, string>
  >({});
  const filePreviewUrls = useMemo<Record<number, string>>(() => {
    if (typeof window === "undefined") return {};

    const next: Record<number, string> = {};
    Object.entries(fileValues).forEach(([fieldId, file]) => {
      if (!file || !isImageFile(file)) return;
      next[Number(fieldId)] = URL.createObjectURL(file);
    });
    return next;
  }, [fileValues]);

  useEffect(() => {
    return () => {
      Object.values(filePreviewUrls).forEach((previewUrl) => {
        URL.revokeObjectURL(previewUrl);
      });
    };
  }, [filePreviewUrls]);

  useEffect(() => {
    if (!open) return;
    setTextValues({});
    setFileValues({});
    setUploadedFiles({});
    setUploadingFileIds(new Set());
    setErrors({});
    setDownloadingDocFieldIds(new Set());
    setDocDownloadErrors({});
  }, [open, task?.task_id]);

  const handleDocDownload = async (
    fieldId: number,
    downloadUrl: string,
    downloadFileName: string,
  ) => {
    setDocDownloadErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });

    setDownloadingDocFieldIds((prev) => {
      const next = new Set(prev);
      next.add(fieldId);
      return next;
    });

    try {
      const response = await fetch(downloadUrl);
      if (!response.ok) {
        throw new Error("Failed to fetch reference file.");
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = sanitizeFileName(downloadFileName) || "reference-file";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      setDocDownloadErrors((prev) => ({
        ...prev,
        [fieldId]:
          "Unable to download this file directly. Please open the link and save it manually.",
      }));
    } finally {
      setDownloadingDocFieldIds((prev) => {
        const next = new Set(prev);
        next.delete(fieldId);
        return next;
      });
    }
  };

  const isSupportedFile = (file: File) => {
    if (SUPPORTED_FILE_MIME_TYPES.has(file.type)) {
      return true;
    }

    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    return SUPPORTED_FILE_EXTENSIONS.has(extension);
  };

  const uploadFile = async (fieldId: number, file: File) => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/verification/custom-task/upload-file", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });

    const data = await response.json();

    if (!response.ok || !data?.data?.s3_path) {
      throw new Error(
        data?.error || data?.detail || "Failed to upload file. Please try again.",
      );
    }

    setUploadedFiles((prev) => ({
      ...prev,
      [fieldId]: {
        s3_path: data.data.s3_path,
        file_type: data.data.file_type,
        message: data.data.message,
        original_name: file.name,
      },
    }));
  };

  const handleFileChange = async (fieldId: number, file: File | null) => {
    setFileValues((prev) => ({
      ...prev,
      [fieldId]: file,
    }));

    setUploadedFiles((prev) => ({
      ...prev,
      [fieldId]: undefined,
    }));

    setErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });

    if (!file) return;

    if (!isSupportedFile(file)) {
      setErrors((prev) => ({
        ...prev,
        [fieldId]:
          "Unsupported file type. Use PNG, JPG, JPEG, GIF, WEBP, PDF, DOC, or DOCX.",
      }));
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        [fieldId]: "File size must be 10MB or less.",
      }));
      return;
    }

    setUploadingFileIds((prev) => {
      const next = new Set(prev);
      next.add(fieldId);
      return next;
    });

    try {
      await uploadFile(fieldId, file);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to upload file. Please try again.";
      setErrors((prev) => ({
        ...prev,
        [fieldId]: message,
      }));
    } finally {
      setUploadingFileIds((prev) => {
        const next = new Set(prev);
        next.delete(fieldId);
        return next;
      });
    }
  };

  const handleSubmit = async () => {
    const nextErrors: Record<number, string> = {};
    const payload: SubmissionField[] = [];

    requiredFields.forEach((field) => {
      if (field.expected_type === "file_upload") {
        const file = fileValues[field.field_id] ?? null;
        if (!file) {
          nextErrors[field.field_id] = "Please upload the required file.";
          return;
        }
        const uploadedFile = uploadedFiles[field.field_id];
        if (!uploadedFile?.s3_path) {
          nextErrors[field.field_id] =
            "File is not uploaded yet. Please wait for upload to finish.";
          return;
        }

        payload.push({
          field_id: field.field_id,
          expected_type: field.expected_type,
          file: null,
          value: uploadedFile.s3_path,
          s3_path: uploadedFile.s3_path,
        });
        return;
      }

      const value = (textValues[field.field_id] ?? "").trim();
      if (!value) {
        nextErrors[field.field_id] = "This field is required.";
        return;
      }

      payload.push({
        field_id: field.field_id,
        expected_type: field.expected_type,
        value,
      });
    });

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || uploadingFileIds.size > 0) return;

    await onSubmit(payload);
  };

  const taskHeaderTitle =
    (task as any)?.task_custom_config?.task_title ||
    (task as any)?.task_title ||
    "Custom task";
  const taskHeaderDescription =
    (task as any)?.task_custom_config?.description ||
    (task as any)?.task_subtitle ||
    "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl w-full p-0 gap-0 bg-primary-bg border-neutral-border overflow-hidden">
        <DialogTitle className="sr-only">Submit Questionnaire</DialogTitle>

        {/* Scrollable body */}
        <div className="max-h-[88vh] overflow-y-auto flex flex-col">

          {/* ── Header card (Google Forms accent bar style) ── */}
          <div className="relative border-b border-neutral-border">
            {/* accent bar */}
            <div className="h-2 w-full bg-red rounded-t-lg" />
            <div className="px-6 py-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-red mb-1">
                Questionnaire
              </p>
              {taskHeaderTitle && (
                <h2 className="text-lg font-bold text-primary-text leading-snug break-words whitespace-pre-wrap">
                  {renderTextWithLinks(taskHeaderTitle)}
                </h2>
              )}
              {taskHeaderDescription && (
                <p className="mt-1.5 text-sm text-secondary-text leading-relaxed break-words whitespace-pre-wrap">
                  {renderTextWithLinks(taskHeaderDescription)}
                </p>
              )}
              <p className="mt-3 text-[11px] text-tertiary-text">
                Fields marked <span className="text-red font-bold">*</span> are required.
              </p>
            </div>
          </div>

          {/* ── Question cards ── */}
          <div className="flex flex-col gap-3 px-6 py-4">
            {requiredFields.length === 0 && (
              <p className="text-sm text-tertiary-text py-4 text-center">
                No custom fields configured for this task.
              </p>
            )}

            {requiredFields.map((field, index) => {
              const selectedFile = fileValues[field.field_id] ?? null;
              const isSelectedFileImage = selectedFile ? isImageFile(selectedFile) : false;
              const selectedFilePreviewUrl = filePreviewUrls[field.field_id];
              const rawDocLink = field.doc_link?.trim() || "";
              const docPreviewUrl = isHttpUrl(rawDocLink) ? rawDocLink : "";
              const docIsImage = docPreviewUrl ? isImageUrl(docPreviewUrl) : false;
              const docBadge = docPreviewUrl
                ? (getUrlFileExtension(docPreviewUrl) || "link").toUpperCase()
                : "LINK";
              const docDisplayValue = docPreviewUrl
                ? formatUrlForDisplay(docPreviewUrl)
                : rawDocLink;
              const downloadFileName = docPreviewUrl
                ? getDownloadFileNameFromUrl(docPreviewUrl)
                : "reference-file";
              const hasError = !!errors[field.field_id];

              return (
                <div
                  key={field.field_id}
                  className={`rounded-xl border bg-secondary-bg px-5 py-4 transition-colors ${
                    hasError ? "border-red/60" : "border-subtle-border"
                  }`}
                >
                  <div className="flex items-start">
                    {/* Everything else aligns under the title */}
                    <div className="flex-1 min-w-0 space-y-3">
                      {/* Title + subtitle */}
                      <div>
                        <p className="text-sm font-semibold text-primary-text leading-snug break-words">
                          {field.field_title}
                          <span className="ml-1 text-red">*</span>
                        </p>
                        {field.field_subtitle && !field.doc_link && (
                          <p className="mt-0.5 text-xs text-tertiary-text break-words">
                            {field.field_subtitle}
                          </p>
                        )}
                      </div>

                      {/* Reference doc */}
                      {rawDocLink && (
                        <div className="rounded-lg border border-subtle-border bg-primary-bg p-3 space-y-2">
                          {docIsImage ? (
                            <img
                              src={docPreviewUrl}
                              alt="Reference preview"
                              className="max-h-44 w-auto rounded-md border border-subtle-border object-contain"
                            />
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="h-8 min-w-8 px-1 rounded-md border border-subtle-border bg-secondary-bg flex items-center justify-center text-[10px] font-semibold uppercase text-tertiary-text">
                                {docBadge}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs text-primary-text">Reference attached</p>
                                <p className="text-[11px] text-tertiary-text truncate">{docDisplayValue}</p>
                              </div>
                            </div>
                          )}
                          {docPreviewUrl ? (
                            <div className="flex items-center gap-3">
                              <a
                                href={docPreviewUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-secondary-text underline underline-offset-2 hover:text-primary-text"
                              >
                                Open link
                              </a>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDocDownload(field.field_id, docPreviewUrl, downloadFileName)
                                }
                                disabled={downloadingDocFieldIds.has(field.field_id)}
                                className="text-xs text-secondary-text underline underline-offset-2 hover:text-primary-text disabled:opacity-50"
                              >
                                {downloadingDocFieldIds.has(field.field_id) ? "Downloading…" : "Download"}
                              </button>
                            </div>
                          ) : (
                            <p className="text-[11px] text-tertiary-text break-all">{rawDocLink}</p>
                          )}
                          {docDownloadErrors[field.field_id] && (
                            <p className="text-[11px] text-red">{docDownloadErrors[field.field_id]}</p>
                          )}
                        </div>
                      )}

                      {/* Input */}
                      {field.expected_type === "file_upload" ? (
                        <div>
                          <label className="flex flex-col items-center justify-center w-full h-24 rounded-lg border-2 border-dashed border-subtle-border bg-primary-bg cursor-pointer hover:border-red/50 transition-colors">
                            <span className="text-xs text-tertiary-text">
                              {uploadingFileIds.has(field.field_id)
                                ? "Uploading…"
                                : selectedFile
                                ? "Click to change file"
                                : "Click to choose file"}
                            </span>
                            <span className="text-[10px] text-tertiary-text/60 mt-0.5">
                              PNG, JPG, GIF, WEBP, PDF, DOC, DOCX — max 10 MB
                            </span>
                            <input
                              type="file"
                              accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.doc,.docx,image/png,image/jpg,image/jpeg,image/gif,image/webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                              disabled={isSubmitting || uploadingFileIds.has(field.field_id)}
                              onChange={(e) =>
                                handleFileChange(field.field_id, e.target.files?.[0] || null)
                              }
                              className="sr-only"
                            />
                          </label>

                          {!hasError && uploadingFileIds.has(field.field_id) && (
                            <p className="mt-1.5 text-xs text-secondary-text">Uploading file…</p>
                          )}
                          {!hasError && uploadedFiles[field.field_id]?.s3_path && (
                            <p className="mt-1.5 text-xs text-green-text">✓ File uploaded successfully.</p>
                          )}

                          {selectedFile && (
                            <div className="mt-2 rounded-lg border border-subtle-border bg-primary-bg p-2.5">
                              {isSelectedFileImage && selectedFilePreviewUrl ? (
                                <img
                                  src={selectedFilePreviewUrl}
                                  alt={selectedFile.name}
                                  className="max-h-44 w-auto rounded-md border border-subtle-border object-contain"
                                />
                              ) : (
                                <div className="flex items-center gap-2">
                                  <div className="h-8 min-w-8 px-1 rounded-md border border-subtle-border bg-secondary-bg flex items-center justify-center text-[10px] font-semibold uppercase text-tertiary-text">
                                    {getFileExtension(selectedFile.name)}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs text-primary-text truncate">{selectedFile.name}</p>
                                    <p className="text-[11px] text-tertiary-text">{formatFileSize(selectedFile.size)}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <input
                          type={field.expected_type === "numeric" ? "number" : "text"}
                          inputMode={field.expected_type === "numeric" ? "numeric" : "text"}
                          disabled={isSubmitting}
                          value={textValues[field.field_id] || ""}
                          onChange={(e) =>
                            setTextValues((prev) => ({ ...prev, [field.field_id]: e.target.value }))
                          }
                          className={`w-full bg-transparent border-0 border-b-2 px-0 py-2 text-sm text-primary-text placeholder:text-tertiary-text focus:outline-none transition-colors ${
                            hasError ? "border-red" : "border-subtle-border focus:border-red"
                          }`}
                          placeholder={
                            field.field_subtitle?.trim() ||
                            (field.expected_type === "numeric" ? "Enter a number…" : "Your answer")
                          }
                        />
                      )}

                      {/* Error */}
                      {hasError && (
                        <p className="text-xs text-red flex items-center gap-1">
                          <span>⚠</span> {errors[field.field_id]}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Footer ── */}
          <div className="sticky bottom-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-neutral-border bg-primary-bg">
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={isSubmitting}
              size="sm"
              className="min-w-[80px]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || requiredFields.length === 0 || uploadingFileIds.size > 0}
              size="sm"
              className="min-w-[80px]"
            >
              {isSubmitting ? "Submitting…" : "Submit"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
