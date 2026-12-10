"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import type { BeforeMount } from "@monaco-editor/react";
import { languageForPath } from "@/lib/github-types";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <EditorLoading />,
});

const defineGitHubTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("github-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6e7781", fontStyle: "italic" },
      { token: "keyword", foreground: "cf222e" },
      { token: "keyword.control", foreground: "cf222e" },
      { token: "string", foreground: "0a3069" },
      { token: "string.escape", foreground: "0550ae" },
      { token: "number", foreground: "0550ae" },
      { token: "type", foreground: "8250df" },
      { token: "type.identifier", foreground: "8250df" },
      { token: "tag", foreground: "116329" },
      { token: "attribute.name", foreground: "0550ae" },
      { token: "attribute.value", foreground: "0a3069" },
      { token: "delimiter", foreground: "24292f" },
    ],
    colors: {
      "editor.background": "#ffffff",
      "editor.foreground": "#24292f",
      "editorLineNumber.foreground": "#8c959f",
      "editorLineNumber.activeForeground": "#24292f",
      "editor.lineHighlightBackground": "#f6f8fa",
      "editor.selectionBackground": "#b6d7ff",
      "editor.inactiveSelectionBackground": "#dbe9ff",
      "editorCursor.foreground": "#0969da",
      "editorIndentGuide.background1": "#eaeef2",
      "editorIndentGuide.activeBackground1": "#d0d7de",
      "editorWidget.background": "#ffffff",
      "editorWidget.border": "#d0d7de",
      "editorHoverWidget.background": "#ffffff",
      "editorHoverWidget.border": "#d0d7de",
      "scrollbarSlider.background": "#8c959f33",
      "scrollbarSlider.hoverBackground": "#8c959f55",
      "scrollbarSlider.activeBackground": "#8c959f77",
      "editorOverviewRuler.border": "#00000000",
    },
  });
};

type RepoMonacoProps = {
  path: string;
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
};

export function RepoMonaco({
  path,
  value,
  readOnly,
  onChange,
}: RepoMonacoProps) {
  return (
    <MonacoEditor
      height="100%"
      width="100%"
      path={path}
      language={languageForPath(path)}
      value={value}
      theme="github-light"
      beforeMount={defineGitHubTheme}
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
        renderLineHighlight: "line",
        scrollbar: {
          verticalScrollbarSize: 8,
          horizontalScrollbarSize: 8,
        },
        padding: { top: 12, bottom: 12 },
        overviewRulerLanes: 0,
        fixedOverflowWidgets: true,
        ariaLabel: "GitHub 在线代码编辑器",
      }}
    />
  );
}

function EditorLoading() {
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-white text-[12px] font-semibold text-[#57606a]">
      <Loader2 className="size-4 animate-spin text-[#2da44e]" />
      正在加载 Monaco Editor…
    </div>
  );
}
