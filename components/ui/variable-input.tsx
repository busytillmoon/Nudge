"use client";

import * as React from "react";
import { createRoot, Root } from "react-dom/client";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Mention from "@tiptap/extension-mention";
import Placeholder from "@tiptap/extension-placeholder";
import { SuggestionOptions, SuggestionProps, SuggestionKeyDownProps } from "@tiptap/suggestion";
import { mergeAttributes } from "@tiptap/core";
import { cn } from "@/lib/utils";

type VariableSuggestion = {
  id: string;
  label: string;
  description?: string;
};

export interface VariableInputRef {
  focus: () => void;
  blur: () => void;
  insertVariable: (id: string, label?: string) => void;
}

interface VariableInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  suggestions: VariableSuggestion[];
  canInsertVariable?: (id: string) => boolean;
}

const VariableMention = Mention.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-id"),
        renderHTML: (attributes) => {
          if (!attributes.id) return {};
          return { "data-id": attributes.id };
        },
      },
      label: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-label"),
        renderHTML: (attributes) => {
          if (!attributes.label) return {};
          return { "data-label": attributes.label };
        },
      },
    };
  },
});

function parseLine(line: string) {
  const tokenRegex = /\{\{(\w+)\}\}/g;
  const parts: Array<{ type: "text"; text: string } | { type: "mention"; id: string; label: string }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      const before = line.slice(lastIndex, match.index);
      if (before) parts.push({ type: "text", text: before });
    }
    parts.push({ type: "mention", id: match[1], label: `{{${match[1]}}}` });
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    const after = line.slice(lastIndex);
    if (after) parts.push({ type: "text", text: after });
  }

  return parts;
}

function textToContent(text: string) {
  if (!text) {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }

  const lines = text.split("\n");

  return {
    type: "doc",
    content: lines.map((line) => {
      const parts = parseLine(line);
      return {
        type: "paragraph",
        content: parts.map((part) =>
          part.type === "text"
            ? { type: "text", text: part.text }
            : { type: "mention", attrs: { id: part.id, label: part.label } }
        ),
      };
    }),
  };
}

function contentToText(json: any): string {
  if (!json || !json.content) return "";

  const paragraphTexts: string[] = [];

  for (const node of json.content) {
    let paraText = "";
    const walk = (n: any) => {
      if (n.type === "text") {
        paraText += n.text || "";
      } else if (n.type === "mention") {
        paraText += `{{${n.attrs?.id || ""}}}`;
      } else if (n.type === "hardBreak") {
        paraText += "\n";
      } else if (n.content) {
        n.content.forEach(walk);
      }
    };
    if (node.content) {
      node.content.forEach(walk);
    }
    paragraphTexts.push(paraText);
  }

  return paragraphTexts.join("\n");
}

