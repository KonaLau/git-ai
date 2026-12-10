import {
  FileCode2,
  FileImage,
  FileJson,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";

const colors: Record<string, string> = {
  tsx: "text-[#1899d6]",
  ts: "text-[#1899d6]",
  jsx: "text-[#e2a400]",
  js: "text-[#e2a400]",
  mjs: "text-[#e2a400]",
  cjs: "text-[#e2a400]",
  json: "text-[#b45309]",
  css: "text-[#7048e8]",
  scss: "text-[#c026d3]",
  md: "text-[#57606a]",
  mdx: "text-[#57606a]",
  html: "text-[#d97706]",
  xml: "text-[#d97706]",
  svg: "text-[#d97706]",
  yml: "text-[#0f766e]",
  yaml: "text-[#0f766e]",
  toml: "text-[#0f766e]",
  sh: "text-[#15803d]",
  ps1: "text-[#0969da]",
  env: "text-[#b45309]",
};

export function WorkspaceFileIcon({
  path,
  className,
}: {
  path: string;
  className?: string;
}) {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const extension = name.includes(".")
    ? name.split(".").pop()?.toLowerCase() ?? ""
    : "";
  const size = cn("size-3.5 shrink-0", colors[extension] ?? "text-[#57606a]", className);

  if (extension === "json") return <FileJson className={size} />;
  if (["png", "jpg", "jpeg", "gif", "webp", "ico", "pdf"].includes(extension)) {
    return <FileImage className={size} />;
  }
  if (
    [
      "ts",
      "tsx",
      "js",
      "jsx",
      "mjs",
      "cjs",
      "css",
      "scss",
      "html",
      "xml",
      "svg",
      "md",
      "mdx",
      "yml",
      "yaml",
      "sh",
      "ps1",
    ].includes(extension)
  ) {
    return <FileCode2 className={size} />;
  }
  return <FileText className={size} />;
}
