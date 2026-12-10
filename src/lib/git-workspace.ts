import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { isBinaryPath } from "@/lib/github-types";
import { WorkspaceError } from "@/lib/workspace-errors";
import { resolveGitExecutable } from "@/lib/workspace-store";
import type {
  WorkspaceChange,
  WorkspaceChangeStatus,
  WorkspaceCommandResult,
  WorkspaceFile,
  WorkspaceStatus,
  WorkspaceTreeFile,
} from "@/lib/workspace-types";

const MAX_FILE_SIZE = 1024 * 1024;
const MAX_TREE_FILES = 6000;
const MAX_COMMAND_OUTPUT = 20000;

let runtimeRoot: string | null = null;

export { WorkspaceError };

export function setRuntimeRoot(root: string | null) {
  runtimeRoot = root ? path.resolve(root) : null;
}

export function getRuntimeRoot() {
  return runtimeRoot ?? process.env.GIT_WORKSPACE_ROOT?.trim() ?? null;
}

function requireRoot() {
  const root = getRuntimeRoot();
  if (!root) {
    throw new WorkspaceError(
      "还没有选择项目目录。请先在旅程里创建或打开一个 Git 仓库。",
      409,
    );
  }
  return root;
}

export function assertWorkspaceEnabled() {
  if (process.env.VERCEL === "1" && !process.env.GIT_WORKSPACE_ROOT?.trim()) {
    throw new WorkspaceError(
      "Vercel 无持久磁盘。真实 Git 工作区需要配置 GIT_WORKSPACE_ROOT，并部署到可写服务器。",
      403,
    );
  }
}

type GitResult = {
  ok: boolean;
  code: number;
  stdout: string;
  stderr: string;
};

async function runGit(
  args: string[],
  options: { timeout?: number } = {},
): Promise<GitResult> {
  const finalArgs = [
    "-c",
    "core.quotepath=false",
    "-c",
    "color.ui=false",
    ...args,
  ];

  const root = requireRoot();
  const gitBin = await resolveGitExecutable();

  return new Promise((resolve) => {
    execFile(
      gitBin,
      finalArgs,
      {
        cwd: root,
        timeout: options.timeout ?? 20000,
        maxBuffer: 16 * 1024 * 1024,
        windowsHide: true,
        env: {
          ...process.env,
          GIT_TERMINAL_PROMPT: "0",
          GIT_PAGER: "cat",
        },
      },
      (error, stdout, stderr) => {
        const code =
          typeof error?.code === "number" ? error.code : error ? 1 : 0;
        resolve({
          ok: !error,
          code,
          stdout: String(stdout ?? ""),
          stderr: String(stderr ?? ""),
        });
      },
    );
  });
}

function trimOutput(value: string) {
  const text = value.replace(/\r\n/g, "\n").trim();
  return text.length > MAX_COMMAND_OUTPUT
    ? `${text.slice(0, MAX_COMMAND_OUTPUT)}\n…输出已截断`
    : text;
}

function gitOutput(result: GitResult) {
  return trimOutput([result.stdout, result.stderr].filter(Boolean).join("\n"));
}

async function requireRepo() {
  const result = await runGit(["rev-parse", "--is-inside-work-tree"]);

  if (!result.ok) {
    if (!result.stdout.trim() && !result.stderr.trim()) {
      throw new WorkspaceError(
        "服务器无法运行 git，请先安装 Git 并确认它在 PATH 中。",
        500,
      );
    }
    throw new WorkspaceError(
      "当前工作区不是 Git 仓库。可在终端运行 git init，或设置 GIT_WORKSPACE_ROOT 指向已有仓库。",
      400,
    );
  }

  if (result.stdout.trim() !== "true") {
    throw new WorkspaceError("当前目录不是 Git 工作区。", 400);
  }
}

export async function initRepository() {
  const result = await runGit(["init", "-b", "main"]);
  if (!result.ok) {
    throw new WorkspaceError(gitOutput(result) || "初始化仓库失败。", 400);
  }
  return {
    output: gitOutput(result) || "Git 仓库已初始化。",
    code: result.code,
  };
}

const BLOCKED_PATHS = [
  /^\.git(\/|$)/,
  /^\.git-workspace(\/|$)/,
  /^node_modules(\/|$)/,
  /^\.next(\/|$)/,
  /^\.vercel(\/|$)/,
];

