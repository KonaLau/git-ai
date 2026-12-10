export type TerminalTone = "ok" | "hint" | "system";

export type TerminalLine = {
  id: number;
  command?: string;
  output: string;
  tone: TerminalTone;
};

export type LevelResult = {
  stars: number;
};

export type WorkspaceView = "explorer" | "scm" | "quest";
