"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { CurrentStepCard } from "@/components/game/current-step-card";
import { GameHeader } from "@/components/game/game-header";
import { GitAssistant } from "@/components/game/git-assistant";
import { GitSetupTerminal } from "@/components/game/git-setup-terminal";
import { LevelIntro } from "@/components/game/level-intro";
import { LevelSidebar } from "@/components/game/level-sidebar";
import { ResultBanner } from "@/components/game/result-banner";
import { StepProgress } from "@/components/game/step-progress";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { LevelResult } from "@/components/game/types";
import {
  levels,
  type GameCommand,
} from "@/lib/git-game";
import type {
  WorkspaceCommandResult,
  WorkspaceSession,
  WorkspaceStatus,
} from "@/lib/workspace-types";

export function GitGame() {
  const [levelIndex, setLevelIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [unlocked, setUnlocked] = useState(1);
  const [results, setResults] = useState<Record<string, LevelResult>>({});
  const [done, setDone] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [workspaceStatus, setWorkspaceStatus] =
    useState<WorkspaceStatus | null>(null);
  const [workspaceSession, setWorkspaceSession] =
    useState<WorkspaceSession | null>(null);
  const [externalCommand, setExternalCommand] = useState<{
    id: number;
    command: string;
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showBackTop, setShowBackTop] = useState(false);
  const [progressCondensed, setProgressCondensed] = useState(false);
  const externalId = useRef(1);
  const contentScrollRef = useRef<HTMLElement>(null);
  const advanceStepRef = useRef<(command: GameCommand, output: string) => void>(
    () => undefined,
  );

  const level = levels[levelIndex];
  const currentStep = level.steps[step];
  const result = done ? results[level.id] : undefined;
  const nextLevel = levels[levelIndex + 1];

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const content = contentScrollRef.current;

    function onScroll() {
      const offset = Math.max(window.scrollY, content?.scrollTop ?? 0);
      setShowBackTop(offset > 420);
      setProgressCondensed(offset > 16);
    }

    onScroll();
    content?.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      content?.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  function startLevel(index: number) {
    const next = levels[index];
    setLevelIndex(index);
    setStep(0);
    setDone(false);
    setMistakes(0);
    setNotice(`// ${next.chapter} · ${next.title}。准备好了就选一张命令卡。`);
    contentScrollRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }

  function selectLevel(index: number) {
    if (index >= unlocked || index === levelIndex) return;
    startLevel(index);
  }

  function advanceStep(command: GameCommand, output: string) {
    setNotice(output || "命令执行成功。");

    const nextStep = step + 1;
    setStep(nextStep);

    if (nextStep === level.steps.length) {
      const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
      setResults((current) => ({
        ...current,
        [level.id]: {
          stars: Math.max(stars, current[level.id]?.stars ?? 0),
        },
      }));
      setUnlocked((value) => Math.max(value, levelIndex + 2));
      setDone(true);
    }
  }

  useEffect(() => {
    advanceStepRef.current = advanceStep;
  });

  useEffect(() => {
    if (done) return;

    if (level.id !== "install-git") return;

    const folder = level.commands.find((item) => item.kind === "folder");
    const init = level.commands.find((item) => item.command === "git init");
    const remote = level.commands.find((item) => item.kind === "remote");

    if (step === 1 && workspaceSession?.root && folder) {
      advanceStepRef.current(folder, "项目目录已打开。");
    } else if (step === 2 && workspaceSession?.isRepo && init) {
      advanceStepRef.current(init, "真实 Git 仓库已初始化。");
    } else if (step === 3 && workspaceStatus?.remote && remote) {
      advanceStepRef.current(remote, workspaceStatus.remote);
    }
  }, [done, level, step, workspaceSession, workspaceStatus]);

  useEffect(() => {
    contentScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [levelIndex, step]);

  function runCommand(command: GameCommand) {
    if (done || !currentStep) return;

    const isCurrent = command.command === currentStep.command;
    const used = level.steps
      .slice(0, step)
      .some((item) => item.command === command.command);

    if (!isCurrent) {
      const hint = used
        ? "这一步已经做过了。看看任务清单里的下一件事。"
        : command.hint;
      setNotice(`${hint} 当前任务：${currentStep.label}。`);
      setMistakes((value) => value + 1);
      return;
    }

    if (command.kind === "git-check") {
      setNotice(
        "Git 环境终端会自动执行 git --version；如果没有安装，直接在终端里运行对应的安装命令。",
      );
      return;
    }

    if (command.kind === "folder") {
      setNotice(
        "先在文件管理器或终端自己创建项目目录（例如 mkdir），再在下方工作区填入绝对路径并点“打开这个目录”。打开后会自动过关。",
      );
      return;
    }

    if (command.kind === "remote") {
      setNotice(
        "点击工作区上方的“关联远程”，弹窗里有 SSH 和 HTTPS 示例。填好后会自动过关。",
      );
      return;
    }

    if (level.real && !workspaceStatus && !workspaceSession?.isRepo) {
      setNotice("先自己创建目录并在下方工作区打开，再执行 git init。");
      return;
    }

    if (
      level.real &&
      workspaceStatus &&
      command.command.trim().startsWith("git ")
    ) {
      setNotice(`正在真实工作区执行：${command.command}`);
      externalId.current += 1;
      setExternalCommand({
        id: externalId.current,
        command: command.command,
      });
      return;
    }

    advanceStep(
      command,
      currentStep.output || "（命令执行成功，没有输出）",
    );
  }

  function handleGitReady(version: string) {
    if (done || step !== 0) return;
    const detected = level.commands.find(
      (command) => command.kind === "git-check",
    );
    if (detected) {
      advanceStep(detected, version);
    }
  }

  function handleCommandExecuted(
    command: string,
    result: WorkspaceCommandResult,
  ) {
    if (!level.real) return;

    if (done || !currentStep || result.code !== 0) {
      if (result.code !== 0) {
        setMistakes((value) => value + 1);
        setNotice("真实 Git 命令执行失败，请查看工作区终端里的错误信息。");
      }
      return;
    }

    const normalized = command.trim().replace(/\s+/g, " ");
    const expected = currentStep.command.trim().replace(/\s+/g, " ");
    if (normalized !== expected) return;

    const matched = level.commands.find(
      (item) =>
        item.command.trim().replace(/\s+/g, " ") === normalized,
    );
    if (matched) advanceStep(matched, result.output);
  }

  function resetGame() {
    setUnlocked(1);
    setResults({});
    startLevel(0);
  }

  function backToTop() {
    contentScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const currentCommand = currentStep
    ? level.commands.find((command) => command.command === currentStep.command)
    : undefined;
  const currentAction =
    currentStep &&
    currentCommand &&
    (level.id !== "install-git" || step === 4)
      ? {
          label:
            level.id === "install-git"
              ? "运行 git remote -v"
              : "执行这一步",
          onClick: () => runCommand(currentCommand),
        }
      : undefined;
  const waitingLabel =
    step === 0
      ? "在下方终端完成第 1 步"
      : step === 1
        ? "用下方文件管理器打开目录"
        : step === 2
          ? "在下方点击 git init"
          : step === 3
            ? "在下方工作区关联远程"
            : "等待操作自动完成";

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip lg:h-dvh lg:min-h-0 lg:overflow-hidden">
      <div
        aria-hidden
        className="game-float pointer-events-none absolute -top-28 right-[-7rem] size-[26rem] rounded-full bg-duo-green/10 blur-[100px]"
      />
      <div
        aria-hidden
        className="game-float pointer-events-none absolute top-[42rem] left-[-10rem] size-[24rem] rounded-full bg-duo-yellow/10 blur-[100px]"
        style={{ animationDelay: "-4s" }}
      />

      <GameHeader onReset={resetGame} />

      <main className="relative z-10 mx-auto grid w-full min-h-0 max-w-[90rem] flex-1 gap-5 px-4 py-5 md:px-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-6 lg:overflow-hidden lg:py-7">
        <LevelSidebar
          levelIndex={levelIndex}
          unlocked={unlocked}
          results={results}
          onSelect={selectLevel}
        />

        <section
          ref={contentScrollRef}
          className="min-w-0 space-y-4 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pr-2"
        >
          <StepProgress
            steps={level.steps}
            current={step}
            done={done}
            condensed={progressCondensed}
          />

          <LevelIntro level={level} stage={levelIndex + 1} done={done} />

          {done && result && (
            <ResultBanner
              level={level}
              result={result}
              nextLevel={nextLevel}
              onNext={() => startLevel(levelIndex + 1)}
            />
          )}

          {!done && currentStep && (
            <CurrentStepCard
              step={currentStep}
              index={step}
              total={level.steps.length}
              action={currentAction}
              waitingLabel={waitingLabel}
            />
          )}

          {level.id === "install-git" && !done && step === 0 && (
            <GitSetupTerminal onReady={handleGitReady} />
          )}

          {(level.id !== "install-git" || done || step >= 1) && (
            <WorkspaceShell
              embedded
              onSessionChange={setWorkspaceSession}
              onStatusChange={setWorkspaceStatus}
              externalCommand={externalCommand}
              onCommandExecuted={handleCommandExecuted}
            />
          )}

          {notice && (
            <div className="flex items-start gap-2 rounded-xl border-2 border-[#dfe6d7] bg-[#fbfcf8] px-3 py-2 text-[10px] leading-4 font-semibold text-[#4b4b4b]">
              <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-duo-green" />
              <p className="whitespace-pre-wrap">{notice}</p>
            </div>
          )}

          <p className="text-center text-[9px] font-bold tracking-[0.1em] text-ink-soft uppercase">
            走错也会给提示 · Git 命令会在你的真实工作区执行
          </p>
        </section>
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[90rem] shrink-0 flex-col justify-between gap-2 px-4 pt-2 pb-4 text-[9px] font-bold tracking-[0.1em] text-ink-soft uppercase md:flex-row md:px-6 lg:pb-3">
        <span>Git Quest · 从安装到推送</span>
        <span>{levels.length} 关主线 · rebase / cherry-pick / tag 在路上</span>
      </footer>

      <GitAssistant open={assistantOpen} onOpenChange={setAssistantOpen} />

      {showBackTop && (
        <button
          type="button"
          onClick={backToTop}
          aria-label="回到顶部"
          title="回到顶部"
          className="fixed right-5 bottom-24 z-40 flex size-11 items-center justify-center rounded-2xl border-b-4 border-duo-green-dark bg-duo-green text-white shadow-[0_10px_24px_-10px_rgba(70,163,2,0.65)] transition-all hover:-translate-y-0.5 hover:bg-[#61dd0a] active:translate-y-0.5 active:border-b-2"
        >
          <ArrowUp className="size-5" strokeWidth={3} />
        </button>
      )}
    </div>
  );
}
