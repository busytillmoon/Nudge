"use client";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CUSTOM_TASK_EXPECTED_TYPES, TASK_TYPES } from "@/lib/types";
import {
  normalizeCustomTaskExpectedType,
  type CustomTaskExpectedType,
} from "@/lib/custom-task-fields";
import { normalizeXHandle } from "@/lib/x-handle";
import { ChevronDown, Eye, InfoIcon, Pencil, Plus, Search, Trash2, UploadCloud, X } from "@/components/icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CampaignUserPreviewModal } from "./campaign-user-preview-modal";

// Add debounce function
function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

interface KOL {
  author_handle: string;
  name: string;
  score: number;
  followers: number;
  smart_followers: number;
  avg_views: number;
  profile_image_url: string;
}

type CustomRequiredField = {
  field_id: number;
  field_title: string;
  field_subtitle: string;
  expected_type: CustomTaskExpectedType;
  doc_link?: string;
};

const REQUIRED_ASTERISK_CLASS = "text-red";

type FormLabelProps = {
  children: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  infoTooltip?: string;
  infoTooltipPosition?: "leading" | "trailing";
  className?: string;
};

const FormLabel = ({
  children,
  htmlFor,
  required = false,
  infoTooltip,
  infoTooltipPosition = "trailing",
  className = "",
}: FormLabelProps) => {
  const baseClass = infoTooltip
    ? "flex items-center text-sm font-medium text-primary-text mb-2"
    : "block text-sm font-medium text-primary-text mb-2";

  return (
    <label htmlFor={htmlFor} className={`${baseClass} ${className}`.trim()}>
      {infoTooltip && infoTooltipPosition === "leading" && (
        <span className="mr-1.5 inline-flex items-center">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="Field info"
                  className="inline-flex items-center text-tertiary-text hover:text-primary-text transition-colors"
                >
                  <InfoIcon className="w-3.5 h-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{infoTooltip}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </span>
      )}
      <span className="inline-flex items-center">
        <span>{children}</span>
        {required && (
          <span className={REQUIRED_ASTERISK_CLASS} aria-hidden="true">
            *
          </span>
        )}
      </span>
      {infoTooltip && infoTooltipPosition === "trailing" && (
        <span className="ml-1.5 inline-flex items-center">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="Field info"
                  className="inline-flex items-center text-tertiary-text hover:text-primary-text transition-colors"
                >
                  <InfoIcon className="w-3.5 h-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{infoTooltip}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </span>
      )}
    </label>
  );
};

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

const parseCustomFieldId = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const numericMatch = trimmed.match(/\d+/);
    if (!numericMatch) return null;

    const parsed = Number.parseInt(numericMatch[0], 10);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return null;
};

const generateFieldId = () => Date.now() + Math.floor(Math.random() * 1_000_000);

const createEmptyCustomField = (): CustomRequiredField => ({
  field_id: generateFieldId(),
  field_title: "",
  field_subtitle: "",
  expected_type: "text",
});

// Local Modal component to match the one used in the parent file
const Modal = ({
  isOpen,
  onClose,
  title,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-secondary-bg border border-subtle-border rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden transform transition-all duration-300 scale-95 animate-in fade-in-0 zoom-in-95">
        <div className="flex justify-between items-center p-5 border-b border-subtle-border">
          <h2 className="text-xl font-bold text-primary-text">{title}</h2>
          <button
            onClick={onClose}
            className="text-tertiary-text hover:text-primary-text transition-colors p-1.5 rounded-lg hover:bg-tertiary-bg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto max-h-[calc(90vh-80px)]">{children}</div>
      </div>
    </div>
  );
};

// Utility function to extract tweet ID from various tweet URL formats
const extractTweetId = (input: string): string => {
  if (!input) return input;

  // If it's already just a numeric ID, return as is
  if (/^\d+$/.test(input.trim())) {
    return input.trim();
  }

  // Handle various Twitter/X URL formats
  const urlPatterns = [
    /(?:https?:\/\/)?(?:www\.)?(?:twitter\.com|x\.com)\/\w+\/status\/(\d+)/,
    /(?:https?:\/\/)?(?:www\.)?(?:twitter\.com|x\.com)\/i\/status\/(\d+)/,
    /(?:https?:\/\/)?(?:www\.)?(?:twitter\.com|x\.com)\/status\/(\d+)/,
  ];

  for (const pattern of urlPatterns) {
    const match = input.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  // If no pattern matches, return the original input (user might have entered something else)
  return input.trim();
};

interface AddTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTask: (task: any) => void;
  editingTask?: any;
  editingTaskIndex?: number;
  onEditTask?: (task: any, index: number) => void;
  defaultHandle?: string;
}