function safePath(input: string) {
  const root = requireRoot();
  const rel = String(input ?? "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");

  if (!rel) throw new WorkspaceError("缺少文件路径。", 400);
  if (rel.length > 400) throw new WorkspaceError("文件路径过长。", 400);
  if (
    rel === ".env" ||
    (rel.startsWith(".env.") && rel !== ".env.example")
  ) {
    throw new WorkspaceError("不能通过在线编辑器修改 .env 密钥文件。", 403);
  }

  const parts = rel.split("/");
  if (parts.some((part) => !part || part === "." || part === "..")) {
    throw new WorkspaceError("文件路径不合法。", 400);
  }
  if (BLOCKED_PATHS.some((pattern) => pattern.test(rel))) {
    throw new WorkspaceError("该路径不允许在线编辑。", 403);
  }

  const abs = path.resolve(root, rel);
  const rootPrefix = root.endsWith(path.sep) ? root : `${root}${path.sep}`;
  if (!abs.startsWith(rootPrefix)) {
    throw new WorkspaceError("文件路径超出工作区。", 400);
  }

  return { rel, abs };
}

function sanitizePaths(input: unknown) {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const paths: string[] = [];

  for (const item of input) {
    if (typeof item !== "string") continue;
    const { rel } = safePath(item);
    if (seen.has(rel)) continue;
    seen.add(rel);
    paths.push(rel);
  }

  return paths;
}

function repoNameFromRemote(remote: string | null) {
  if (!remote) return path.basename(requireRoot());
  const cleaned = remote.replace(/\.git$/i, "");
  const match = cleaned.match(/github\.com[:/]([^/]+)\/([^/]+)$/i);
  if (match) return `${match[1]}/${match[2]}`;
  return cleaned.split(/[\\/]/).filter(Boolean).slice(-2).join("/");
}

function statusLetter(
  x: string,
  y: string,
): WorkspaceChangeStatus {
  if (x === "?" && y === "?") return "U";
  if (x === "U" || y === "U" || (x === "A" && y === "A")) return "C";
  if (x === "R" || y === "R") return "R";
  if (x === "A" || y === "A") return "A";
  if (x === "D" || y === "D") return "D";
  return "M";
}

function parseStatus(stdout: string) {
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  let branch = "main";
  let upstream: string | null = null;
  const files: WorkspaceChange[] = [];

  for (const line of lines) {
    if (line.startsWith("## ")) {
      const header = line.slice(3).trim();
      if (header.startsWith("No commits yet on ")) {
        branch = header.replace("No commits yet on ", "").trim();
      } else if (header.startsWith("HEAD (no branch)")) {
        branch = "HEAD";
      } else {
        const head = header.split(" [")[0] ?? "";
        const [name, tracking] = head.split("...");
        branch = (name ?? "main").trim();
        upstream = tracking?.trim() || null;
      }
      continue;
    }

    if (line.length < 4) continue;
    const x = line[0];
    const y = line[1];
    if (x === "!" || y === "!") continue;

    let rawPath = line.slice(3);
    if (rawPath.includes(" -> ")) {
      rawPath = rawPath.split(" -> ").pop() ?? rawPath;
    }

    const filePath = rawPath.trim();
    if (!filePath) continue;

    files.push({
      path: filePath,
      status: statusLetter(x, y),
      staged: x !== " " && x !== "?",
      working: x === "?" || (y !== " " && y !== "?"),
    });
  }

  return { branch, upstream, files };
}

async function getRemoteUrl() {
  const result = await runGit(["remote", "get-url", "origin"]);
  return result.ok ? result.stdout.trim() || null : null;
}

