"use client";

import * as React from "react";
import { createRoot, Root } from "react-dom/client";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Mention from "@tiptap/extension-mention";
import Placeholder from "@tiptap/extension-placeholder";
import { SuggestionOptions, SuggestionProps, SuggestionKeyDownProps } from "@tiptap/suggestion";
import { cn } from "@/lib/utils";

interface MentionSuggestion {
  id: string;
  display: string;
  name?: string;
}

interface MentionInputProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  fetchSuggestions?: (query: string, callback: (data: MentionSuggestion[]) => void) => void;
}

interface MentionAttributes {
  id?: string;
  label?: string;
}

interface MentionTextNode {
  type: "text";
  text: string;
}

interface MentionTokenNode {
  type: "mention";
  attrs: MentionAttributes;
}

type MentionPart = MentionTextNode | MentionTokenNode;

interface MentionDocNode {
  type?: string;
  text?: string;
  attrs?: MentionAttributes;
  content?: MentionDocNode[];
}

interface MentionAuthorApiResult {
  author_handle?: string;
  name?: string;
}

let mentionSearchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let mentionSearchAbortController: AbortController | null = null;
let pendingMentionCallback: ((data: MentionSuggestion[]) => void) | null = null;
let mentionSearchRequestId = 0;

const defaultFetchSuggestions = (
  query: string,
  callback: (data: MentionSuggestion[]) => void
) => {
  if (pendingMentionCallback) {
    pendingMentionCallback([]);
    pendingMentionCallback = null;
  }

  if (mentionSearchDebounceTimer) {
    clearTimeout(mentionSearchDebounceTimer);
    mentionSearchDebounceTimer = null;
  }

  if (!query || query.length < 2) {
    if (mentionSearchAbortController) {
      mentionSearchAbortController.abort();
      mentionSearchAbortController = null;
    }
    callback([]);
    return;
  }

  pendingMentionCallback = callback;
  mentionSearchDebounceTimer = setTimeout(async () => {
    mentionSearchDebounceTimer = null;

    if (mentionSearchAbortController) {
      mentionSearchAbortController.abort();
    }
    const controller = new AbortController();
    mentionSearchAbortController = controller;
    const requestId = ++mentionSearchRequestId;

    const resolvePending = (data: MentionSuggestion[]) => {
      if (requestId !== mentionSearchRequestId) return;
      if (!pendingMentionCallback) return;
      const cb = pendingMentionCallback;
      pendingMentionCallback = null;
      cb(data);
    };

    try {
      const response = await fetch(
        `/api/user/search-authors?search_term=${encodeURIComponent(query)}&limit=10&start=0`,
        { signal: controller.signal }
      );
      const data = await response.json();

      if (controller.signal.aborted) return;

      if (data.result && data.result.length > 0) {
        const suggestions: MentionSuggestion[] = data.result.map(
          (author: MentionAuthorApiResult) => ({
            id: author.author_handle || "",
            display: author.author_handle || "",
            name: author.name || author.author_handle || "",
          })
        );
        resolvePending(suggestions);
      } else {
        resolvePending([]);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
      console.error("Error fetching mention suggestions:", error);
      resolvePending([]);
    }
  }, 350);
};

// Custom mention extension that stores data in the format we need
const CustomMention = Mention.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-id"),
        renderHTML: (attributes) => {
          if (!attributes.id) {
            return {};
          }
          return {
            "data-id": attributes.id,
          };
        },
      },
      label: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-label"),
        renderHTML: (attributes) => {
          if (!attributes.label) {
            return {};
          }
          return {
            "data-label": attributes.label,
          };
        },
      },
    };
  },
}).configure({
  HTMLAttributes: {
    class: "mention-pill",
  },
});

// Suggestion List Component
interface MentionListProps extends SuggestionProps<MentionSuggestion> {
  selectedIndex: number;
  onSelect: (index: number) => void;
  onSelectIndex: (index: number) => void;
}

