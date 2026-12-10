"use client";

import dynamic from "next/dynamic";
import { ChevronRight, FileCode2, Loader2 } from "lucide-react";
import type { BeforeMount } from "@monaco-editor/react";
import type { GameLevel, RepoFile } from "@/lib/git-game";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <EditorLoading />,
});

const languageMap: Record<string, string> = {
  tsx: "typescript",
  ts: "typescript",
  jsx: "javascript",
  js: "javascript",
  mdx: "markdown",
  ini: "ini",
  powershell: "powershell",
  ps1: "powershell",
  markdown: "markdown",
  xml: "xml",
};

const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("git-quest", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "7a8f6c", fontStyle: "italic" },
      { token: "keyword", foreground: "2f7d00", fontStyle: "bold" },
      { token: "keyword.control", foreground: "2f7d00", fontStyle: "bold" },
      { token: "string", foreground: "b45309" },
      { token: "string.escape", foreground: "a16207" },
      { token: "number", foreground: "1899d6" },
      { token: "type", foreground: "7048e8" },
      { token: "type.identifier", foreground: "7048e8" },
      { token: "tag", foreground: "2f7d00" },
      { token: "attribute.name", foreground: "a16207" },
      { token: "attribute.value", foreground: "b45309" },
      { token: "variable", foreground: "3c3c3c" },
      { token: "delimiter", foreground: "6b6b6b" },
    ],
    colors: {
      "editor.background": "#ffffff",
      "editor.foreground": "#3c3c3c",
      "editorLineNumber.foreground": "#a8b3a0",
      "editorLineNumber.activeForeground": "#3f7d12",
      "editor.lineHighlightBackground": "#f4f9ec",
      "editor.selectionBackground": "#d7f5b8",
      "editor.inactiveSelectionBackground": "#eaf7dc",
      "editorCursor.foreground": "#58cc02",
      "editorIndentGuide.background1": "#edf2e8",
      "editorIndentGuide.activeBackground1": "#cfe3bd",
      "editorWidget.background": "#ffffff",
      "editorWidget.border": "#e5e5e5",
      "editorHoverWidget.background": "#ffffff",
      "editorHoverWidget.border": "#e5e5e5",
      "scrollbarSlider.background": "#c9d8bd66",
      "scrollbarSlider.hoverBackground": "#b7cca9aa",
      "scrollbarSlider.activeBackground": "#9fb990",
      "editorOverviewRuler.border": "#00000000",
    },
  });
};

export function VSCodeEditor({
  level,
  activeFile,
  dirty = false,
  onChange,
}: {
  level: GameLevel;
  activeFile?: RepoFile;
  dirty?: boolean;
  onChange?: (path: string, value: string) => void;
}) {
  if (!activeFile) {
    return (
      <div className="flex flex-1 items-center justify-center bg-white p-8 text-center">
        <div>
          <FileCode2 className="mx-auto size-10 text-[#c9d8bd]" />
          <p className="mt-3 text-[12px] font-bold text-[#6b6b6b]">
            左侧选择一个文件开始编辑
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <div className="flex h-9 shrink-0 items-stretch border-b border-[#dfe6d7] bg-[#eef4e7]">
        <div className="flex min-w-0 items-center gap-1.5 border-t-2 border-t-duo-green bg-white px-3">
          <FileCode2 className="size-3.5 shrink-0 text-[#1899d6]" />
          <span className="truncate text-[10px] font-bold text-[#3c3c3c]">
            {activeFile.path.slice(activeFile.path.lastIndexOf("/") + 1)}
          </span>
          <span
            className={
              dirty
                ? "size-1.5 shrink-0 rounded-full bg-[#e2a400]"
                : "size-1.5 shrink-0 rounded-full bg-duo-green"
            }
          />
        </div>
        <button
          type="button"
          className="flex size-9 items-center justify-center text-[#8c8c8c] hover:text-[#3c3c3c]"
          aria-label="关闭标签页"
        >
          ×
        </button>
        <div className="ml-auto hidden items-center gap-2 px-3 sm:flex">
          <span className="rounded-full border border-[#b8ef8f] bg-duo-green-soft px-1.5 py-0.5 text-[8px] font-extrabold tracking-wide text-duo-green-dark uppercase">
            Monaco
          </span>
          <span className="font-mono text-[9px] font-medium text-[#7a8f6c]">
            {activeFile.language ?? "plaintext"}
          </span>
        </div>
      </div>

      <div className="flex h-7 shrink-0 items-center gap-1 overflow-hidden border-b border-[#edf2e8] bg-[#fbfcf8] px-3 text-[9px] font-semibold text-[#6b6b6b]">
        <span className="truncate">{level.chapter}</span>
        {activeFile.path.split("/").map((part) => (
          <span key={part} className="flex min-w-0 items-center gap-1">
            <ChevronRight className="size-2.5 shrink-0" />
            <span className="truncate">{part}</span>
          </span>
        ))}
      </div>

      <div className="relative min-h-0 flex-1">
        <MonacoEditor
          height="100%"
          width="100%"
          path={activeFile.path}
          defaultLanguage={toMonacoLanguage(activeFile.language)}
          defaultValue={activeFile.content ?? ""}
          theme="git-quest"
          beforeMount={defineTheme}
          loading={<EditorLoading />}
          onChange={(value) => onChange?.(activeFile.path, value ?? "")}
          options={{
            automaticLayout: true,
            minimap: { enabled: false },
            fontSize: 12,
            lineHeight: 22,
            fontFamily: "Consolas, 'Courier New', monospace",
            lineNumbersMinChars: 3,
            glyphMargin: false,
            folding: false,
            scrollBeyondLastLine: false,
            wordWrap: "off",
            renderLineHighlight: "line",
            scrollbar: {
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
            },
            padding: { top: 10, bottom: 10 },
            overviewRulerLanes: 0,
            fixedOverflowWidgets: true,
            contextmenu: false,
            ariaLabel: "代码编辑器",
          }}
        />
      </div>
    </div>
  );
}

function EditorLoading() {
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-white text-[11px] font-bold text-[#6b6b6b]">
      <Loader2 className="size-3.5 animate-spin text-duo-green" />
      正在加载 Monaco Editor…
    </div>
  );
}

function toMonacoLanguage(language?: string) {
  if (!language) return "plaintext";
  return languageMap[language.toLowerCase()] ?? language;
}