export async function getStatus(): Promise<WorkspaceStatus> {
  await requireRepo();

  const [statusResult, remote] = await Promise.all([
    runGit([
      "status",
      "--porcelain=v1",
      "--branch",
      "--untracked-files=all",
    ]),
    getRemoteUrl(),
  ]);

  if (!statusResult.ok) {
    throw new WorkspaceError(
      gitOutput(statusResult) || "读取 git 状态失败。",
      400,
    );
  }

  const parsed = parseStatus(statusResult.stdout);
  const counts = await runGit([
    "rev-list",
    "--left-right",
    "--count",
    "@{upstream}...HEAD",
  ]);
  let behind = 0;
  let ahead = 0;
  if (counts.ok) {
    const [left, right] = counts.stdout.trim().split(/\s+/).map(Number);
    behind = Number.isFinite(left) ? left : 0;
    ahead = Number.isFinite(right) ? right : 0;
  }

  return {
    root: requireRoot(),
    repoName: repoNameFromRemote(remote),
    branch: parsed.branch,
    upstream: parsed.upstream,
    ahead,
    behind,
    remote,
    files: parsed.files,
    clean: parsed.files.length === 0,
  };
}

export async function getTree(): Promise<{ files: WorkspaceTreeFile[] }> {
  await requireRepo();

  const result = await runGit(["ls-files", "-co", "--exclude-standard"]);
  if (!result.ok) {
    throw new WorkspaceError(gitOutput(result) || "读取文件列表失败。", 400);
  }

  const files: WorkspaceTreeFile[] = [];
  for (const filePath of result.stdout.split(/\r?\n/)) {
    if (!filePath || files.length >= MAX_TREE_FILES) continue;
    try {
      const { rel, abs } = safePath(filePath);
      const stat = await fs.stat(abs);
      if (!stat.isFile()) continue;
      files.push({ path: rel, size: stat.size });
    } catch {
      // Deleted, blocked, or vanished files are skipped.
    }
  }

  files.sort((a, b) => a.path.localeCompare(b.path));
  return { files };
}

export async function readFile(input: string): Promise<WorkspaceFile> {
  await requireRepo();
  const { rel, abs } = safePath(input);

  const stat = await fs.stat(abs).catch(() => null);
  if (!stat || !stat.isFile()) {
    throw new WorkspaceError("文件不存在。", 404);
  }
  if (stat.size > MAX_FILE_SIZE) {
    throw new WorkspaceError("文件超过 1 MB，暂不支持在线编辑。", 413);
  }

  const buffer = await fs.readFile(abs);
  const binary = isBinaryPath(rel) || buffer.includes(0);

  return {
    path: rel,
    size: stat.size,
    binary,
    content: binary ? "" : buffer.toString("utf8"),
  };
}

export async function writeFile(input: string, content: string) {
  await requireRepo();
  const { rel, abs } = safePath(input);
  const data = String(content ?? "");
  const size = Buffer.byteLength(data, "utf8");
  if (size > MAX_FILE_SIZE) {
    throw new WorkspaceError("文件超过 1 MB，暂不支持在线保存。", 413);
  }

  try {
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, data, "utf8");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "EISDIR") {
      throw new WorkspaceError("目标路径是目录，不能保存为文件。", 400);
    }
    throw new WorkspaceError("保存文件失败，请检查路径权限。", 500);
  }

  return { path: rel, size };
}

export async function deleteFile(input: string) {
  await requireRepo();
  const { rel, abs } = safePath(input);

  const stat = await fs.stat(abs).catch(() => null);
  if (!stat || !stat.isFile()) {
    throw new WorkspaceError("文件不存在。", 404);
  }

  await fs.unlink(abs);
  return { path: rel };
}

export async function stage(input: unknown, all = false) {
  await requireRepo();
  const paths = sanitizePaths(input);

  if (!all && paths.length === 0) {
    throw new WorkspaceError("请选择要暂存的文件。", 400);
  }

  const result = await runGit(
    all || paths.length === 0
      ? ["add", "-A"]
      : ["add", "-A", "--", ...paths],
  );
  if (!result.ok) {
    throw new WorkspaceError(gitOutput(result) || "暂存失败。", 400);
  }

  return { output: gitOutput(result) || "已暂存。", code: result.code };
}

export async function unstage(input: unknown, all = false) {
  await requireRepo();
  const paths = sanitizePaths(input);

  if (!all && paths.length === 0) {
    throw new WorkspaceError("请选择要取消暂存的文件。", 400);
  }

  const result = await runGit(
    all || paths.length === 0
      ? ["restore", "--staged", "."]
      : ["restore", "--staged", "--", ...paths],
  );
  if (!result.ok) {
    throw new WorkspaceError(gitOutput(result) || "取消暂存失败。", 400);
  }

  return { output: gitOutput(result) || "已取消暂存。", code: result.code };
}

