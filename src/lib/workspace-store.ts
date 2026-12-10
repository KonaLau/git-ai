import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { WorkspaceError } from "@/lib/workspace-errors";
import type {
  GitCheck,
  GitInstallHint,
  SetupCommandResult,
  WorkspaceDirectoryEntry,
  WorkspaceDirectoryListing,
  WorkspaceDirectoryRoot,
} from "@/lib/workspace-types";

const STORE_DIR = path.join(os.homedir(), ".git-quest");
const STORE_FILE = path.join(STORE_DIR, "workspace.json");
const PROJECTS_DIR = path.join(os.homedir(), "GitQuest");

type WorkspaceStore = {
  root: string;
};

type InstallCommand = GitInstallHint & {
  bin: string;
  args: string[];
};

const INSTALL_COMMANDS: InstallCommand[] = [
  {
    platform: "Windows",
    command:
      "winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements",
    bin: "winget",
    args: [
      "install",
      "--id",
      "Git.Git",
      "-e",
      "--source",
      "winget",
      "--accept-package-agreements",
      "--accept-source-agreements",
    ],
  },
  {
    platform: "macOS",
    command: "brew install git",
    bin: "brew",
    args: ["install", "git"],
  },
  {
    platform: "Ubuntu / Debian",
    command: "sudo apt install git",
    bin: "sudo",
    args: ["apt", "install", "git"],
  },
];

let cachedGitExecutable: { bin: string; version: string } | null = null;

export type WorkspaceSession = {
  root: string | null;
  isRepo: boolean;
  defaultProjectPath: string;
};

export function configuredWorkspaceRoot() {
  return process.env.GIT_WORKSPACE_ROOT?.trim() || null;
}

async function readStore(): Promise<WorkspaceStore | null> {
  try {
    const raw = await fs.readFile(STORE_FILE, "utf8");
    const data = JSON.parse(raw) as Partial<WorkspaceStore>;
    if (typeof data.root !== "string" || !path.isAbsolute(data.root)) {
      return null;
    }
    return { root: path.normalize(data.root) };
  } catch {
    return null;
  }
}

export async function resolveWorkspaceRoot() {
  const stored = await readStore();
  return stored?.root ?? configuredWorkspaceRoot();
}

export async function saveWorkspaceRoot(root: string) {
  const normalized = path.normalize(root);
  await fs.mkdir(STORE_DIR, { recursive: true });
  await fs.writeFile(
    STORE_FILE,
    JSON.stringify({ root: normalized }, null, 2),
    "utf8",
  );
  return normalized;
}

export async function clearWorkspaceRoot() {
  await fs.rm(STORE_FILE, { force: true });
}

export async function suggestProjectPath() {
  for (let index = 1; index < 100; index += 1) {
    const name = index === 1 ? "my-git-project" : `my-git-project-${index}`;
    const candidate = path.join(PROJECTS_DIR, name);
    if (!(await pathExists(candidate))) return candidate;
  }
  return path.join(PROJECTS_DIR, `my-git-project-${Date.now()}`);
}

export async function openWorkspaceDirectory(input: string) {
  const root = validateAbsolutePath(input);
  const stat = await fs.stat(root).catch(() => null);
  if (!stat || !stat.isDirectory()) {
    throw new WorkspaceError("目录不存在，请先创建它。", 404);
  }

  await saveWorkspaceRoot(root);
  return root;
}

export async function listWorkspaceDirectories(
  input?: string,
): Promise<WorkspaceDirectoryListing> {
  const requested = String(input ?? "").trim();
  let target = PROJECTS_DIR;

  if (requested) {
    target = validateAbsolutePath(requested);
  } else {
    await fs.mkdir(target, { recursive: true });
  }

  const stat = await fs.stat(/*turbopackIgnore: true*/ target).catch(() => null);
  if (!stat?.isDirectory()) {
    throw new WorkspaceError("目录不存在，请返回上一级重新选择。", 404);
  }

  const rawEntries = await fs
    .readdir(/*turbopackIgnore: true*/ target, { withFileTypes: true })
    .catch((error: NodeJS.ErrnoException) => {
      const code = error.code;
      if (code === "EACCES" || code === "EPERM") {
        throw new WorkspaceError("没有权限读取这个位置，请换一个目录。", 403);
      }
      throw error;
    });

  const entries = rawEntries
    .filter((entry) => entry.isDirectory() || entry.isFile())
    .map((entry): WorkspaceDirectoryEntry => ({
      name: entry.name,
      path: path.join(target, entry.name),
      kind: entry.isDirectory() ? "directory" : "file",
    }))
    .sort((left, right) => {
      if (left.kind !== right.kind) return left.kind === "directory" ? -1 : 1;
      return left.name.localeCompare(right.name, "zh-CN", {
        numeric: true,
        sensitivity: "base",
      });
    });
  const parent = path.dirname(target);

  return {
    path: target,
    parent: samePath(parent, target) ? null : parent,
    roots: await listDirectoryRoots(),
    entries,
  };
}

