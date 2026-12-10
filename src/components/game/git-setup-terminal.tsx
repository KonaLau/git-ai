"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Loader2,
  Play,
  ScanLine,
  Terminal,
} from "lucide-react";
import type {
  GitCheck,
  SetupCommandResult,
} from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

type SetupLine = {
  id: number;
  command?: string;
  output: string;
  tone: "ok" | "error" | "system";
};

type SetupPhase = "check" | "install" | "ready";

export function GitSetupTerminal({
  onReady,
}: {
  onReady: (version: string) => void;
}) {
  const [lines, setLines] = useState<SetupLine[]>([]);
  const [check, setCheck] = useState<GitCheck | null>(null);
  const [phase, setPhase] = useState<SetupPhase>("check");
  const [busy, setBusy] = useState<"check" | "install" | null>(null);
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lineId = useRef(0);
  const readyRef = useRef(false);

  const localInstall = check
    ? (check.install.find((hint) =>
        isLocalPlatform(check.platform, hint.platform),
      ) ?? check.install[0])
    : null;
  const otherInstalls =
    check?.install.filter((hint) => hint !== localInstall) ?? [];
  const installedByGuide =
    phase === "ready" &&
    lines.some(
      (line) =>
        line.command !== undefined &&
        line.command !== "git --version" &&
        line.tone === "ok",
    );

  async function runStep(kind: "check" | "install") {
    if (busy) return;

    const command =
      kind === "check" ? "git --version" : localInstall?.command;
    if (!command) {
      setError("还没有拿到当前系统的安装命令，请先完成第 1 步检测。");
      return;
    }

    lineId.current += 1;
    const id = lineId.current;
    setLines((current) => [
      ...current,
      { id, command, output: "", tone: "system" },
    ]);
    setBusy(kind);
    setError(null);

    try {
      const response = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "setup-command",
          command,
        }),
      });
      const result = await readJson<SetupCommandResult>(response);
      const nextCheck: GitCheck = {
        installed: result.installed,
        version: result.version,
        platform: result.platform,
        install: result.install,
      };

      setCheck(nextCheck);
      setLines((current) =>
        current.map((line) =>
          line.id === id
            ? {
                ...line,
                output: result.output || "(无输出)",
                tone: result.code === 0 ? "ok" : "error",
              }
            : line,
        ),
      );

      if (result.installed) {
        setPhase("ready");
        if (!readyRef.current) {
          readyRef.current = true;
          onReady(result.version ?? "Git 已就绪");
        }
      } else {
        setPhase("install");
      }
    } catch (caught) {
      const message = toMessage(caught);
      setError(message);
      setLines((current) =>
        current.map((line) =>
          line.id === id
            ? { ...line, output: message, tone: "error" }
            : line,
        ),
      );
    } finally {
      setBusy(null);
    }
  }

  async function copyCommand(command: string) {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(command);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setError("复制失败，请手动选中命令复制。");
    }
  }

  const status =
    busy === "check"
      ? "检测中"
      : busy === "install"
        ? "安装中"
        : phase === "ready"
          ? "Git 已就绪"
          : phase === "install"
            ? "等待安装"
            : "等待检测";

  return (
    <section className="duo-card overflow-hidden">
      <div className="flex items-center gap-3 bg-gradient-to-r from-[#58cc02] to-[#46a302] px-4 py-3 text-white">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/18">
          <Terminal className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-bold">Git 环境向导</p>
          <p className="mt-0.5 truncate text-[10.5px] font-normal text-white/80">
            {phase === "ready" && check?.version
              ? check.version
              : "按步骤检测或安装 Git，终端只展示每一步的输出"}
          </p>
        </div>
        <span
          className={cn(
            "hidden items-center gap-1 rounded-full px-2 py-1 text-[9px] font-semibold sm:inline-flex",
            phase === "ready"
              ? "bg-white text-[#3f7d12]"
              : "bg-white/15 text-white",
          )}
        >
          {busy ? (
            <Loader2 className="size-2.5 animate-spin" />
          ) : phase === "ready" ? (
            <CheckCircle2 className="size-2.5" />
          ) : (
            <span className="size-1.5 rounded-full bg-white/80" />
          )}
          {status}
        </span>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "收起 Git 环境向导" : "展开 Git 环境向导"}
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
        >
          {open ? (
            <ChevronUp className="size-4" />
          ) : (
            <ChevronDown className="size-4" />
          )}
        </button>
      </div>

      {open && (
        <>
          <div className="space-y-2 border-b border-[#dfe6d7] bg-white px-3.5 py-3">
            <SetupStep
              number="01"
              title="检测 Git 版本"
              description="先运行检测命令，确认当前电脑是否已经能用 Git。"
              state={phase === "check" ? "active" : "done"}
              icon={<ScanLine className="size-3.5" />}
            >
              <CommandRow
                command="git --version"
                copied={copied === "git --version"}
                onCopy={() => void copyCommand("git --version")}
              />
              <StepAction
                onClick={() => void runStep("check")}
                disabled={busy !== null || phase !== "check"}
                busy={busy === "check"}
                label={
                  phase === "check"
                    ? "运行第 1 步检测"
                    : check?.version ?? "已完成检测"
                }
              />
            </SetupStep>

            <SetupStep
              number="02"
              title="安装 Git"
              description={
                check?.installed
                  ? installedByGuide
                    ? "Git 已经安装完成，可以进入下一步。"
                    : "当前电脑已经安装 Git，这一步可以跳过。"
                  : "第 1 步没检测到 Git 时，再执行当前系统的安装命令。"
              }
              state={
                check?.installed
                  ? installedByGuide
                    ? "done"
                    : "skipped"
                  : phase === "install"
                    ? "active"
                    : phase === "ready"
                      ? "done"
                      : "locked"
              }
              icon={<Download className="size-3.5" />}
            >
              {phase === "check" && !check && (
                <p className="rounded-lg bg-[#f7f9f2] px-2.5 py-2 text-[10.5px] font-medium text-[#7a8f6c]">
                  完成第 1 步后，这里会显示当前系统对应的安装命令。
                </p>
              )}

              {check?.installed && (
                <p className="rounded-lg border border-[#b8ef8f] bg-[#f4ffe9] px-2.5 py-2 text-[10.5px] font-semibold text-[#3f7d12]">
                  {check.version} · {installedByGuide ? "安装完成" : "无需安装"}
                </p>
              )}

              {phase === "install" && localInstall && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-ink-soft">
                      当前系统：{localInstall.platform}
                    </span>
                    <span className="rounded-full bg-[#fff8d9] px-2 py-0.5 text-[9px] font-semibold text-[#8a6d00]">
                      推荐
                    </span>
                  </div>
                  <CommandRow
                    command={localInstall.command}
                    copied={copied === localInstall.command}
                    onCopy={() => void copyCommand(localInstall.command)}
                  />
                  <StepAction
                    onClick={() => void runStep("install")}
                    disabled={busy !== null}
                    busy={busy === "install"}
                    label="运行第 2 步安装"
                  />
                  {otherInstalls.length > 0 && (
                    <details className="rounded-lg border border-[#e3e7de] bg-[#fbfcf8] px-2.5 py-2">
                      <summary className="cursor-pointer text-[10px] font-semibold text-ink-soft">
                        查看其他系统的安装命令
                      </summary>
                      <div className="mt-2 space-y-2">
                        {otherInstalls.map((hint) => (
                          <div key={hint.platform}>
                            <p className="mb-1 text-[9px] font-semibold text-[#7a8f6c]">
                              {hint.platform}
                            </p>
                            <CommandRow
                              command={hint.command}
                              copied={copied === hint.command}
                              onCopy={() => void copyCommand(hint.command)}
                            />
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </>
              )}
            </SetupStep>

            <SetupStep
              number="03"
              title="完成准备"
              description="检测到可用版本后，下一关会自动解锁。"
              state={phase === "ready" ? "done" : "locked"}
              icon={<CheckCircle2 className="size-3.5" />}
            >
              <p
                className={cn(
                  "rounded-lg px-2.5 py-2 text-[10.5px] font-semibold",
                  phase === "ready"
                    ? "border border-[#b8ef8f] bg-[#f4ffe9] text-[#3f7d12]"
                    : "bg-[#f7f9f2] text-[#7a8f6c]",
                )}
              >
                {phase === "ready"
                  ? `${check?.version ?? "Git"} · 环境准备完成`
                  : "完成前两步后，这里会显示最终状态。"}
              </p>
            </SetupStep>

            {error && (
              <p className="rounded-lg border border-[#ffd0ad] bg-[#fff1e7] px-2.5 py-2 text-[10px] font-semibold text-[#b45309]">
                {error}
              </p>
            )}
          </div>

          <div className="bg-[#f7fbf1]">
            <div className="flex items-center gap-1.5 border-b border-[#dfe6d7] px-3.5 py-2 text-[9.5px] font-bold tracking-[0.06em] text-[#5f7253] uppercase">
              <Terminal className="size-3" />
              命令输出
            </div>
            <div
              role="log"
              aria-live="polite"
              className="max-h-[180px] min-h-[104px] overflow-y-auto px-3.5 py-3 font-mono text-[11px] leading-[1.75]"
            >
              {lines.length === 0 && (
                <p className="text-[#7a8f6c]">
                  点击上方第 1 步后，命令和输出会显示在这里。
                </p>
              )}
              {lines.map((line) => (
                <div key={line.id} className="mb-2 last:mb-0">
                  {line.command && (
                    <p>
                      <span className="mr-1.5 font-bold text-[#3f7d12]">
                        $
                      </span>
                      <span className="text-[#29451b]">{line.command}</span>
                    </p>
                  )}
                  {line.output ? (
                    <pre
                      className={cn(
                        "whitespace-pre-wrap font-mono",
                        line.command && "pl-3.5",
                        line.tone === "error"
                          ? "text-[#b91c1c]"
                          : "text-[#4b4b4b]",
                      )}
                    >
                      {line.output}
                    </pre>
                  ) : (
                    <p className="flex items-center gap-1.5 pl-3.5 text-[#7a8f6c]">
                      <Loader2 className="size-3 animate-spin" />
                      执行中…
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function SetupStep({
  number,
  title,
  description,
  state,
  icon,
  children,
}: {
  number: string;
  title: string;
  description: string;
  state: "active" | "done" | "skipped" | "locked";
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border px-3 py-2.5",
        state === "active"
          ? "border-[#b8ef8f] bg-[#fbfff7]"
          : state === "done" || state === "skipped"
            ? "border-[#dcebd1] bg-white"
            : "border-[#e7eae3] bg-[#fbfcf8] opacity-80",
      )}
    >
      <div className="flex items-start gap-2">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
            state === "active"
              ? "bg-duo-green text-white"
              : state === "done" || state === "skipped"
                ? "bg-duo-green-soft text-duo-green-dark"
                : "bg-[#eef1ea] text-[#87917f]",
          )}
        >
          {state === "done" || state === "skipped" ? (
            <CheckCircle2 className="size-3.5" />
          ) : (
            number
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[12px] font-bold text-ink">
            {icon}
            {title}
            {state === "skipped" && (
              <span className="rounded-full bg-[#f1f3ee] px-1.5 py-0.5 text-[8px] font-semibold text-[#87917f]">
                已跳过
              </span>
            )}
          </p>
          <p className="mt-0.5 text-[10.5px] leading-4 font-normal text-ink-soft">
            {description}
          </p>
          <div className="mt-2 space-y-2">{children}</div>
        </div>
      </div>
    </div>
  );
}

function CommandRow({
  command,
  copied,
  onCopy,
}: {
  command: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-[#dfe6d7] bg-[#f7faf3] px-2.5 py-2">
      <code className="min-w-0 flex-1 font-mono text-[10.5px] leading-4 break-all text-[#3f4b35]">
        {command}
      </code>
      <button
        type="button"
        onClick={onCopy}
        aria-label="复制命令"
        title={copied ? "已复制" : "复制命令"}
        className="flex size-6 shrink-0 items-center justify-center rounded-md text-[#7a8f6c] hover:bg-[#e8eee1] hover:text-[#3f7d12]"
      >
        {copied ? (
          <CheckCircle2 className="size-3" />
        ) : (
          <Copy className="size-3" />
        )}
      </button>
    </div>
  );
}

function StepAction({
  onClick,
  disabled,
  busy,
  label,
}: {
  onClick: () => void;
  disabled: boolean;
  busy: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg border-b-2 border-duo-green-dark bg-duo-green px-3 text-[10px] font-bold text-white transition-colors hover:bg-[#61dd0a] disabled:cursor-not-allowed disabled:opacity-45"
    >
      {busy ? (
        <Loader2 className="size-3 animate-spin" />
      ) : (
        <Play className="size-2.5" fill="currentColor" />
      )}
      {label}
    </button>
  );
}

function isLocalPlatform(current: string, label: string) {
  if (current === "win32") return label === "Windows";
  if (current === "darwin") return label === "macOS";
  return label === "Ubuntu / Debian";
}

async function readJson<T>(response: Response): Promise<T> {
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : `请求失败（${response.status}）`;
    throw new Error(message);
  }
  return data as T;
}

function toMessage(error: unknown) {
  return error instanceof Error ? error.message : "终端操作失败，请稍后重试。";
}