export async function discard(input: unknown) {
  await requireRepo();
  const paths = sanitizePaths(input);
  if (paths.length === 0) {
    throw new WorkspaceError("请选择要放弃修改的文件。", 400);
  }

  const status = await getStatus();
  const selected = new Set(paths);
  const untracked: string[] = [];
  const added: string[] = [];
  const tracked: string[] = [];

  for (const file of status.files) {
    if (!selected.has(file.path)) continue;
    if (file.status === "U") untracked.push(file.path);
    else if (file.status === "A" && file.staged) added.push(file.path);
    else tracked.push(file.path);
  }

  if (tracked.length > 0) {
    const result = await runGit([
      "restore",
      "--worktree",
      "--",
      ...tracked,
    ]);
    if (!result.ok) {
      throw new WorkspaceError(gitOutput(result) || "放弃修改失败。", 400);
    }
  }

  if (added.length > 0) {
    await runGit(["restore", "--staged", "--", ...added]);
    for (const rel of added) {
      await fs.rm(safePath(rel).abs, { force: true });
    }
  }

  for (const rel of untracked) {
    await fs.rm(safePath(rel).abs, { force: true });
  }

  return { output: "已放弃未提交的修改。" };
}

async function ensureIdentity() {
  const name = await runGit(["config", "user.name"]);
  if (!name.ok || !name.stdout.trim()) {
    await runGit(["config", "user.name", "Git Quest"]);
  }
  const email = await runGit(["config", "user.email"]);
  if (!email.ok || !email.stdout.trim()) {
    await runGit(["config", "user.email", "git-quest@local"]);
  }
}

export async function commit(message: string) {
  await requireRepo();
  const text = String(message ?? "").trim();
  if (!text) throw new WorkspaceError("请填写提交信息。", 400);

  const staged = await runGit(["diff", "--cached", "--name-only"]);
  if (!staged.stdout.trim()) {
    throw new WorkspaceError(
      "暂存区为空。先暂存文件，或选择“全部暂存并提交”。",
      400,
    );
  }

  await ensureIdentity();
  const result = await runGit(["commit", "-m", text]);
  if (!result.ok) {
    throw new WorkspaceError(gitOutput(result) || "提交失败。", 400);
  }

  const sha = await runGit(["rev-parse", "--short", "HEAD"]);

  return {
    sha: sha.stdout.trim(),
    output: gitOutput(result),
  };
}