export const AddTaskModal = ({
  isOpen,
  onClose,
  onAddTask,
  editingTask,
  editingTaskIndex,
  onEditTask,
  defaultHandle = "",
}: AddTaskModalProps) => {
  const isEditMode =
    editingTask !== undefined && editingTaskIndex !== undefined;
  const normalizedDefaultHandle = normalizeXHandle(defaultHandle);
  const [taskType, setTaskType] = useState(Object.keys(TASK_TYPES)[0]);
  const [taskData, setTaskData] = useState<{ [key: string]: string }>({});
  const [error, setError] = useState("");
  const [taskPreviewOpen, setTaskPreviewOpen] = useState(false);

  // Custom task state: title + questionnaire description + AI guidelines + required_fields
  const [customTaskTitle, setCustomTaskTitle] = useState("");
  const [customTaskQuestionnaireDescription, setCustomTaskQuestionnaireDescription] = useState("");
  const [customTaskGuidelines, setCustomTaskGuidelines] = useState("");
  const [customRequiredFields, setCustomRequiredFields] = useState<CustomRequiredField[]>([
    createEmptyCustomField(),
  ]);
  const [customFieldUploadErrors, setCustomFieldUploadErrors] = useState<
    Record<number, string>
  >({});
  const [customFieldFiles, setCustomFieldFiles] = useState<
    Record<number, File | null>
  >({});
  const [uploadingFieldIds, setUploadingFieldIds] = useState<Set<number>>(
    new Set(),
  );
  const customFieldPreviewUrls = useMemo<Record<number, string>>(() => {
    if (typeof window === "undefined") return {};

    const next: Record<number, string> = {};
    Object.entries(customFieldFiles).forEach(([fieldId, file]) => {
      if (!file || !isImageFile(file)) return;
      next[Number(fieldId)] = URL.createObjectURL(file);
    });
    return next;
  }, [customFieldFiles]);

  useEffect(() => {
    return () => {
      Object.values(customFieldPreviewUrls).forEach((previewUrl) => {
        URL.revokeObjectURL(previewUrl);
      });
    };
  }, [customFieldPreviewUrls]);

  // Search functionality state
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<KOL[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [activeSearchField, setActiveSearchField] = useState<string>("");
  const [selectedResultIndex, setSelectedResultIndex] = useState<number>(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const getDefaultTaskData = useCallback(
    (nextTaskType: string): { [key: string]: string } => {
      if (!normalizedDefaultHandle) return {};

      if (nextTaskType === "follow") {
        return { task_follow_handle: normalizedDefaultHandle };
      }

      if (nextTaskType === "tweet_handle") {
        return { task_tweet_handle: normalizedDefaultHandle };
      }

      return {};
    },
    [normalizedDefaultHandle]
  );

  // Handle modal close with cleanup
  const handleClose = () => {
    setTaskData(getDefaultTaskData(taskType));
    setCustomTaskTitle("");
    setCustomTaskQuestionnaireDescription("");
    setCustomTaskGuidelines("");
    setCustomRequiredFields([createEmptyCustomField()]);
    setCustomFieldUploadErrors({});
    setCustomFieldFiles({});
    setUploadingFieldIds(new Set());
    setError("");
    setTaskPreviewOpen(false);
    setSearchTerm("");
    setSearchResults([]);
    setShowResults(false);
    setActiveSearchField("");
    setSelectedResultIndex(-1);
    onClose();
  };

  useEffect(() => {
    if (!isOpen || isEditMode) return;

    setTaskData((prev) => {
      const defaults = getDefaultTaskData(taskType);
      return Object.keys(defaults).length > 0 ? { ...defaults, ...prev } : prev;
    });
  }, [getDefaultTaskData, isEditMode, isOpen, taskType]);

  // Handle clicking outside search results
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowResults(false);
        setActiveSearchField("");
        setSelectedResultIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedResultIndex(-1);
  }, [searchResults]);

  // Populate form when editing task
  useEffect(() => {
    if (isEditMode && editingTask) {
      // Determine task type key from task object
      let determinedTaskType = editingTask.task_type;

      if (editingTask.task_type === "tweet") {
        if (editingTask.task_image_required) {
          determinedTaskType = "tweet_image";
        } else if (editingTask.task_tweet_hashtag) {
          determinedTaskType = "tweet_hashtag";
        } else if (editingTask.task_tweet_cashtag) {
          determinedTaskType = "tweet_cashtag";
        } else if (editingTask.task_tweet_handle) {
          determinedTaskType = "tweet_handle";
        } else if (editingTask.task_tweet_website) {
          determinedTaskType = "tweet_website";
        }
      }
      if (editingTask.task_type === "custom") {
        determinedTaskType = "custom";
      }
      if (!(determinedTaskType in TASK_TYPES)) {
        determinedTaskType = Object.keys(TASK_TYPES)[0];
      }

      setTaskType(determinedTaskType);

      if (determinedTaskType === "custom") {
        const customConfig =
          (editingTask as any)?.task_custom_config &&
          typeof (editingTask as any).task_custom_config === "object"
            ? (editingTask as any).task_custom_config
            : {};
        const customConfigTitle =
          typeof customConfig.task_title === "string"
            ? customConfig.task_title
            : "";
        const customConfigDescription =
          typeof customConfig.description === "string"
            ? customConfig.description
            : "";

        setCustomTaskTitle(customConfigTitle || editingTask.task_title || "");
        setCustomTaskQuestionnaireDescription(
          customConfigDescription || editingTask.task_subtitle || "",
        );
        setCustomTaskGuidelines(editingTask.task_description || "");
        const customConfigFields =
          Array.isArray((editingTask as any)?.task_custom_config?.required_fields)
            ? (editingTask as any).task_custom_config.required_fields
            : [];

        const fields =
          customConfigFields.length > 0
            ? customConfigFields.map(
              (f: { field_id?: unknown; field_title: string; field_subtitle?: string; expected_type: string }) => ({
                field_id: parseCustomFieldId(f.field_id) ?? generateFieldId(),
                field_title: f.field_title || "",
                field_subtitle: f.field_subtitle || "",
                expected_type: normalizeCustomTaskExpectedType(f.expected_type),
                doc_link:
                  typeof (f as { doc_link?: unknown }).doc_link === "string"
                    ? (f as { doc_link?: string }).doc_link
                    : undefined,
              })
            )
            : Array.isArray(editingTask.required_fields) &&
              editingTask.required_fields.length > 0
              ? editingTask.required_fields.map(
                (f: { field_id?: unknown; field_title: string; field_subtitle?: string; expected_type: string }) => ({
                  field_id: parseCustomFieldId(f.field_id) ?? generateFieldId(),
                  field_title: f.field_title || "",
                  field_subtitle: f.field_subtitle || "",
                  expected_type: normalizeCustomTaskExpectedType(f.expected_type),
                  doc_link:
                    typeof (f as { doc_link?: unknown }).doc_link === "string"
                      ? (f as { doc_link?: string }).doc_link
                      : undefined,
                })
              )
              : Array.isArray(editingTask.task_questions) && editingTask.task_questions.length > 0
                ? editingTask.task_questions.map(
                  (q: { question: string; input_type: string }) => {
                    const migratedType = normalizeCustomTaskExpectedType(
                      q.input_type,
                    );
                    return {
                      field_id: generateFieldId(),
                      field_title: q.question || "",
                      field_subtitle: "",
                      expected_type: migratedType,
                      doc_link: undefined,
                    };
                  }
                )
                : [createEmptyCustomField()];
        setCustomRequiredFields(fields);
      }

      // Populate task data
      const populatedData: { [key: string]: string } = {};
      if (editingTask.task_follow_handle) {
        populatedData.task_follow_handle = normalizeXHandle(
          editingTask.task_follow_handle
        );
      }
      if (editingTask.task_tweet_id) {
        populatedData.task_tweet_id = editingTask.task_tweet_id;
      }
      if (editingTask.task_tweet_cashtag) {
        populatedData.task_tweet_cashtag = editingTask.task_tweet_cashtag;
      }
      if (editingTask.task_tweet_hashtag) {
        populatedData.task_tweet_hashtag = editingTask.task_tweet_hashtag;
      }
      if (editingTask.task_tweet_handle) {
        populatedData.task_tweet_handle = normalizeXHandle(
          editingTask.task_tweet_handle
        );
      }
      if (editingTask.task_tweet_website) {
        populatedData.task_tweet_website = editingTask.task_tweet_website;
      }
      if (editingTask.task_count) {
        populatedData.task_count = editingTask.task_count.toString();
      }
      if (editingTask.task_description) {
        populatedData.task_description = editingTask.task_description;
      }
      if (editingTask.task_join_tg) {
        populatedData.task_join_tg = editingTask.task_join_tg;
      }
      if (editingTask.task_join_tg_url) {
        populatedData.task_join_tg_url = editingTask.task_join_tg_url;
      }
      setTaskData(populatedData);
    } else if (!isEditMode) {
      // Reset when not in edit mode
      setTaskType(Object.keys(TASK_TYPES)[0]);
      setTaskData(getDefaultTaskData(Object.keys(TASK_TYPES)[0]));
      setCustomTaskTitle("");
      setCustomTaskQuestionnaireDescription("");
      setCustomTaskGuidelines("");
      setCustomRequiredFields([createEmptyCustomField()]);
    }
  }, [getDefaultTaskData, isEditMode, editingTask]);

  // Keyboard navigation for search results
  const handleSearchKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    fieldName: string
  ) => {
    if (!showResults || searchResults.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedResultIndex((prev) =>
          prev < searchResults.length - 1 ? prev + 1 : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedResultIndex((prev) =>
          prev > 0 ? prev - 1 : searchResults.length - 1
        );
        break;
      case "Enter":
        e.preventDefault();
        if (
          selectedResultIndex >= 0 &&
          selectedResultIndex < searchResults.length
        ) {
          const selectedKol = searchResults[selectedResultIndex];
          handleResultClick(selectedKol.author_handle, fieldName);
        }
        break;
      case "Escape":
        setShowResults(false);
        setActiveSearchField("");
        setSelectedResultIndex(-1);
        break;
    }
  };

  const searchAuthors = async (term: string) => {
    if (!term.trim() || term.trim().length < 4) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    setSearchLoading(true);
    try {
      const response = await fetch(
        `/api/user/search-authors?search_term=${encodeURIComponent(
          term
        )}&category=KOL&limit=10&start=0`
      );

      if (!response.ok) {
        throw new Error(`Search failed: ${response.status}`);
      }

      const data = await response.json();

      if (data.result && data.result.length > 0) {
        const authors = data.result.map((author: any) => ({
          author_handle: author.author_handle || "",
          name: author.name || "",
          score: author.engagement_score || 0,
          followers: author.followers_count || 0,
          smart_followers: author.smart_followers_count || 0,
          avg_views: (() => {
            const views = Math.round(
              (author.crypto_tweets_views_all || 0) /
              Math.max(author.crypto_tweets_all || 1, 1)
            );
            return isNaN(views) || !isFinite(views) ? 0 : views;
          })(),
          profile_image_url: author.profile_image_url || "",
        }));
        setSearchResults(authors);
        setShowResults(true);
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    } catch (err) {
      console.error("Error searching authors:", err);
      setSearchResults([]);
      setShowResults(false);
    } finally {
      setSearchLoading(false);
    }
  };

  // Create debounced search function
  const debouncedSearch = useCallback(
    debounce((term: string) => searchAuthors(term), 300),
    []
  );

  // Unified input handler for search fields
  const handleSearchInput = (
    e: React.ChangeEvent<HTMLInputElement>,
    fieldName: string
  ) => {
    const value = normalizeXHandle(e.target.value);

    // Update both search state and task data
    setSearchTerm(value);
    setActiveSearchField(fieldName);
    setTaskData((prev) => ({ ...prev, [fieldName]: value }));

    // Clear results if input is too short
    if (!value.trim() || value.trim().length < 4) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    // Trigger search
    debouncedSearch(value);
  };

  const handleResultClick = (handle: string, fieldName: string) => {
    setTaskData((prev) => ({
      ...prev,
      [fieldName]: normalizeXHandle(handle),
    }));
    setSearchTerm("");
    setShowResults(false);
    setActiveSearchField("");
  };

  const clearSearchField = (fieldName: string) => {
    setTaskData((prev) => ({ ...prev, [fieldName]: "" }));
    setSearchResults([]);
    setShowResults(false);
    setActiveSearchField("");
    setSearchTerm("");
    setSelectedResultIndex(-1);
  };

  const handleSearchFocus = (fieldName: string) => {
    setActiveSearchField(fieldName);
    // Show results if there's already a search term
    if (searchTerm && searchTerm.length >= 4 && searchResults.length > 0) {
      setShowResults(true);
    }
  };

  const handleSearchBlur = (fieldName: string) => {
    // Delay hiding results to allow for clicks on suggestions
    setTimeout(() => {
      if (!searchContainerRef.current?.contains(document.activeElement)) {
        if (activeSearchField && activeSearchField !== fieldName) {
          return;
        }
        setShowResults(false);
        setActiveSearchField("");
        setSelectedResultIndex(-1);
      }
    }, 150);
  };

  const handleDataChange = (field: string, value: string) => {
    setTaskData((prev) => ({ ...prev, [field]: value }));
  };

  const isSupportedFile = (file: File) => {
    if (SUPPORTED_FILE_MIME_TYPES.has(file.type)) {
      return true;
    }

    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    return SUPPORTED_FILE_EXTENSIONS.has(extension);
  };

  const uploadCustomFieldFile = async (file: File): Promise<string> => {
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
    const s3Path = data?.data?.s3_path;

    if (!response.ok || typeof s3Path !== "string" || s3Path.length === 0) {
      throw new Error(
        data?.error || data?.detail || "Failed to upload file. Please try again.",
      );
    }

    return s3Path;
  };

  const handleCustomFieldFileChange = async (
    fieldId: number,
    file: File | null,
  ) => {
    setCustomFieldFiles((prev) => ({
      ...prev,
      [fieldId]: file,
    }));

    setCustomFieldUploadErrors((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });

    if (!file) {
      setCustomRequiredFields((prev) =>
        prev.map((field) =>
          field.field_id === fieldId ? { ...field, doc_link: undefined } : field,
        ),
      );
      return;
    }

    if (!isSupportedFile(file)) {
      setCustomFieldUploadErrors((prev) => ({
        ...prev,
        [fieldId]:
          "Unsupported file type. Use PNG, JPG, JPEG, GIF, WEBP, PDF, DOC, or DOCX.",
      }));
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setCustomFieldUploadErrors((prev) => ({
        ...prev,
        [fieldId]: "File size must be 10MB or less.",
      }));
      return;
    }

    setUploadingFieldIds((prev) => {
      const next = new Set(prev);
      next.add(fieldId);
      return next;
    });

    try {
      const s3Path = await uploadCustomFieldFile(file);
      setCustomRequiredFields((prev) =>
        prev.map((field) =>
          field.field_id === fieldId ? { ...field, doc_link: s3Path } : field,
        ),
      );
    } catch (uploadError: unknown) {
      const message =
        uploadError instanceof Error
          ? uploadError.message
          : "Failed to upload file. Please try again.";
      setCustomFieldUploadErrors((prev) => ({
        ...prev,
        [fieldId]: message,
      }));
    } finally {
      setUploadingFieldIds((prev) => {
        const next = new Set(prev);
        next.delete(fieldId);
        return next;
      });
    }
  };

  const handleAddTask = async () => {
    const taskInfo = TASK_TYPES[taskType as keyof typeof TASK_TYPES];

    // Custom task: validate title + questionnaire description + AI guidelines + required fields
    if (taskType === "custom") {
      if (!customTaskTitle || !customTaskTitle.trim()) {
        setError("Task title is required for custom tasks.");
        return;
      }
      if (
        !customTaskQuestionnaireDescription ||
        !customTaskQuestionnaireDescription.trim()
      ) {
        setError("Description is required for custom tasks.");
        return;
      }
      if (!customTaskGuidelines || !customTaskGuidelines.trim()) {
        setError("AI Guidelines are required for custom tasks.");
        return;
      }
      const validFields = customRequiredFields.filter(
        (f) =>
          Number.isInteger(f.field_id) &&
          f.field_id > 0 &&
          f.field_title?.trim().length > 0 &&
          f.expected_type
      );
      if (validFields.length === 0) {
        setError("Add at least one required field with title and expected type.");
        return;
      }
      setError("");
    } else {
      // Check required fields for non-custom types
      const requiredFields = taskInfo.fields.filter(
        (field) => field.required === true
      );
      const isDataComplete = requiredFields.every((field) => {
        const value = taskData[field.name];
        if (field.type === "number") {
          return value && !isNaN(parseInt(value)) && parseInt(value) > 0;
        }
        return value && value.trim() !== "";
      });

      if (!isDataComplete) {
        setError("Please fill in all required fields for the task.");
        return;
      }
    }

    // Additional validation for tweet tasks that require count
    if (taskType === "tweet") {
      const count = parseInt(taskData.task_count);
      if (isNaN(count) || count <= 0) {
        setError("Number of posts must be a positive number.");
        return;
      }
    }

    setError("");

    // Validate Telegram task fields
    if (taskType === "join_telegram_group") {
      if (!taskData.task_join_tg || !taskData.task_join_tg.trim()) {
        setError("Telegram Group/Channel ID is required.");
        return;
      }
      if (!taskData.task_join_tg_url || !taskData.task_join_tg_url.trim()) {
        setError("Telegram Group/Channel URL is required.");
        return;
      }
      // Validate URL format
      if (!taskData.task_join_tg_url.startsWith("https://t.me/")) {
        setError("Please enter a valid Telegram URL (must start with https://t.me/).");
        return;
      }
      // Validate ID format (should be numeric, can be negative)
      if (!/^-?\d+$/.test(taskData.task_join_tg.trim())) {
        setError("Please enter a valid Telegram Group/Channel ID (numeric, can be negative).");
        return;
      }
    }
    // Extract tweet ID if this is a tweet-related task that requires it
    let processedTweetId = "";
    if (
      taskType === "retweet" ||
      taskType === "reply" ||
      taskType === "quote_tweet" ||
      taskType === "reply_or_quote"
    ) {
      if (!taskData.task_tweet_id) {
        setError("Tweet ID is required for this task type.");
        return;
      }

      processedTweetId = extractTweetId(taskData.task_tweet_id);

      // Validate that we got a valid tweet ID
      if (!/^\d+$/.test(processedTweetId)) {
        setError("Please enter a valid post URL.");
        return;
      }
    }

    // Convert to the format expected by the form
    const newTask =
      taskType === "custom"
        ? {
          id: Date.now(),
          task_type: "custom",
          task_title: customTaskTitle.trim(),
          task_description: customTaskGuidelines.trim(),
          task_custom_config: {
            task_title: customTaskTitle.trim(),
            description: customTaskQuestionnaireDescription.trim(),
            required_fields: customRequiredFields
              .filter(
                (f) =>
                  Number.isInteger(f.field_id) &&
                  f.field_id > 0 &&
                  f.field_title?.trim().length > 0 &&
                  f.expected_type
              )
              .map((f) => ({
                field_id: f.field_id,
                field_title: f.field_title.trim(),
                field_subtitle: f.field_subtitle?.trim() || undefined,
                doc_link: f.doc_link?.trim() || undefined,
                expected_type: f.expected_type,
              })),
          },
          required_fields: customRequiredFields
            .filter(
              (f) =>
                Number.isInteger(f.field_id) &&
                f.field_id > 0 &&
                f.field_title?.trim().length > 0 &&
                f.expected_type
            )
            .map((f) => ({
              field_id: f.field_id,
              field_title: f.field_title.trim(),
              field_subtitle: f.field_subtitle?.trim() || undefined,
              doc_link: f.doc_link?.trim() || undefined,
              expected_type: f.expected_type,
            })),
          task_follow_handle: "",
          task_tweet_id: "",
          task_tweet_cashtag: "",
          task_tweet_hashtag: "",
          task_tweet_handle: "",
          task_tweet_website: "",
          task_join_tg: "",
          task_join_tg_url: "",
          criteria: editingTask?.criteria || [],
        }
        : {
          id: Date.now(),
          task_type: taskType.startsWith("tweet_") ? "tweet" : taskType,
          task_follow_handle:
            taskType === "follow"
              ? normalizeXHandle(taskData.task_follow_handle)
              : "",
          task_tweet_id:
            taskType === "retweet" ||
              taskType === "reply" ||
              taskType === "quote_tweet" ||
              taskType === "reply_or_quote"
              ? processedTweetId
              : "",
          task_tweet_cashtag:
            taskType === "tweet_cashtag" ? taskData.task_tweet_cashtag : "",
          task_tweet_hashtag:
            taskType === "tweet_hashtag" ? taskData.task_tweet_hashtag : "",
          task_tweet_handle:
            taskType === "tweet_handle"
              ? normalizeXHandle(taskData.task_tweet_handle)
              : "",
          task_tweet_website:
            taskType === "tweet_website" ? taskData.task_tweet_website : "",
          task_join_tg:
            taskType === "join_telegram_group" ? taskData.task_join_tg?.trim() : "",
          task_join_tg_url:
            taskType === "join_telegram_group" ? taskData.task_join_tg_url?.trim() : "",
          task_count:
            taskType === "tweet_image"
              ? 1
              : taskType.startsWith("tweet_")
                ? parseInt(taskData.task_count)
                : undefined,
          task_description: taskData.task_description || "",
          task_image_required: taskType === "tweet_image" ? true : undefined,
          criteria: editingTask?.criteria || [],
        };

    if (isEditMode && onEditTask && editingTaskIndex !== undefined) {
      onEditTask(newTask, editingTaskIndex);
    } else {
      onAddTask(newTask);
    }

    setTaskData(getDefaultTaskData(taskType));
    setCustomTaskTitle("");
    setCustomTaskQuestionnaireDescription("");
    setCustomTaskGuidelines("");
    setCustomRequiredFields([createEmptyCustomField()]);
    // Reset search state when task is added
    setSearchTerm("");
    setSearchResults([]);
    setShowResults(false);
    setActiveSearchField("");
    handleClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddTask();
    }
  };

  const selectedTask = TASK_TYPES[taskType as keyof typeof TASK_TYPES];

  const buildPreviewTask = () => {
    if (taskType === "custom") {
      const requiredFields = customRequiredFields
        .map((field) => ({
          field_id: field.field_id,
          field_title: field.field_title.trim(),
          field_subtitle: field.field_subtitle?.trim() || undefined,
          doc_link: field.doc_link?.trim() || undefined,
          expected_type: field.expected_type,
        }))
        .filter((field) => field.field_title.length > 0);

      const customTitle = customTaskTitle.trim();
      const customDescription = customTaskQuestionnaireDescription.trim();

      return {
        task_type: "custom",
        task_title: customTitle,
        task_description: customTaskGuidelines.trim(),
        task_custom_config: {
          task_title: customTitle,
          description: customDescription,
          required_fields: requiredFields,
        },
        required_fields: requiredFields,
      };
    }

    const normalizedTaskType = taskType.startsWith("tweet_") ? "tweet" : taskType;
    const rawTaskCount = Number.parseInt(taskData.task_count || "", 10);
    const taskCount =
      Number.isFinite(rawTaskCount) && rawTaskCount > 0 ? rawTaskCount : 1;

    return {
      task_type: normalizedTaskType,
      task_follow_handle: normalizeXHandle(taskData.task_follow_handle || ""),
      task_tweet_id: taskData.task_tweet_id
        ? extractTweetId(taskData.task_tweet_id)
        : "",
      task_tweet_cashtag: taskData.task_tweet_cashtag || "",
      task_tweet_hashtag: taskData.task_tweet_hashtag || "",
      task_tweet_handle: normalizeXHandle(taskData.task_tweet_handle || ""),
      task_tweet_website: taskData.task_tweet_website || "",
      task_join_tg: taskData.task_join_tg?.trim() || "",
      task_join_tg_url: taskData.task_join_tg_url?.trim() || "",
      task_count:
        taskType === "tweet_image" || taskType.startsWith("tweet_")
          ? taskCount
          : undefined,
      task_description: taskData.task_description || "",
      task_image_required: taskType === "tweet_image",
    };
  };

  const getProfessionalFieldLabel = (fieldName: string) => {
    switch (fieldName) {
      case "task_follow_handle":
        return "Follow Handle";
      case "task_tweet_id":
        return "Post URL";
      case "task_tweet_cashtag":
        return "Cashtag";
      case "task_tweet_hashtag":
        return "Hashtag";
      case "task_tweet_handle":
        return "Handle to Mention";
      case "task_tweet_website":
        return "URL";
      case "task_count":
        return "Number of Posts";
      case "task_description":
        return "AI Guidelines";
      case "task_join_tg":
        return "Telegram Group/Channel Id";
      case "task_join_tg_url":
        return "Telegram Join URL";
      default:
        return fieldName.replace(/([A-Z])/g, " $1");
    }
  };

  return (
    <>
      <CampaignUserPreviewModal
        open={taskPreviewOpen}
        onOpenChange={setTaskPreviewOpen}
        title="Task Preview As User"
        campaignTitle={
          taskType === "custom"
            ? customTaskTitle.trim() || "Custom Task"
            : selectedTask?.label || "Task"
        }
        tasks={[buildPreviewTask()]}
      />

      <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={isEditMode ? "Edit Task" : "Add a New Task"}
      >
        <div className="space-y-5" onKeyDown={handleKeyDown}>
        <div>
          <FormLabel htmlFor="taskType">
            Task Type
          </FormLabel>
          <div className="relative">
            <select
              id="taskType"
              value={taskType}
              onChange={(e) => {
                const nextTaskType = e.target.value;
                setTaskType(nextTaskType);
                setTaskData(getDefaultTaskData(nextTaskType)); // Reset data when type changes
                setCustomTaskTitle("");
                setCustomTaskQuestionnaireDescription("");
                setCustomTaskGuidelines("");
                setCustomRequiredFields([createEmptyCustomField()]);
                setError("");
                // Reset search state when task type changes
                setSearchTerm("");
                setSearchResults([]);
                setShowResults(false);
                setActiveSearchField("");
              }}
              className="w-full bg-surface-secondary-bg border border-subtle-border rounded-lg py-2.5 px-4 pr-10 text-primary-text text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all cursor-pointer hover:border-red"
            >
              {Object.entries(TASK_TYPES).map(([key, { label }]) => (
                <option
                  key={key}
                  value={key}
                  className="bg-surface-secondary-bg text-primary-text"
                >
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-tertiary-text pointer-events-none" />
          </div>
        </div>

        {taskType === "custom" ? (
          <>
            <div>
              <FormLabel htmlFor="customTaskTitle" required>
                Task Title
              </FormLabel>
              <input
                type="text"
                id="customTaskTitle"
                value={customTaskTitle}
                onChange={(e) => setCustomTaskTitle(e.target.value)}
                placeholder="e.g., Complete onboarding and verify your wallet"
                className="w-full px-3 py-2.5 bg-surface-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
              />
            </div>

            <div>
              <FormLabel htmlFor="customTaskDescription" required>
                Description
              </FormLabel>
              <textarea
                id="customTaskDescription"
                value={customTaskQuestionnaireDescription}
                onChange={(e) =>
                  setCustomTaskQuestionnaireDescription(e.target.value)
                }
                placeholder="What should participants know before filling this questionnaire?"
                rows={3}
                className="w-full px-3 py-2.5 bg-surface-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all resize-none"
              />
            </div>

            <div>
              <FormLabel
                htmlFor="customTaskGuidelines"
                required
                infoTooltip="These guidelines are used only for AI verification and are not shown in the questionnaire."
                infoTooltipPosition="trailing"
              >
                AI Guidelines
              </FormLabel>
              <textarea
                id="customTaskGuidelines"
                value={customTaskGuidelines}
                onChange={(e) => setCustomTaskGuidelines(e.target.value)}
                placeholder="Add AI verification guidelines"
                rows={3}
                className="w-full px-3 py-2.5 bg-surface-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all resize-none"
              />
            </div>

            <div>
              <div className="mb-2">
                <FormLabel required>Submission Fields</FormLabel>
              </div>
              <div className="space-y-3">
                {customRequiredFields.map((f, index) => {
                  const selectedFile = customFieldFiles[f.field_id] ?? null;
                  const isSelectedFileImage = selectedFile
                    ? isImageFile(selectedFile)
                    : false;
                  const previewUrl = customFieldPreviewUrls[f.field_id];

                  return (
                    <div
                      key={f.field_id}
                      className="flex gap-2 items-start rounded-lg border border-subtle-border bg-secondary-bg p-3"
                    >
                      <div className="flex-1 space-y-2 min-w-0">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={f.field_title}
                            onChange={(e) =>
                              setCustomRequiredFields((prev) => {
                                const next = [...prev];
                                next[index] = {
                                  ...next[index],
                                  field_title: e.target.value,
                                };
                                return next;
                              })
                            }
                            placeholder="Title"
                            className="flex-1 min-w-0 px-3 py-2.5 bg-surface-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
                          />
                          <label
                            htmlFor={`custom-field-upload-${f.field_id}`}
                            aria-label="Upload doc link"
                            className={`h-9 w-9 rounded-lg border border-subtle-border bg-primary-bg text-primary-text inline-flex items-center justify-center ${uploadingFieldIds.has(f.field_id)
                                ? "opacity-50 cursor-not-allowed"
                                : "cursor-pointer hover:bg-tertiary-bg"
                              }`}
                            title="Upload reference file"
                          >
                            <UploadCloud className="w-4 h-4" />
                          </label>
                          <input
                            id={`custom-field-upload-${f.field_id}`}
                            type="file"
                            accept=".png,.jpg,.jpeg,.gif,.webp,.pdf,.doc,.docx,image/png,image/jpg,image/jpeg,image/gif,image/webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            disabled={uploadingFieldIds.has(f.field_id)}
                            onChange={(e) =>
                              handleCustomFieldFileChange(
                                f.field_id,
                                e.target.files?.[0] || null,
                              )
                            }
                            className="hidden"
                          />
                          <div className="relative w-32">
                            <select
                              value={f.expected_type}
                              onChange={(e) =>
                                setCustomRequiredFields((prev) => {
                                  const next = [...prev];
                                  next[index] = {
                                    ...next[index],
                                    expected_type: normalizeCustomTaskExpectedType(
                                      e.target.value,
                                    ),
                                  };
                                  return next;
                                })
                              }
                              className="w-full bg-surface-secondary-bg border border-subtle-border rounded-lg py-2 px-3 pr-8 text-primary-text text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all cursor-pointer hover:border-red"
                            >
                              {CUSTOM_TASK_EXPECTED_TYPES.map((opt) => (
                                <option
                                  key={opt.value}
                                  value={opt.value}
                                  className="bg-surface-secondary-bg text-primary-text"
                                >
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-tertiary-text pointer-events-none" />
                          </div>
                        </div>
                        <input
                          type="text"
                          value={f.field_subtitle}
                          onChange={(e) =>
                            setCustomRequiredFields((prev) => {
                              const next = [...prev];
                              next[index] = {
                                ...next[index],
                                field_subtitle: e.target.value,
                              };
                              return next;
                            })
                          }
                          placeholder="Subtitle (optional)"
                          className="w-full px-3 py-2.5 bg-surface-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
                        />
                        {customFieldUploadErrors[f.field_id] && (
                          <p className="text-xs text-red">
                            {customFieldUploadErrors[f.field_id]}
                          </p>
                        )}
                        {!customFieldUploadErrors[f.field_id] &&
                          uploadingFieldIds.has(f.field_id) && (
                            <p className="text-xs text-secondary-text">
                              Uploading file...
                            </p>
                          )}
                        {!customFieldUploadErrors[f.field_id] &&
                          !uploadingFieldIds.has(f.field_id) &&
                          f.doc_link && (
                            <p className="text-xs text-green-text">
                              File uploaded and attached to this field.
                            </p>
                          )}
                        {selectedFile && (
                          <div className="rounded-lg border border-subtle-border bg-surface-secondary-bg p-2.5 mt-2">
                            {isSelectedFileImage && previewUrl ? (
                              <img
                                src={previewUrl}
                                alt={selectedFile.name}
                                className="max-h-44 w-auto rounded-md border border-subtle-border object-contain"
                              />
                            ) : (
                              <div className="flex items-center gap-2">
                                <div className="h-8 min-w-8 px-1 rounded-md border border-subtle-border bg-secondary-bg flex items-center justify-center text-[10px] font-semibold uppercase text-tertiary-text">
                                  {getFileExtension(selectedFile.name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs text-primary-text truncate">
                                    {selectedFile.name}
                                  </p>
                                  <p className="text-[11px] text-tertiary-text">
                                    {formatFileSize(selectedFile.size)}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (customRequiredFields.length <= 1) return;

                          const fieldIdToRemove = f.field_id;
                          setCustomRequiredFields((prev) =>
                            prev.filter((row) => row.field_id !== fieldIdToRemove),
                          );
                          setCustomFieldUploadErrors((prev) => {
                            const next = { ...prev };
                            delete next[fieldIdToRemove];
                            return next;
                          });
                          setCustomFieldFiles((prev) => {
                            const next = { ...prev };
                            delete next[fieldIdToRemove];
                            return next;
                          });
                        }}
                        className="p-2 text-tertiary-text hover:text-red hover:bg-red-bg rounded-lg transition-colors shrink-0"
                        aria-label="Remove row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="xs"
                className="mt-2"
                onClick={() =>
                  setCustomRequiredFields((prev) => [
                    ...prev,
                    {
                      field_id: generateFieldId(),
                      field_title: "",
                      field_subtitle: "",
                      doc_link: undefined,
                      expected_type: "text",
                    },
                  ])
                }
              >
                <Plus className="w-3 h-3 mr-1" />
                Add Row
              </Button>
              <p className="text-xs text-tertiary-text mt-1.5">
                Each field defines what participants must submit.
              </p>
            </div>
          </>
        ) : (
          selectedTask.fields.map((field) => (
            <div key={field.name}>
              <FormLabel
                htmlFor={field.name}
                required={field.required}
                infoTooltip={
                  field.name === "task_description"
                    ? "These guidelines will be used by AI to verify task"
                    : undefined
                }
                infoTooltipPosition="trailing"
              >
                {getProfessionalFieldLabel(field.name)}
              </FormLabel>

              {/* Special handling for handle-related fields */}
              {field.name === "task_follow_handle" ||
                field.name === "task_tweet_handle" ? (
                <div className="relative">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none z-10">
                      <Search className="h-4 w-4 text-tertiary-text" />
                    </div>
                    <input
                      type="text"
                      autoComplete="off"
                      id={field.name}
                      value={taskData[field.name] || ""}
                      onChange={(e) =>
                        handleSearchInput(
                          e as React.ChangeEvent<HTMLInputElement>,
                          field.name
                        )
                      }
                      onKeyDown={(e) => handleSearchKeyDown(e, field.name)}
                      onFocus={() => handleSearchFocus(field.name)}
                      onBlur={() => handleSearchBlur(field.name)}
                      placeholder={field.placeholder}
                      className="w-full pl-12 pr-10 py-2.5 bg-surface-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
                    />
                    {taskData[field.name] && (
                      <button
                        onClick={() => clearSearchField(field.name)}
                        className="absolute inset-y-0 right-3 flex items-center text-tertiary-text hover:text-primary-text transition-colors z-10"
                        type="button"
                        aria-label="Clear search"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {/* Search Results Dropdown */}
                  {showResults &&
                    searchResults.length > 0 &&
                    activeSearchField === field.name && (
                      <div
                        className="absolute z-50 w-full mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl max-h-[320px] overflow-y-auto animate-in fade-in-0 slide-in-from-top-2 duration-200"
                        ref={searchContainerRef}
                      >
                        {searchResults.map((kol, index) => (
                          <button
                            key={kol.author_handle}
                            onClick={() =>
                              handleResultClick(kol.author_handle, field.name)
                            }
                            className={`w-full px-3 py-2.5 flex items-center gap-3 transition-all duration-150 border-b border-subtle-border last:border-0 focus:outline-none ${selectedResultIndex === index
                              ? "bg-red border-l-2 border-l-red"
                              : "hover:bg-tertiary-bg"
                              }`}
                            type="button"
                          >
                            <img
                              src={kol.profile_image_url}
                              alt={kol.name}
                              className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                              onError={(e) => {
                                e.currentTarget.src =
                                  "/placeholder.svg?height=40&width=40";
                              }}
                            />
                            <div className="flex-1 text-left min-w-0">
                              <div className="text-sm font-medium text-primary-text truncate">
                                {kol.name}
                              </div>
                              <div className="text-xs text-tertiary-text truncate">
                                @{kol.author_handle}
                              </div>
                              <div className="text-xs text-tertiary-text mt-0.5">
                                {(kol.followers || 0).toLocaleString()} followers
                              </div>
                            </div>
                            {selectedResultIndex === index && (
                              <div className="w-2 h-2 rounded-full bg-red flex-shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                  {/* Loading state */}
                  {searchLoading && activeSearchField === field.name && (
                    <div className="absolute z-50 w-full mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl p-3 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                      <div className="flex items-center justify-center gap-2 text-tertiary-text">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red"></div>
                        <span className="text-sm">Searching...</span>
                      </div>
                    </div>
                  )}

                  {/* No results message */}
                  {!searchLoading &&
                    searchTerm &&
                    searchTerm.length >= 4 &&
                    searchResults.length === 0 &&
                    activeSearchField === field.name && (
                      <div className="absolute z-50 w-full mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl p-3 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                        <div className="text-center text-tertiary-text">
                          <p className="text-sm">No users found</p>
                          <p className="text-xs mt-1">
                            Try a different search term
                          </p>
                        </div>
                      </div>
                    )}

                  {activeSearchField === field.name &&
                    searchTerm &&
                    searchTerm.length < 4 && (
                      <div className="absolute left-0 right-0 mt-1">
                        <p className="text-xs text-red">
                          Please enter at least 4 characters to search
                        </p>
                      </div>
                    )}
                </div>
              ) : field.type === "textarea" ? (
                <textarea
                  id={field.name}
                  value={taskData[field.name] || ""}
                  onChange={(e) => handleDataChange(field.name, e.target.value)}
                  placeholder={field.placeholder}
                  rows={3}
                  className="w-full px-3 py-2.5 bg-surface-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all resize-none"
                />
              ) : (
                <input
                  type={field.type}
                  id={field.name}
                  value={taskData[field.name] || ""}
                  onChange={(e) => handleDataChange(field.name, e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full px-3 py-2.5 bg-surface-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
                />
              )}

              {field.name === "task_tweet_id" && (
                <p className="text-xs text-tertiary-text mt-1.5">
                  You can paste a post URL (e.g.,
                  https://x.com/username/status/123456789)
                </p>
              )}
              {field.name === "task_description" && (
                <p className="text-xs text-tertiary-text mt-1.5">
                  This will guide participants on what to include in their post
                </p>
              )}
              {field.name === "task_join_tg" && (
                <p className="text-xs text-tertiary-text mt-1.5">
                  The Group/Channel ID that the user needs to join (e.g., -1002325492908)
                </p>
              )}
              {field.name === "task_join_tg_url" && (
                <p className="text-xs text-tertiary-text mt-1.5">
                  The URL to which we will redirect the user (e.g., https://t.me/groupname)
                </p>
              )}
            </div>
          )))}

        {taskType === "join_telegram_group" && (
          <div className="bg-blue-bg border border-blue rounded-lg p-3 mt-2">
            <p className="text-xs text-blue">
              <strong>Important:</strong> Make sure to add our dopamyn bot{" "}
              <a
                href="https://t.me/dopamynfunbot"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-blue"
              >
                https://t.me/dopamynfunbot
              </a>{" "}
              to the group as an admin before proceeding.
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-bg border border-red rounded-lg p-3">
            <p className="text-red text-sm">{error}</p>
          </div>
        )}

          <Button
            type="button"
            variant="secondary"
            onClick={() => setTaskPreviewOpen(true)}
            className="w-full font-semibold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 text-sm"
          >
            <Eye className="w-4 h-4" />
            <span>Preview This Task</span>
          </Button>

          <Button
            type="button"
            onClick={handleAddTask}
            className="w-full bg-red hover:bg-red text-white font-semibold py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 text-sm"
          >
            {isEditMode ? (
              <>
                <Pencil className="w-4 h-4" />
                <span>Update Task</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Add Task to Campaign</span>
              </>
            )}
          </Button>
        </div>
      </Modal>
    </>
  );
};