async function listDirectoryRoots(): Promise<WorkspaceDirectoryRoot[]> {
  if (process.platform !== "win32") {
    return [{ label: "/", path: "/" }];
  }

  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const roots = await Promise.all(
    letters.map(async (letter) => {
      const root = `${letter}:\\`;
      const stat = await fs
        .stat(/*turbopackIgnore: true*/ root)
        .catch(() => null);
      return stat?.isDirectory() ? { label: `${letter}:`, path: root } : null;
    }),
  );

  return roots.filter((root): root is WorkspaceDirectoryRoot => Boolean(root));
}

export async function createWorkspaceEntry(
  parentInput: string,
  nameInput: string,
  kind: "directory" | "file",
): Promise<WorkspaceDirectoryEntry> {
  const parent = validateAbsolutePath(parentInput);
  const name = validateEntryName(nameInput);
  const parentStat = await fs.stat(parent).catch(() => null);
  if (!parentStat?.isDirectory()) {
    throw new WorkspaceError("上级目录不存在，请刷新后再试。", 404);
  }

  const target = path.resolve(parent, name);
  const relative = path.relative(parent, target);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new WorkspaceError("名称不合法。", 400);
  }

  const existing = await fs.stat(target).catch(() => null);
  if (existing) {
    throw new WorkspaceError(
      existing.isDirectory()
        ? "这个文件夹已经存在，请换个名字。"
        : "这个文件已经存在，请换个名字。",
      409,
    );
  }

  try {
    if (kind === "directory") {
      await fs.mkdir(/*turbopackIgnore: true*/ target);
    } else {
      await fs.writeFile(/*turbopackIgnore: true*/ target, "", {
        flag: "wx",
      });
    }
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "EEXIST") {
      throw new WorkspaceError("同名文件或文件夹刚刚被创建了，请刷新后再试。", 409);
    }
    throw error;
  }

  return { name, path: target, kind };
}

export async function createWorkspaceDirectory(
  parentInput: string,
  nameInput: string,
) {
  const entry = await createWorkspaceEntry(parentInput, nameInput, "directory");
  await saveWorkspaceRoot(entry.path);
  return entry.path;
}

export async function getWorkspaceSession(): Promise<WorkspaceSession> {
  const root = await resolveWorkspaceRoot();
  return {
    root,
    isRepo: root ? await isGitRepository(root) : false,
    defaultProjectPath: await suggestProjectPath(),
  };
}

function validateAbsolutePath(input: string) {
  const value = String(input ?? "").trim();
  if (!value) throw new WorkspaceError("请填写项目目录。", 400);
  if (!path.isAbsolute(value)) {
    throw new WorkspaceError("请填写绝对路径，例如 C:\\Users\\你\\GitQuest\\my-blog。", 400);
  }
  return path.normalize(value);
}

function validateEntryName(input: string) {
  const value = String(input ?? "").trim();
  if (!value) throw new WorkspaceError("请填写名称。", 400);
  if (
    value === "." ||
    value === ".." ||
    /[\\/]/.test(value) ||
    /[\0<>:"|?*]/.test(value)
  ) {
    throw new WorkspaceError("名称不能包含路径分隔符或特殊字符。", 400);
  }
  if (process.platform === "win32") {
    if (/[. ]$/.test(value)) {
      throw new WorkspaceError("Windows 名称不能以空格或句点结尾。", 400);
    }
    if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(value)) {
      throw new WorkspaceError("这个名称被 Windows 系统保留，请换一个。", 400);
    }
  }
  return value;
}

function samePath(left: string, right: string) {
  const a = path.resolve(left);
  const b = path.resolve(right);
  return process.platform === "win32"
    ? a.toLowerCase() === b.toLowerCase()
    : a === b;
}

async function pathExists(target: string) {
  return Boolean(await fs.stat(target).catch(() => null));
}

function probeGit(bin: string) {
  return new Promise<string | null>((resolve) => {
    execFile(
      bin,
      ["--version"],
      {
        windowsHide: true,
        timeout: 10000,
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_PAGER: "cat" },
      },
      (error, stdout) => {
        const version = String(stdout ?? "").trim();
        resolve(!error && version ? version : null);
      },
    );
  });
}