function authArgs(remote: string | null, token: string | null) {
  if (!token || !remote || !/^https?:\/\//i.test(remote)) return [];
  const basic = Buffer.from(`x-access-token:${token}`).toString("base64");
  return ["-c", `http.extraheader=AUTHORIZATION: basic ${basic}`];
}

function redact(text: string, token: string | null) {
  return token ? text.split(token).join("***") : text;
}

async function hasUpstream() {
  const result = await runGit([
    "rev-parse",
    "--abbrev-ref",
    "--symbolic-full-name",
    "@{u}",
  ]);
  return result.ok && Boolean(result.stdout.trim());
}

export async function push(token: string | null) {
  await requireRepo();
  const remote = await getRemoteUrl();
  if (!remote) {
    throw new WorkspaceError(
      "还没有关联远程仓库。先在终端运行 git remote add origin <url>。",
      400,
    );
  }

  const upstream = await hasUpstream();
  const args = [
    ...authArgs(remote, token),
    "push",
    ...(upstream ? [] : ["-u", "origin", "HEAD"]),
  ];
  const result = await runGit(args, { timeout: 120000 });
  const output = redact(gitOutput(result), token);

  if (!result.ok) {
    if (
      /could not read Username|Authentication failed|terminal prompts disabled/i.test(
        output,
      )
    ) {
      throw new WorkspaceError(
        "HTTPS 远程需要认证。先在右上角连接 GitHub Token，再推送。",
        401,
      );
    }
    if (/Permission denied \(publickey\)/i.test(output)) {
      throw new WorkspaceError(
        "SSH 密钥未配置。可改用 HTTPS 远程并连接 GitHub Token，或在本机配置 SSH key。",
        401,
      );
    }
    throw new WorkspaceError(output || "推送失败。", 400);
  }

  return { output: output || "推送完成。" };
}

export async function pull(token: string | null) {
  await requireRepo();
  const remote = await getRemoteUrl();
  const result = await runGit(
    [...authArgs(remote, token), "pull", "--ff-only"],
    { timeout: 120000 },
  );
  const output = redact(gitOutput(result), token);
  if (!result.ok) {
    throw new WorkspaceError(output || "拉取失败。", 400);
  }
  return { output: output || "已是最新。" };
}

export async function fetchRemote(token: string | null) {
  await requireRepo();
  const remote = await getRemoteUrl();
  const result = await runGit(
    [...authArgs(remote, token), "fetch", "--prune"],
    { timeout: 120000 },
  );
  const output = redact(gitOutput(result), token);
  if (!result.ok) {
    throw new WorkspaceError(output || "拉取远程信息失败。", 400);
  }
  return { output: output || "已获取远程更新。" };
}

export async function getLog(limit = 20) {
  await requireRepo();
  const count = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const result = await runGit([
    "log",
    "--oneline",
    "--decorate",
    "-n",
    String(count),
  ]);
  if (!result.ok) {
    if (/does not have any commits yet/i.test(result.stderr)) {
      return { output: "还没有提交记录。" };
    }
    throw new WorkspaceError(gitOutput(result) || "读取提交历史失败。", 400);
  }
  return { output: result.stdout.trim() || "还没有提交记录。" };
}

export async function getBranches() {
  await requireRepo();
  const [list, current] = await Promise.all([
    runGit([
      "branch",
      "--format=%(refname:short)",
      "--sort=-committerdate",
    ]),
    runGit(["rev-parse", "--abbrev-ref", "HEAD"]),
  ]);
  if (!list.ok) {
    throw new WorkspaceError(gitOutput(list) || "读取分支失败。", 400);
  }
  return {
    branches: list.stdout.split(/\r?\n/).filter(Boolean),
    current: current.ok ? current.stdout.trim() : "main",
  };
}

export async function checkout(branch: string) {
  await requireRepo();
  const name = String(branch ?? "").trim();
  if (!/^[A-Za-z0-9._/-]+$/.test(name) || name.startsWith("-")) {
    throw new WorkspaceError("分支名不合法。", 400);
  }
  const result = await runGit(["switch", name]);
  if (!result.ok) {
    throw new WorkspaceError(gitOutput(result) || "切换分支失败。", 400);
  }
  return { output: gitOutput(result) || `已切换到 ${name}。` };
}

export async function getRemoteInfo() {
  await requireRepo();
  const [remotes, remote] = await Promise.all([
    runGit(["remote", "-v"]),
    getRemoteUrl(),
  ]);
  return {
    remote,
    output: remotes.stdout.trim(),
  };
}

function validRemote(url: string) {
  if (/^https?:\/\//i.test(url)) {
    try {
      const parsed = new URL(url);
      return !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  }
  return /^git@[\w.-]+:[\w./-]+$/.test(url);
}

export async function setRemote(url: string) {
  await requireRepo();
  const remote = String(url ?? "").trim();
  if (!validRemote(remote)) {
    throw new WorkspaceError(
      "远程地址不合法。示例：https://github.com/KonaLau/git-ai.git 或 git@github.com:KonaLau/git-ai.git",
      400,
    );
  }

  const existing = await runGit(["remote", "get-url", "origin"]);
  const result = await runGit(
    existing.ok
      ? ["remote", "set-url", "origin", remote]
      : ["remote", "add", "origin", remote],
  );
  if (!result.ok) {
    throw new WorkspaceError(gitOutput(result) || "关联远程仓库失败。", 400);
  }

  return { output: `origin -> ${remote}` };
}

function tokenize(command: string) {
  const tokens: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;

  for (let index = 0; index < command.length; index += 1) {
    const char = command[index];
    if (quote) {
      if (char === quote) quote = null;
      else if (char === "\\" && quote === '"' && index + 1 < command.length) {
        index += 1;
        current += command[index];
      } else current += char;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (/\s/.test(char)) {
      if (current) {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += char;
  }

  if (quote) throw new WorkspaceError("命令里的引号没有闭合。", 400);
  if (current) tokens.push(current);
  return tokens;
}

const ALLOWED_SUBCOMMANDS = new Set([
  "status",
  "add",
  "commit",
  "push",
  "pull",
  "fetch",
  "log",
  "diff",
  "branch",
  "switch",
  "checkout",
  "restore",
  "reset",
  "remote",
  "stash",
  "show",
  "rev-parse",
  "config",
  "init",
  "clone",
  "tag",
  "reflog",
]);

const BLOCKED_ARGS = [
  "--upload-pack",
  "--receive-pack",
  "--exec",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--super-prefix",
  "--config-env",
];

function assertSafeGitTokens(tokens: string[]) {
  if (tokens[0] !== "git") {
    throw new WorkspaceError("终端只支持 git 命令，例如 git status。", 400);
  }

  const subcommand = tokens[1];
  if (subcommand === "--version") return;
  if (!subcommand || !ALLOWED_SUBCOMMANDS.has(subcommand)) {
    throw new WorkspaceError(
      `暂不支持 git ${subcommand ?? ""}。可用：status、add、commit、push、pull、log、diff、branch、switch、remote、restore、reset、stash 等。`,
      400,
    );
  }

  for (const token of tokens) {
    if (BLOCKED_ARGS.some((blocked) => token.startsWith(blocked))) {
      throw new WorkspaceError("该参数不允许在在线终端执行。", 400);
    }
    if (token === "-c" || token.startsWith("--config=")) {
      throw new WorkspaceError("不允许在终端覆盖 git 配置。", 400);
    }
  }
}

export async function runTerminalCommand(
  input: string,
  token: string | null,
): Promise<WorkspaceCommandResult> {
  const tokens = tokenize(String(input ?? "").trim());
  if (tokens.length === 0) {
    throw new WorkspaceError("请输入 git 命令。", 400);
  }
  assertSafeGitTokens(tokens);

  const subcommand = tokens[1];
  const rest = tokens.slice(2);

  if (subcommand === "--version") {
    const result = await runGit(["--version"]);
    return {
      output: gitOutput(result) || result.stdout.trim(),
      code: result.code,
      refresh: false,
    };
  }

  if (subcommand === "init") {
    const result = await initRepository();
    return { output: result.output, code: result.code, refresh: true };
  }

  await requireRepo();

  if (subcommand === "clone") {
    throw new WorkspaceError(
      "当前工作区已经是 Git 仓库。使用 git remote add origin <url> 或 git remote set-url origin <url> 关联远程仓库。",
      400,
    );
  }

  if (subcommand === "config") {
    const key = rest.find((token) => !token.startsWith("-"));
    const readOnly = rest.some(
      (token) => token === "--get" || token === "--list" || token === "-l",
    );
    if (key && !readOnly && !["user.name", "user.email"].includes(key)) {
      throw new WorkspaceError(
        "在线终端只允许修改 user.name / user.email，其他 git config 请在本机执行。",
        400,
      );
    }
  }

  if (subcommand === "remote" && (rest[0] === "add" || rest[0] === "set-url")) {
    const target = rest[1] === "origin" ? rest[2] : rest[1];
    if (!target) throw new WorkspaceError("请提供远程仓库地址。", 400);
    const result = await setRemote(target);
    return { output: result.output, code: 0, refresh: true };
  }

  if (subcommand === "commit") {
    await ensureIdentity();
    const result = await runGit(["commit", ...rest]);
    return {
      output: gitOutput(result) || "(无输出)",
      code: result.code,
      refresh: true,
    };
  }

  if (subcommand === "push") {
    try {
      const result = await push(token);
      return { output: result.output, code: 0, refresh: true };
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return { output: error.message, code: 1, refresh: true };
      }
      throw error;
    }
  }

  if (subcommand === "pull" || subcommand === "fetch") {
    try {
      const result =
        subcommand === "pull" ? await pull(token) : await fetchRemote(token);
      return { output: result.output, code: 0, refresh: true };
    } catch (error) {
      if (error instanceof WorkspaceError) {
        return { output: error.message, code: 1, refresh: true };
      }
      throw error;
    }
  }

  const result = await runGit([subcommand, ...rest]);
  return {
    output: gitOutput(result) || "(无输出)",
    code: result.code,
    refresh: true,
  };
}
