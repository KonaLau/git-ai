export type GitHubUser = {
  login: string;
  avatarUrl: string;
};

export type GitHubRepoSummary = {
  owner: string;
  name: string;
  fullName: string;
  htmlUrl: string;
};

export type GitHubSession = {
  connected: boolean;
  source: "env" | "cookie" | null;
  user?: GitHubUser;
  repo: GitHubRepoSummary;
  error?: string;
};

export type RepoInfo = GitHubRepoSummary & {
  defaultBranch: string;
  private: boolean;
  description: string | null;
};

export type RepoEntry = {
  path: string;
  sha: string;
  size: number;
};

export type RepoTreePayload = {
  repo: RepoInfo;
  branch: string;
  branches: string[];
  files: RepoEntry[];
  truncated: boolean;
  readOnly: boolean;
};

export type RepoFilePayload = {
  path: string;
  sha: string;
  content: string;
  size: number;
  binary: boolean;
  readOnly: boolean;
};

const binaryExtensions = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "ico",
  "bmp",
  "pdf",
  "zip",
  "gz",
  "woff",
  "woff2",
  "ttf",
  "otf",
  "mp3",
  "mp4",
  "webm",
  "wasm",
]);

export function isBinaryPath(path: string) {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  return binaryExtensions.has(extension);
}

export function languageForPath(path: string) {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  const languages: Record<string, string> = {
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    jsx: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    json: "json",
    md: "markdown",
    mdx: "markdown",
    css: "css",
    scss: "scss",
    html: "html",
    svg: "xml",
    xml: "xml",
    yml: "yaml",
    yaml: "yaml",
    toml: "ini",
    ini: "ini",
    sh: "shell",
    ps1: "powershell",
    py: "python",
    go: "go",
    rs: "rust",
    java: "java",
    sql: "sql",
  };
  return languages[extension] ?? "plaintext";
}

export function defaultContentForPath(path: string) {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";

  if (extension === "md" || extension === "mdx") return "# New file\n";
  if (extension === "json") return "{}\n";
  if (extension === "tsx" || extension === "jsx") {
    return "export default function Page() {\n  return <main />;\n}\n";
  }
  if (extension === "ts" || extension === "js") return "// New file\n";
  if (extension === "css") return "/* New file */\n";
  return "\n";
}

export function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