const MentionList = React.forwardRef<HTMLDivElement, MentionListProps>(
  (props, ref) => {
    const handleItemClick = (item: MentionSuggestion) => {
      props.command(item);
    };

    return (
      <div
        ref={ref}
        className="mention-suggestions bg-secondary-bg border border-neutral-border rounded-lg shadow-lg max-h-[200px] overflow-auto z-[1000] mt-1"
      >
        {props.items && props.items.length > 0 ? (
          props.items.map((item, index) => (
            <button
              key={item.id || index}
              className={cn(
                "mention-suggestion-item w-full text-left px-3 py-2 text-sm text-primary-text cursor-pointer transition-colors",
                index === props.selectedIndex && "bg-secondary-bg"
              )}
              onClick={() => handleItemClick(item)}
              onMouseEnter={() => props.onSelectIndex(index)}
            >
              @{item.display}
            </button>
          ))
        ) : (
          <div className="px-3 py-2 text-sm text-secondary-text">No results</div>
        )}
      </div>
    );
  }
);

MentionList.displayName = "MentionList";

export interface MentionInputRef {
  focus: () => void;
  blur: () => void;
}

export const MentionInput = React.forwardRef<MentionInputRef, MentionInputProps>(
  (
    {
      value,
      onChange,
      onKeyDown,
      placeholder,
      disabled,
      className,
      fetchSuggestions = defaultFetchSuggestions,
    },
    ref
  ) => {
    const [suggestionState, setSuggestionState] = React.useState<SuggestionProps<MentionSuggestion> | null>(null);
    const suggestionStateRef = React.useRef<SuggestionProps<MentionSuggestion> | null>(null);
    const [, setSelectedIndex] = React.useState(0);
    const selectedIndexRef = React.useRef(0);
    const mentionJustAddedRef = React.useRef(false);
    const containerRef = React.useRef<HTMLDivElement>(null);
    const editorRef = React.useRef<HTMLDivElement>(null);
    const suggestionContainerRef = React.useRef<HTMLDivElement | null>(null);
    const suggestionRootRef = React.useRef<Root | null>(null);
    const editorInstanceRef = React.useRef<Editor | null>(null);

    // Convert plain text with mention tokens to TipTap JSON
    const textToEditorContent = React.useCallback((text: string) => {
      if (!text) {
        return {
          type: "doc",
          content: [
            {
              type: "paragraph",
            },
          ],
        };
      }

      // Parse mentions in format @[handle](id)
      const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g;
      const parts: MentionPart[] = [];
      let lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = mentionRegex.exec(text)) !== null) {
        // Add text before mention
        if (match.index > lastIndex) {
          const textBefore = text.substring(lastIndex, match.index);
          if (textBefore) {
            parts.push({
              type: "text",
              text: textBefore,
            });
          }
        }

        // Add mention
        parts.push({
          type: "mention",
          attrs: {
            id: match[2],
            label: match[1],
          },
        });

        lastIndex = mentionRegex.lastIndex;
      }

      // Add remaining text
      if (lastIndex < text.length) {
        const textAfter = text.substring(lastIndex);
        if (textAfter) {
          parts.push({
            type: "text",
            text: textAfter,
          });
        }
      }

      // If no mentions, just return plain text
      if (parts.length === 0) {
        return {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: text ? [{ type: "text", text }] : [],
            },
          ],
        };
      }

      // Group consecutive text nodes
      const groupedParts: MentionPart[] = [];
      let currentText = "";

      for (const part of parts) {
        if (part.type === "text") {
          currentText += part.text || "";
        } else {
          if (currentText) {
            groupedParts.push({ type: "text", text: currentText });
            currentText = "";
          }
          groupedParts.push(part);
        }
      }

      if (currentText) {
        groupedParts.push({ type: "text", text: currentText });
      }

      return {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: groupedParts.map((part) => {
              if (part.type === "text") {
                return { type: "text", text: part.text || "" };
              } else {
                return {
                  type: "mention",
                  attrs: part.attrs,
                };
              }
            }),
          },
        ],
      };
    }, []);

    // Convert TipTap JSON to plain text with mention tokens
    const editorContentToText = React.useCallback((json: MentionDocNode | null | undefined): string => {
      if (!json || !json.content) return "";

      let result = "";

      const processNode = (node: MentionDocNode) => {
        if (node.type === "text") {
          result += node.text || "";
        } else if (node.type === "mention") {
          const id = node.attrs?.id || "";
          const label = node.attrs?.label || "";
          result += `@[${label}](${id})`;
        } else if (node.content && Array.isArray(node.content)) {
          node.content.forEach(processNode);
        }
      };

      json.content.forEach(processNode);
      return result;
    }, []);

    // Suggestion configuration
    // Note: editor is automatically provided by TipTap when used with Mention.configure
    const suggestion: Omit<SuggestionOptions<MentionSuggestion>, 'editor'> = {
      char: "@",
      items: ({ query }) => {
        return new Promise((resolve) => {
          fetchSuggestions(query, (data) => {
            resolve(data);
          });
        });
      },
      render: () => {
        return {
          onStart: (props: SuggestionProps<MentionSuggestion>) => {
            setSuggestionState(props);
            suggestionStateRef.current = props;
            setSelectedIndex(0);
            selectedIndexRef.current = 0;
            // Create container for suggestions
            if (!suggestionContainerRef.current) {
              suggestionContainerRef.current = document.createElement("div");
              suggestionContainerRef.current.className = "mention-suggestions-portal";
              document.body.appendChild(suggestionContainerRef.current);
              suggestionRootRef.current = createRoot(suggestionContainerRef.current);
            }
            updateSuggestionPosition(props);
            // Render suggestions
            if (suggestionRootRef.current && props.items.length > 0) {
              suggestionRootRef.current.render(
                React.createElement(MentionList, {
                  ...props,
                  selectedIndex: 0,
                  onSelect: (index: number) => {
                    if (props.items[index]) {
                      props.command(props.items[index]);
                    }
                  },
                  onSelectIndex: (index: number) => {
                    setSelectedIndex(index);
                    selectedIndexRef.current = index;
                  },
                })
              );
            }
          },
          onUpdate: (props: SuggestionProps<MentionSuggestion>) => {
            setSuggestionState(props);
            suggestionStateRef.current = props;
            // Reset selected index when items change
            const newIndex = selectedIndexRef.current >= props.items.length ? 0 : selectedIndexRef.current;
            setSelectedIndex(newIndex);
            selectedIndexRef.current = newIndex;
            updateSuggestionPosition(props);
            // Update suggestions
            if (suggestionRootRef.current && props.items.length > 0) {
              suggestionRootRef.current.render(
                React.createElement(MentionList, {
                  ...props,
                  selectedIndex: newIndex,
                  onSelect: (index: number) => {
                    if (props.items[index]) {
                      props.command(props.items[index]);
                    }
                  },
                  onSelectIndex: (index: number) => {
                    setSelectedIndex(index);
                    selectedIndexRef.current = index;
                  },
                })
              );
            }
          },
          onKeyDown: (props: SuggestionKeyDownProps) => {
            const currentState = suggestionStateRef.current;
            if (!currentState) return false;

            if (props.event.key === "Escape") {
              props.event.preventDefault();
              setSuggestionState(null);
              suggestionStateRef.current = null;
              return true;
            }
            if (props.event.key === "ArrowUp") {
              props.event.preventDefault();
              const currentIndex = selectedIndexRef.current;
              const newIndex = currentIndex > 0 ? currentIndex - 1 : currentState.items.length - 1;
              setSelectedIndex(newIndex);
              selectedIndexRef.current = newIndex;
              // Update the rendered component
              if (suggestionRootRef.current) {
                suggestionRootRef.current.render(
                  React.createElement(MentionList, {
                    ...currentState,
                    selectedIndex: newIndex,
                    onSelect: (index: number) => {
                      if (currentState.items[index]) {
                        currentState.command(currentState.items[index]);
                      }
                    },
                    onSelectIndex: (index: number) => {
                      setSelectedIndex(index);
                      selectedIndexRef.current = index;
                    },
                  })
                );
              }
              return true;
            }
            if (props.event.key === "ArrowDown") {
              props.event.preventDefault();
              const currentIndex = selectedIndexRef.current;
              const newIndex = currentIndex < currentState.items.length - 1 ? currentIndex + 1 : 0;
              setSelectedIndex(newIndex);
              selectedIndexRef.current = newIndex;
              // Update the rendered component
              if (suggestionRootRef.current) {
                suggestionRootRef.current.render(
                  React.createElement(MentionList, {
                    ...currentState,
                    selectedIndex: newIndex,
                    onSelect: (index: number) => {
                      if (currentState.items[index]) {
                        currentState.command(currentState.items[index]);
                      }
                    },
                    onSelectIndex: (index: number) => {
                      setSelectedIndex(index);
                      selectedIndexRef.current = index;
                    },
                  })
                );
              }
              return true;
            }
            if (props.event.key === "Enter") {
              props.event.preventDefault();
              const currentIndex = selectedIndexRef.current;
              const editor = currentState.editor;
              const range = currentState.range;

              // If there's a selected item, use it
              if (currentState.items.length > 0 && currentState.items[currentIndex]) {
                currentState.command(currentState.items[currentIndex]);
              }
              // If no matching suggestions, create a mention with the full text after @
              else {
                // Get the current cursor position from the editor
                const { $from } = editor.state.selection;
                const currentPos = $from.pos;

                // Find the @ position by reading backwards from current cursor
                let atPos = currentPos;
                let foundAt = false;

                // Read backwards to find the @ character
                while (atPos > 0) {
                  const char = editor.state.doc.textBetween(atPos - 1, atPos, "");
                  if (char === "@") {
                    foundAt = true;
                    atPos = atPos - 1; // Position of @
                    break;
                  }
                  atPos--;
                  // Safety check - don't go too far back (max 200 chars)
                  if (currentPos - atPos > 200) break;
                }

                let queryText = "";
                let replaceFrom = range.from;
                // Always use current cursor position to ensure we capture everything
                let replaceTo = currentPos;

                if (foundAt) {
                  // Read from @ to current cursor position (skip the @ itself)
                  queryText = editor.state.doc.textBetween(atPos + 1, currentPos, "");
                  replaceFrom = atPos; // Start from @ position
                  replaceTo = currentPos; // End at current cursor
                } else {
                  // Fallback: try using the range, but extend to current cursor
                  const { from, to } = range;
                  queryText = editor.state.doc.textBetween(from + 1, to, "");
                  replaceFrom = from;
                  // Use the larger of range.to or currentPos to ensure we get everything
                  replaceTo = Math.max(to, currentPos);
                }

                // If still empty, try using currentState properties
                if (!queryText || queryText.trim().length === 0) {
                  // Use text property which should contain @username
                  const fullText = currentState.text || "";
                  if (fullText) {
                    queryText = fullText.replace(/^@/, "").trim();
                  } else {
                    // Use query property
                    queryText = currentState.query || "";
                  }
                  // Use the range if we're using fallback, but extend to current cursor
                  replaceFrom = range.from;
                  replaceTo = Math.max(range.to, currentPos);
                }

                // Clean up the query text (remove any trailing spaces, newlines, or special chars)
                queryText = queryText.trim().replace(/[\s\n\r]+/g, "");

                // If we have query text, create a mention pill
                if (queryText.length > 0) {
                  // Ensure replaceTo is at least currentPos to catch everything typed
                  replaceTo = Math.max(replaceTo, currentPos);

                  // Delete the text from @ to cursor, then insert the mention
                  // This ensures we replace everything, not leave leftover text
                  editor
                    .chain()
                    .focus()
                    .deleteRange({ from: replaceFrom, to: replaceTo })
                    .insertContentAt(replaceFrom, [
                      {
                        type: "mention",
                        attrs: {
                          id: queryText,
                          label: queryText,
                        },
                      },
                      {
                        type: "text",
                        text: " ",
                      },
                    ])
                    .run();

                  mentionJustAddedRef.current = true;
                  setTimeout(() => {
                    mentionJustAddedRef.current = false;
                  }, 200);

                  // Exit suggestion mode
                  setSuggestionState(null);
                  suggestionStateRef.current = null;
                }
              }
              return true;
            }
            return false;
          },
          onExit: () => {
            setSuggestionState(null);
            suggestionStateRef.current = null;
            setSelectedIndex(0);
            selectedIndexRef.current = 0;
            if (suggestionRootRef.current) {
              suggestionRootRef.current.unmount();
              suggestionRootRef.current = null;
            }
            if (suggestionContainerRef.current) {
              document.body.removeChild(suggestionContainerRef.current);
              suggestionContainerRef.current = null;
            }
          },
        };
      },
      command: ({ editor, range, props }) => {
        editor
          .chain()
          .focus()
          .insertContentAt(range, [
            {
              type: "mention",
              attrs: {
                id: props.id,
                label: props.display,
              },
            },
            {
              type: "text",
              text: " ",
            },
          ])
          .run();

        mentionJustAddedRef.current = true;
        setTimeout(() => {
          mentionJustAddedRef.current = false;
        }, 200);
      },
    };

    const updateSuggestionPosition = (props: SuggestionProps<MentionSuggestion>) => {
      if (suggestionContainerRef.current && props.clientRect) {
        const rect = props.clientRect();
        if (rect) {
          suggestionContainerRef.current.style.position = "fixed";
          // Position above the input: align to top of input and translate up
          suggestionContainerRef.current.style.top = `${rect.top + window.scrollY}px`;
          suggestionContainerRef.current.style.left = `${rect.left + window.scrollX}px`;
          suggestionContainerRef.current.style.transform = "translateY(-100%)";
          suggestionContainerRef.current.style.marginTop = "-4px"; // Small gap between input and suggestions
          suggestionContainerRef.current.style.zIndex = "1000";
          suggestionContainerRef.current.style.backgroundColor = "var(--secondary-bg)";
        }
      }
    };

    const editor = useEditor({
      extensions: [
        StarterKit.configure({
          // Disable heading, blockquote, etc. - keep it simple
          heading: false,
          blockquote: false,
          codeBlock: false,
          horizontalRule: false,
        }),
        CustomMention.configure({
          suggestion,
        }),
        Placeholder.configure({
          placeholder: placeholder || "Type your message...",
        }),
      ],
      content: textToEditorContent(value),
      onUpdate: ({ editor }) => {
        const json = editor.getJSON();
        const text = editorContentToText(json);
        onChange(text);
      },
      editable: !disabled,
      immediatelyRender: false, // Prevent SSR hydration mismatches
      editorProps: {
        attributes: {
          class: cn(
            "mention-input-editor",
            "min-h-[40px] max-h-[120px] overflow-auto",
            "px-3 py-2",
            "bg-secondary-bg text-primary-text",
            disabled && "opacity-50 cursor-not-allowed"
          ),
          "data-placeholder": placeholder || "",
        },
      },
    });

    // Store editor instance
    React.useEffect(() => {
      editorInstanceRef.current = editor;
    }, [editor]);

    // Expose focus and blur methods via ref
    React.useImperativeHandle(ref, () => ({
      focus: () => {
        editor?.commands.focus();
      },
      blur: () => {
        editor?.commands.blur();
      },
    }));

    // Update editor content when value prop changes externally
    React.useEffect(() => {
      if (!editor) return;
      const currentText = editorContentToText(editor.getJSON());
      if (currentText !== value) {
        editor.commands.setContent(textToEditorContent(value));
      }
    }, [value, editor, textToEditorContent, editorContentToText]);

    // Handle keyboard events
    const handleKeyDown = React.useCallback(
      (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
          // Check if we're in mention selection mode
          if (mentionJustAddedRef.current) {
            // Mention was just added, don't send message
            return;
          }

          // Check if suggestions are visible
          if (suggestionState) {
            // Let TipTap handle the Enter to select mention
            return;
          }
        }

        // For all other cases, call the parent handler
        if (onKeyDown) {
          onKeyDown(e);
        }
      },
      [onKeyDown, suggestionState]
    );

    // Cleanup on unmount
    React.useEffect(() => {
      return () => {
        if (suggestionRootRef.current) {
          suggestionRootRef.current.unmount();
          suggestionRootRef.current = null;
        }
        if (suggestionContainerRef.current) {
          document.body.removeChild(suggestionContainerRef.current);
          suggestionContainerRef.current = null;
        }
      };
    }, []);

    // Only render on client side to avoid SSR issues
    const [isMounted, setIsMounted] = React.useState(false);

    React.useEffect(() => {
      setIsMounted(true);
    }, []);

    if (!editor || !isMounted) {
      return (
        <div ref={containerRef} className={cn("relative w-full", className)}>
          <div
            className={cn(
              "mention-input-editor",
              "min-h-[40px] max-h-[120px] overflow-auto",
              "px-3 py-2",
              "bg-secondary-bg text-primary-text",
              disabled && "opacity-50 cursor-not-allowed"
            )}
            data-placeholder={placeholder || ""}
          />
        </div>
      );
    }

    return (
      <div ref={containerRef} className={cn("relative w-full", className)}>
        <div ref={editorRef}>
          <EditorContent editor={editor} onKeyDown={handleKeyDown} />
        </div>
        <style jsx global>{`
          .mention-input-editor {
            font-size: inherit;
            font-family: inherit;
          }

          .mention-input-editor:focus {
            outline: none !important;
            border: none !important;
            box-shadow: none !important;
          }

          .mention-input-editor *:focus {
            outline: none !important;
          }

          .mention-input-editor .ProseMirror:focus {
            outline: none !important;
            border: none !important;
            box-shadow: none !important;
          }

          .mention-input-editor .ProseMirror-focused {
            outline: none !important;
            border: none !important;
            box-shadow: none !important;
          }

          .mention-input-editor p {
            margin: 0;
          }

          .mention-input-editor p.is-editor-empty:first-child::before {
            content: attr(data-placeholder);
            float: left;
            color: hsl(var(--secondary-text));
            pointer-events: none;
            height: 0;
          }

          .mention-pill {
            background-color: rgba(219, 68, 70, 0.15);
            color: rgba(219, 68, 70, 1);
            padding: 2px 6px;
            border-radius: 4px;
            font-weight: 500;
            text-decoration: none;
            display: inline-block;
            cursor: default;
          }

          .mention-suggestions {
            background-color: (var(--secondary-bg);
            border: 1px solid hsl(var(--neutral-border));
            border-radius: 8px;
            font-size: 14px;
            max-height: 200px;
            overflow: auto;
            box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
            z-index: 1000;
            margin-top: 4px;
          }

          .mention-suggestion-item {
            padding: 8px 12px;
            background-color: transparent;
            color: hsl(var(--primary-text));
            cursor: pointer;
            border-radius: 4px;
          }

          .mention-suggestion-item:hover {
            background-color: hsl(var(--secondary-bg));
            color: hsl(var(--primary-text));
          }
        `}</style>
      </div>
    );
  }
);

MentionInput.displayName = "MentionInput";
