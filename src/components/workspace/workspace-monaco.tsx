"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import type { BeforeMount } from "@monaco-editor/react";
import { languageForPath } from "@/lib/github-types";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <EditorLoading />,
});

const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("git-quest-vscode", {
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
      "editorWidget.border": "#dfe6d7",
      "editorHoverWidget.background": "#ffffff",
      "editorHoverWidget.border": "#dfe6d7",
      "scrollbarSlider.background": "#c9d8bd66",
      "scrollbarSlider.hoverBackground": "#b7cca9aa",
      "scrollbarSlider.activeBackground": "#9fb990",
      "editorOverviewRuler.border": "#00000000",
    },
  });
};

type WorkspaceMonacoProps = {
  path: string;
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
};

export function WorkspaceMonaco({
  path,
  value,
  readOnly,
  onChange,
}: WorkspaceMonacoProps) {
  return (
    <MonacoEditor
      height="100%"
      width="100%"
      path={path}
      language={languageForPath(path)}
      value={value}
      theme="git-quest-vscode"
      beforeMount={defineTheme}
      loading={<EditorLoading />}
      onChange={(next) => onChange(next ?? "")}
      options={{
        automaticLayout: true,
        readOnly,
        domReadOnly: readOnly,
        minimap: { enabled: false },
        fontSize: 13,
        lineHeight: 22,
        fontFamily: "Consolas, 'Courier New', monospace",
        lineNumbersMinChars: 3,
        glyphMargin: false,
        folding: true,
        scrollBeyondLastLine: false,
        wordWrap: "off",
        tabSize: 2,
        insertSpaces: true,
        renderLineHighlight: "line",
        scrollbar: {
          verticalScrollbarSize: 9,
          horizontalScrollbarSize: 9,
        },
        padding: { top: 12, bottom: 12 },
        overviewRulerLanes: 0,
        fixedOverflowWidgets: true,
        contextmenu: true,
        ariaLabel: "VS Code 风格代码编辑器",
      }}
    />
  );
}

function EditorLoading() {
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-white text-[11px] font-bold text-ink-soft">
      <Loader2 className="size-4 animate-spin text-duo-green" />
      正在加载 Monaco Editor…
    </div>
  );
}