export const VariableInput = React.forwardRef<VariableInputRef, VariableInputProps>(
  ({ value, onChange, placeholder, disabled, className, suggestions, canInsertVariable }, ref) => {
    const suggestionsRef = React.useRef<VariableSuggestion[]>(suggestions);
    const [suggestionState, setSuggestionState] =
      React.useState<SuggestionProps<VariableSuggestion> | null>(null);
    const suggestionStateRef = React.useRef<SuggestionProps<VariableSuggestion> | null>(null);
    const [selectedIndex, setSelectedIndex] = React.useState(0);
    const selectedIndexRef = React.useRef(0);
    const suggestionContainerRef = React.useRef<HTMLDivElement | null>(null);
    const suggestionRootRef = React.useRef<Root | null>(null);
    const editorInstanceRef = React.useRef<Editor | null>(null);

    const closeSuggestions = () => {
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
    };

    React.useEffect(() => {
      suggestionsRef.current = suggestions;
    }, [suggestions]);

    const canInsertRef = React.useRef<((id: string) => boolean) | undefined>(canInsertVariable);

    React.useEffect(() => {
      canInsertRef.current = canInsertVariable;
    }, [canInsertVariable]);

    const suggestion: Omit<SuggestionOptions<VariableSuggestion>, "editor"> = {
      char: "{{",
      items: ({ query, editor, range }: { query: string; editor: Editor; range?: { from: number; to: number } }) => {
        const from = range?.from ?? editor.state.selection.from;
        const lookback = editor.state.doc.textBetween(Math.max(from - 50, 0), from, "");
        const lastOpen = lookback.lastIndexOf("{{");
        if (lastOpen === -1) return [];
        const afterOpen = lookback.slice(lastOpen + 2);
        if (afterOpen.includes("}}")) return [];
        const q = query.trim().replace(/^{+/, "").toLowerCase();
        if (!q) {
          const currentSuggestions = suggestionsRef.current || [];
          return currentSuggestions;
        }
        const source = suggestionsRef.current || [];
        const sug = source.filter(
          (item) =>
            item.id.toLowerCase().includes(q) ||
            item.label.toLowerCase().includes(q) ||
            (item.description ? item.description.toLowerCase().includes(q) : false)
        );
        return sug;
      },
      render: () => ({
        onStart: (props: SuggestionProps<VariableSuggestion>) => {
          setSuggestionState(props);
          suggestionStateRef.current = props;
          setSelectedIndex(0);
          selectedIndexRef.current = 0;
          if (!suggestionContainerRef.current) {
            suggestionContainerRef.current = document.createElement("div");
            suggestionContainerRef.current.className = "variable-suggestions-portal";
            document.body.appendChild(suggestionContainerRef.current);
            suggestionRootRef.current = createRoot(suggestionContainerRef.current);
          }
          if (suggestionContainerRef.current && props.clientRect) {
            const rect = props.clientRect();
            if (rect) {
              suggestionContainerRef.current.style.position = "fixed";
              suggestionContainerRef.current.style.top = `${rect.bottom + window.scrollY}px`;
              suggestionContainerRef.current.style.left = `${rect.left + window.scrollX}px`;
              suggestionContainerRef.current.style.zIndex = "1000";
              suggestionContainerRef.current.style.pointerEvents = "auto";
            }
          }
          if (suggestionRootRef.current) {
            suggestionRootRef.current.render(
              React.createElement(SuggestionList, {
                ...props,
                selectedIndex: 0,
                onSelectIndex: (index: number) => {
                  setSelectedIndex(index);
                  selectedIndexRef.current = index;
                },
              })
            );
          }
        },
        onUpdate: (props: SuggestionProps<VariableSuggestion>) => {
          setSuggestionState(props);
          suggestionStateRef.current = props;
          const newIndex = selectedIndexRef.current >= props.items.length ? 0 : selectedIndexRef.current;
          setSelectedIndex(newIndex);
          selectedIndexRef.current = newIndex;
          if (suggestionContainerRef.current && props.clientRect) {
            const rect = props.clientRect();
            if (rect) {
              suggestionContainerRef.current.style.position = "fixed";
              suggestionContainerRef.current.style.top = `${rect.bottom + window.scrollY}px`;
              suggestionContainerRef.current.style.left = `${rect.left + window.scrollX}px`;
              suggestionContainerRef.current.style.zIndex = "1000";
              suggestionContainerRef.current.style.pointerEvents = "auto";
            }
          }
          if (suggestionRootRef.current) {
            suggestionRootRef.current.render(
              React.createElement(SuggestionList, {
                ...props,
                selectedIndex: newIndex,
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
            if (suggestionRootRef.current) {
              suggestionRootRef.current.render(
                React.createElement(SuggestionList, {
                  ...currentState,
                  selectedIndex: newIndex,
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
            if (suggestionRootRef.current) {
              suggestionRootRef.current.render(
                React.createElement(SuggestionList, {
                  ...currentState,
                  selectedIndex: newIndex,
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
            const idx = selectedIndexRef.current;
            if (currentState.items.length > 0 && currentState.items[idx]) {
              currentState.command(currentState.items[idx]);
              return true;
            }
          }
          return false;
        },
        onExit: () => {
          closeSuggestions();
        },
      }),
      command: ({ editor, range, props }) => {
        const canInsert = canInsertRef.current;
        if (canInsert && !canInsert(props.id)) {
          return;
        }
        editor
          .chain()
          .focus()
          .insertContentAt(range, [
            {
              type: "mention",
              attrs: {
                id: props.id,
                label: `{{${props.label}}}`,
              },
            },
            { type: "text", text: " " },
          ])
          .run();
        closeSuggestions();
      },
    };

    const MentionWithChip = React.useMemo(() => {
      return VariableMention.extend({
        renderHTML({ node, HTMLAttributes }) {
          const label = String(node.attrs?.label ?? `{{${node.attrs?.id ?? ""}}}`);
          const attrs = mergeAttributes(HTMLAttributes, {
            "data-mention-node": "true",
            class: "variable-chip",
          });
          return [
            "span",
            attrs,
            ["span", { class: "variable-chip-label" }, label],
            [
              "button",
              {
                type: "button",
                class: "variable-chip-remove",
                "data-mention-remove": "true",
                contenteditable: "false",
                tabindex: "-1",
                "aria-label": "Remove variable",
              },
              "×",
            ],
          ];
        },
      }).configure({ suggestion });
    }, [suggestion]);

    const editor = useEditor({
      extensions: [
        StarterKit.configure({
          heading: false,
          blockquote: false,
          codeBlock: false,
          horizontalRule: false,
        }),
        MentionWithChip,
        Placeholder.configure({
          placeholder: placeholder || "Type your message...",
        }),
      ],
      content: textToContent(value),
      onUpdate: ({ editor }) => {
        const json = editor.getJSON();
        const text = contentToText(json);
        onChange(text);
      },
      editable: !disabled,
      immediatelyRender: false,
      editorProps: {
        attributes: {
          class: cn(
            "variable-input-editor",
            "min-h-[96px] max-h-[160px] overflow-y-auto overflow-x-hidden",
            "px-3 py-2",
            "bg-secondary-bg text-primary-text",
            disabled && "opacity-50 cursor-not-allowed"
          ),
          "data-placeholder": placeholder || "",
        },
        handleClick: (view, _pos, event) => {
          const target = event.target as HTMLElement | null;
          if (!target) return false;
          const removeEl = target.closest("[data-mention-remove]");
          if (!removeEl) return false;
          const mentionEl = target.closest("[data-mention-node]") as HTMLElement | null;
          if (!mentionEl) return false;
          const from = view.posAtDOM(mentionEl, 0);
          const node = view.state.doc.nodeAt(from);
          if (!node || node.type.name !== "mention") return false;
          view.dispatch(view.state.tr.delete(from, from + node.nodeSize));
          return true;
        },
      },
    });

    React.useEffect(() => {
      editorInstanceRef.current = editor;
    }, [editor]);

    React.useImperativeHandle(ref, () => ({
      focus: () => editor?.commands.focus(),
      blur: () => editor?.commands.blur(),
      insertVariable: (id: string, label?: string) => {
        const instance = editorInstanceRef.current;
        if (!instance) return;
        const chipLabel = label ?? `{{${id}}}`;
        instance
          .chain()
          .focus()
          .insertContent([
            {
              type: "mention",
              attrs: {
                id,
                label: chipLabel,
              },
            },
            { type: "text", text: " " },
          ])
          .run();
      },
    }));

    React.useEffect(() => {
      if (!editor) return;
      const current = contentToText(editor.getJSON());
      if (current !== value) {
        editor.commands.setContent(textToContent(value));
      }
    }, [value, editor]);

    const [isMounted, setIsMounted] = React.useState(false);
    React.useEffect(() => {
      setIsMounted(true);
    }, []);

    if (!editor || !isMounted) {
      return (
        <div className={cn("relative w-full", className)}>
          <div
            className={cn(
              "variable-input-editor",
              "min-h-[96px] max-h-[160px] overflow-auto",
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
      <div className={cn("relative w-full", className)}>
        <EditorContent editor={editor} />
        <style jsx global>{`
          .variable-input-editor {
            font-size: inherit;
            font-family: inherit;
            width: 100%;
            overflow-wrap: break-word;
            word-break: break-word;
            overflow-x: hidden;
          }
          .variable-input-editor p {
            margin: 0;
          }
          .variable-input-editor:focus,
          .variable-input-editor .ProseMirror:focus,
          .variable-input-editor .ProseMirror-focused {
            outline: none !important;
            border: none !important;
            box-shadow: none !important;
          }
          .variable-input-editor p.is-editor-empty:first-child::before {
            content: attr(data-placeholder);
            float: left;
            color: hsl(var(--secondary-text));
            pointer-events: none;
            height: 0;
          }
          .variable-chip {
            background-color: rgba(59, 130, 246, 0.15);
            color: rgb(59, 130, 246);
            border: 1px solid rgba(59, 130, 246, 0.4);
            padding: 1px 6px;
            border-radius: 6px;
            font-weight: 500;
            font-size: 12px;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            cursor: default;
          }
          .variable-chip-remove {
            appearance: none;
            border: none;
            background: transparent;
            color: inherit;
            font-size: 12px;
            line-height: 1;
            padding: 0;
            cursor: pointer;
          }
        `}</style>
      </div>
    );
  }
);

VariableInput.displayName = "VariableInput";
interface SuggestionListProps extends SuggestionProps<VariableSuggestion> {
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
}

const SuggestionList = React.forwardRef<HTMLDivElement, SuggestionListProps>(
  (props, ref) => {
    const handleItemClick = (item: VariableSuggestion) => {
      props.command(item);
    };
    return (
      <div
        ref={ref}
        className="variable-suggestions bg-secondary-bg border border-neutral-border rounded-lg shadow-lg max-h-[200px] overflow-auto z-[1000] mt-1 pointer-events-auto"
      >
        {props.items && props.items.length > 0 ? (
          props.items.map((item, index) => (
            <button
              key={item.id || index}
              className={cn(
                "variable-suggestion-item w-full text-left px-3 py-2 text-sm text-primary-text cursor-pointer transition-colors",
                index === props.selectedIndex && "bg-secondary-bg"
              )}
              onClick={() => handleItemClick(item)}
              onMouseDown={(event) => {
                event.preventDefault();
                event.stopPropagation();
                handleItemClick(item);
              }}
              onMouseEnter={() => props.onSelectIndex(index)}
            >
              <span className="font-medium">{`{{${item.label}}}`}</span>
              {item.description ? (
                <span className="ml-2 text-xs text-muted-foreground">{item.description}</span>
              ) : null}
            </button>
          ))
        ) : (
          <div className="px-3 py-2 text-sm text-secondary-text">No results</div>
        )}
      </div>
    );
  }
);

SuggestionList.displayName = "SuggestionList";