function gitCandidates() {
  if (process.platform === "win32") {
    return [
      process.env.ProgramFiles &&
        path.join(process.env.ProgramFiles, "Git", "cmd", "git.exe"),
      process.env["ProgramFiles(x86)"] &&
        path.join(process.env["ProgramFiles(x86)"], "Git", "cmd", "git.exe"),
      process.env.LOCALAPPDATA &&
        path.join(
          process.env.LOCALAPPDATA,
          "Programs",
          "Git",
          "cmd",
          "git.exe",
        ),
      path.join(
        os.homedir(),
        "AppData",
        "Local",
        "Programs",
        "Git",
        "cmd",
        "git.exe",
      ),
    ].filter((item): item is string => Boolean(item));
  }

  if (process.platform === "darwin") {
    return [
      "/opt/homebrew/bin/git",
      "/usr/local/bin/git",
      "/usr/bin/git",
    ];
  }

  return ["/usr/bin/git", "/usr/local/bin/git", "/snap/bin/git"];
}

async function resolveGit() {
  if (cachedGitExecutable) return cachedGitExecutable;

  const configured = process.env.GIT_BIN?.trim();
  if (configured) {
    const version = await probeGit(configured);
    if (version) {
      cachedGitExecutable = { bin: configured, version };
      return cachedGitExecutable;
    }
  }

  const onPath = await probeGit("git");
  if (onPath) {
    cachedGitExecutable = { bin: "git", version: onPath };
    return cachedGitExecutable;
  }

  for (const candidate of gitCandidates()) {
    if (!(await pathExists(candidate))) continue;
    const version = await probeGit(candidate);
    if (version) {
      cachedGitExecutable = { bin: candidate, version };
      return cachedGitExecutable;
    }
  }

  return { bin: "git", version: null };
}

export async function resolveGitExecutable() {
  return (await resolveGit()).bin;
}

export async function checkGitAvailability(): Promise<GitCheck> {
  const { version } = await resolveGit();
  return {
    installed: Boolean(version),
    version,
    platform: process.platform,
    install: INSTALL_COMMANDS.map(({ platform, command }) => ({
      platform,
      command,
    })),
  };
}

function executeSetupCommand(bin: string, args: string[]) {
  return new Promise<{ code: number; output: string }>((resolve) => {
    execFile(
      bin,
      args,
      {
        windowsHide: true,
        timeout: 15 * 60 * 1000,
        maxBuffer: 4 * 1024 * 1024,
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_PAGER: "cat" },
      },
      (error, stdout, stderr) => {
        const code =
          typeof error?.code === "number" ? error.code : error ? 1 : 0;
        const output = [
          String(stdout ?? ""),
          String(stderr ?? ""),
          String(error?.message ?? ""),
        ]
          .filter(Boolean)
          .join("\n")
          .trim();
        resolve({ code, output });
      },
    );
  });
}

export async function runSetupCommand(input: string): Promise<SetupCommandResult> {
  const command = String(input ?? "").trim().replace(/\s+/g, " ");
  if (!command) throw new WorkspaceError("请输入命令。", 400);

  if (command === "git --version") {
    const check = await checkGitAvailability();
    return {
      output:
        check.version ??
        [
          "未找到 git 命令。",
          "请在下方选择对应系统的安装命令，安装完成后再运行 git --version。",
        ].join("\n"),
      code: check.installed ? 0 : 1,
      refresh: false,
      installed: check.installed,
      version: check.version,
      platform: check.platform,
      install: check.install,
    };
  }

  const install = INSTALL_COMMANDS.find(
    (item) => item.command === command,
  );
  if (!install) {
    throw new WorkspaceError(
      "安装终端只支持 git --version 和页面提供的 Git 安装命令。",
      400,
    );
  }

  const result = await executeSetupCommand(install.bin, install.args);
  const check = await checkGitAvailability();
  const footer = check.installed
    ? `Git 已就绪：${check.version}`
    : "安装命令已结束，但还没有检测到 Git。可能需要重启应用刷新 PATH，或检查安装是否被系统取消。";

  return {
    output: [result.output, footer].filter(Boolean).join("\n\n"),
    code: check.installed ? 0 : result.code,
    refresh: false,
    installed: check.installed,
    version: check.version,
    platform: check.platform,
    install: check.install,
  };
}

async function isGitRepository(root: string) {
  const bin = await resolveGitExecutable();
  return new Promise<boolean>((resolve) => {
    execFile(
      bin,
      ["rev-parse", "--is-inside-work-tree"],
      {
        cwd: root,
        windowsHide: true,
        timeout: 10000,
        env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_PAGER: "cat" },
      },
      (error, stdout) => resolve(!error && String(stdout).trim() === "true"),
    );
  });
}
