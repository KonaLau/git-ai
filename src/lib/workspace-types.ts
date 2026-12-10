export type WorkspaceChangeStatus = "M" | "A" | "D" | "U" | "R" | "C";

export type WorkspaceChange = {
  path: string;
  status: WorkspaceChangeStatus;
  staged: boolean;
  working: boolean;
};

export type WorkspaceStatus = {
  root: string;
  repoName: string;
  branch: string;
  upstream: string | null;
  ahead: number;
  behind: number;
  remote: string | null;
  files: WorkspaceChange[];
  clean: boolean;
};

export type WorkspaceSession = {
  root: string | null;
  isRepo: boolean;
  defaultProjectPath: string;
  status?: WorkspaceStatus;
};

export type GitInstallHint = {
  platform: string;
  command: string;
};

export type GitCheck = {
  installed: boolean;
  version: string | null;
  platform: string;
  install: GitInstallHint[];
};

export type WorkspaceDirectoryEntry = {
  name: string;
  path: string;
  kind: "directory" | "file";
};

export type WorkspaceDirectoryRoot = {
  label: string;
  path: string;
};

export type WorkspaceDirectoryListing = {
  path: string;
  parent: string | null;
  roots: WorkspaceDirectoryRoot[];
  entries: WorkspaceDirectoryEntry[];
};

export type WorkspaceTreeFile = {
  path: string;
  size: number;
};

export type WorkspaceFile = {
  path: string;
  size: number;
  binary: boolean;
  content: string;
};

export type WorkspaceCommandResult = {
  output: string;
  code: number;
  refresh: boolean;
};

export type SetupCommandResult = WorkspaceCommandResult & {
  installed: boolean;
  version: string | null;
  platform: string;
  install: GitInstallHint[];
};

export type WorkspaceTerminalTone = "ok" | "hint" | "system" | "error";

export type WorkspaceTerminalLine = {
  id: string;
  command?: string;
  output: string;
  tone?: WorkspaceTerminalTone;
};

export type GitFlowTone = "start" | "cmd" | "box" | "end" | "warn";

export type GitFlowStep = {
  label: string;
  detail: string;
  command: string | null;
  tone: GitFlowTone;
};

export type GitFlow = {
  title: string;
  summary: string;
  steps: GitFlowStep[];
};
