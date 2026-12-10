"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
import type {
  FormEvent,
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import {
  Bot,
  Check,
  Copy,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Loader } from "@/components/ai-elements/loader";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  Suggestion,
  Suggestions,
} from "@/components/ai-elements/suggestion";
import { Textarea } from "@/components/ui/textarea";
import { GameButton } from "@/components/game/game-button";
import {
  SUGGESTED_QUESTIONS,
  type GitAssistantSource,
  type GitAssistantUIMessage,
} from "@/lib/git-assistant";
import { GitFlowDiagram } from "@/components/game/git-flow-diagram";
import { cn } from "@/lib/utils";

const greeting: GitAssistantUIMessage = {
  id: "git-assistant-greeting",
  role: "assistant",
  parts: [
    {
      type: "text",
      text: "嗨，我是 Git 助教。安装、提交、回退、分支、合并、stash 都可以问我；非 Git 话题会被我礼貌拒绝。",
    },
  ],
};

const assistantTransport = new DefaultChatTransport<GitAssistantUIMessage>({
  api: "/api/assistant",
});

type PanelRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type ResizeDirection = "n" | "e" | "s" | "w" | "nw" | "ne" | "sw" | "se";

const PANEL_MARGIN = 16;
const MIN_PANEL_WIDTH = 320;
const MIN_PANEL_HEIGHT = 380;
const RESIZE_HANDLES: Array<{
  direction: ResizeDirection;
  position: string;
  cursor: string;
}> = [
  {
    direction: "n",
    position: "top-0 right-4 left-4 h-1.5",
    cursor: "cursor-ns-resize",
  },
  {
    direction: "e",
    position: "top-4 right-0 bottom-4 w-1.5",
    cursor: "cursor-ew-resize",
  },
  {
    direction: "s",
    position: "right-4 bottom-0 left-4 h-1.5",
    cursor: "cursor-ns-resize",
  },
  {
    direction: "w",
    position: "top-4 bottom-4 left-0 w-1.5",
    cursor: "cursor-ew-resize",
  },
  {
    direction: "nw",
    position: "top-1 left-1 size-4 rounded-md",
    cursor: "cursor-nwse-resize",
  },
  {
    direction: "ne",
    position: "top-1 right-1 size-4 rounded-md",
    cursor: "cursor-nesw-resize",
  },
  {
    direction: "sw",
    position: "bottom-1 left-1 size-4 rounded-md",
    cursor: "cursor-nesw-resize",
  },
  {
    direction: "se",
    position: "right-1 bottom-1 size-4 rounded-md",
    cursor: "cursor-nwse-resize",
  },
];

function defaultPanelRect(): PanelRect {
  const width = Math.min(
    400,
    Math.max(220, window.innerWidth - PANEL_MARGIN * 2),
  );
  const height = Math.min(
    560,
    Math.max(300, window.innerHeight - PANEL_MARGIN * 2),
  );
  return {
    x: window.innerWidth - width - PANEL_MARGIN,
    y: window.innerHeight - height - PANEL_MARGIN,
    width,
    height,
  };
}

function clampPanelRect(rect: PanelRect): PanelRect {
  const maxWidth = Math.max(240, window.innerWidth - PANEL_MARGIN * 2);
  const maxHeight = Math.max(320, window.innerHeight - PANEL_MARGIN * 2);
  const width = Math.min(
    Math.max(rect.width, Math.min(MIN_PANEL_WIDTH, maxWidth)),
    maxWidth,
  );
  const height = Math.min(
    Math.max(rect.height, Math.min(MIN_PANEL_HEIGHT, maxHeight)),
    maxHeight,
  );
  const x = Math.min(
    Math.max(rect.x, PANEL_MARGIN),
    window.innerWidth - width - PANEL_MARGIN,
  );
  const y = Math.min(
    Math.max(rect.y, PANEL_MARGIN),
    window.innerHeight - height - PANEL_MARGIN,
  );
  return { x, y, width, height };
}

function resizePanelRect(
  origin: PanelRect,
  direction: ResizeDirection,
  dx: number,
  dy: number,
): PanelRect {
  const maxRight = window.innerWidth - PANEL_MARGIN;
  const maxBottom = window.innerHeight - PANEL_MARGIN;
  const right = origin.x + origin.width;
  const bottom = origin.y + origin.height;
  let x = origin.x;
  let y = origin.y;
  let width = origin.width;
  let height = origin.height;

  if (direction.includes("w")) {
    width = Math.min(
      Math.max(origin.width - dx, MIN_PANEL_WIDTH),
      right - PANEL_MARGIN,
    );
    x = right - width;
  } else if (direction.includes("e")) {
    width = Math.min(
      Math.max(origin.width + dx, MIN_PANEL_WIDTH),
      maxRight - origin.x,
    );
  }

  if (direction.includes("n")) {
    height = Math.min(
      Math.max(origin.height - dy, MIN_PANEL_HEIGHT),
      bottom - PANEL_MARGIN,
    );
    y = bottom - height;
  } else if (direction.includes("s")) {
    height = Math.min(
      Math.max(origin.height + dy, MIN_PANEL_HEIGHT),
      maxBottom - origin.y,
    );
  }

  return clampPanelRect({ x, y, width, height });
}

export function GitAssistant({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { messages, sendMessage, status, error } =
    useChat<GitAssistantUIMessage>({
      id: "git-assistant",
      messages: [greeting],
      transport: assistantTransport,
    });
  const [input, setInput] = useState("");
  const [now, setNow] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [panelRect, setPanelRect] = useState<PanelRect | null>(null);
  const [dragStart, setDragStart] = useState<{
    kind: "move" | ResizeDirection;
    pointerId: number;
    startX: number;
    startY: number;
    origin: PanelRect;
  } | null>(null);

  useEffect(() => {
    if (!open) return;

    inputRef.current?.focus();

    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") onOpenChange(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    const refresh = window.setTimeout(() => {
      const current = Date.now();
      setNow(current);
      setStartedAt((value) => value || current);
    }, 0);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(refresh);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onResize() {
      setPanelRect((current) =>
        current ? clampPanelRect(current) : current,
      );
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [open]);

  const loading = status === "submitted" || status === "streaming";

  function ask(raw: string) {
    const question = raw.trim();
    if (!question || loading) return;

    setInput("");
    void sendMessage({
      text: question,
      metadata: { createdAt: Date.now() },
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(input);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      ask(input);
    }
  }

  function beginDrag(
    kind: "move" | ResizeDirection,
    event: ReactPointerEvent<HTMLElement>,
  ) {
    if (event.button !== 0 || !rect) return;
    if (
      kind === "move" &&
      (event.target as HTMLElement).closest(
        "button, input, textarea, a, [data-resize-handle]",
      )
    ) {
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragStart({
      kind,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: rect,
    });
  }

  function startMove(event: ReactPointerEvent<HTMLElement>) {
    beginDrag("move", event);
  }

  function startResize(
    direction: ResizeDirection,
    event: ReactPointerEvent<HTMLElement>,
  ) {
    event.stopPropagation();
    beginDrag(direction, event);
  }

  function movePointer(event: ReactPointerEvent<HTMLElement>) {
    if (!dragStart || event.pointerId !== dragStart.pointerId) return;

    const dx = event.clientX - dragStart.startX;
    const dy = event.clientY - dragStart.startY;

    if (dragStart.kind === "move") {
      setPanelRect(
        clampPanelRect({
          ...dragStart.origin,
          x: dragStart.origin.x + dx,
          y: dragStart.origin.y + dy,
        }),
      );
      return;
    }

    setPanelRect(resizePanelRect(dragStart.origin, dragStart.kind, dx, dy));
  }

  function endPointer(event: ReactPointerEvent<HTMLElement>) {
    if (!dragStart || event.pointerId !== dragStart.pointerId) return;
    setDragStart(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  const rect = open
    ? panelRect
      ? clampPanelRect(panelRect)
      : typeof window !== "undefined"
        ? defaultPanelRect()
        : null
    : null;

  const hasAsked = messages.some((message) => message.role === "user");
  const messageTimes = new Map<string, number>();
  let lastCreatedAt = startedAt;
  for (const message of messages) {
    if (message.metadata?.createdAt) {
      lastCreatedAt = message.metadata.createdAt;
    }
    messageTimes.set(message.id, lastCreatedAt);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        aria-label="打开 Git 助教"
        className="fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-2xl border-b-4 border-duo-green-dark bg-duo-green px-3.5 py-2.5 text-white shadow-[0_14px_36px_-16px_rgba(70,163,2,0.8)] transition-transform hover:-translate-y-0.5 hover:bg-[#61dd0a] active:translate-y-0.5 active:border-b-2 sm:right-5 sm:bottom-5"
      >
        <span className="flex size-8 items-center justify-center rounded-xl bg-white/20">
          <Bot className="size-4.5" />
        </span>
        <span className="text-left leading-tight">
          <span className="block text-[13px] font-bold">Git 助教</span>
          <span className="block text-[10px] font-medium text-white/80">
            有问题随时问
          </span>
        </span>
      </button>
    );
  }

  if (!rect) return null;

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-label="Git AI 助教"
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height,
      }}
      className="fixed z-50 flex flex-col overflow-hidden rounded-3xl border-2 border-[#dcdcdc] bg-white shadow-[0_28px_90px_-30px_rgba(0,0,0,0.45)]"
    >
          <header
            onPointerDown={startMove}
            onPointerMove={movePointer}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
            title="拖动移动"
            className={cn(
              "flex touch-none items-start gap-2.5 bg-gradient-to-br from-[#58cc02] to-[#46a302] px-4 py-3 text-white select-none",
              dragStart?.kind === "move" ? "cursor-grabbing" : "cursor-grab",
            )}
          >
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-2xl bg-white/20">
              <Bot className="size-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] leading-none font-extrabold">Git 助教</p>
              <p className="mt-1 text-[11px] font-medium text-white/85">
                Git 问题 · 拖动移动 · 四边与四角缩放
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-1 text-[9px] font-semibold tracking-[0.04em] uppercase">
              <ShieldCheck className="size-2.5" />
              Guarded
            </span>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="关闭 AI 助教"
              className="relative z-40 flex size-7 shrink-0 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </header>

          <Conversation className="min-h-0 flex-1 bg-[#fbfcf8]">
            <ConversationContent className="gap-3.5 p-3">
              {messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  createdAt={messageTimes.get(message.id) ?? now}
                  now={now}
                />
              ))}

              {loading && (
                <Message from="assistant" className="max-w-[94%]">
                  <MessageContent className="gap-0 rounded-2xl border border-[#e3e7de] bg-white px-3.5 py-2.5 text-[14.5px]">
                    <div className="inline-flex items-center gap-2">
                      <Loader
                        size={14}
                        className="text-duo-green-dark"
                      />
                      <span className="text-[12px] font-medium text-ink-soft">
                        正在整理 Git 步骤…
                      </span>
                    </div>
                  </MessageContent>
                </Message>
              )}

              {error && <ErrorBubble />}
            </ConversationContent>
            <ConversationScrollButton className="bottom-2 border-2 border-line bg-white text-duo-green-dark hover:bg-duo-green-soft" />
          </Conversation>

          {!hasAsked && (
            <div className="border-t border-line bg-white px-3 pt-2.5">
              <Suggestions className="w-full flex-wrap gap-1.5 whitespace-normal pb-2.5">
                {SUGGESTED_QUESTIONS.map((question) => (
                  <Suggestion
                    key={question}
                    suggestion={question}
                    onClick={ask}
                    size="sm"
                    className="h-7 rounded-full border-line bg-[#f7f9f2] px-2.5 text-[11.5px] font-normal text-[#4b4b4b] hover:border-[#b8ef8f] hover:text-duo-green-dark"
                  >
                    {question}
                  </Suggestion>
                ))}
              </Suggestions>
            </div>
          )}

          <form
            onSubmit={onSubmit}
            className="flex items-end gap-2 border-t border-line bg-white px-3 py-2.5"
          >
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder="问一个 Git 问题…"
              aria-label="输入 Git 问题"
              className="min-h-11 flex-1 resize-none rounded-xl border-2 border-line bg-[#fbfcf8] px-3 py-2.5 text-[14px] leading-5 font-normal shadow-none focus-visible:border-duo-green focus-visible:ring-2 focus-visible:ring-duo-green/20"
            />
            <GameButton
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="发送问题"
              className="size-10 shrink-0 px-0"
            >
              <Send className="size-4" />
            </GameButton>
          </form>

          <div className="flex h-5 shrink-0 items-center justify-end border-t border-[#eef1ea] bg-white pr-2">
            <span className="text-[9px] font-medium text-[#a8b0a2] select-none">
              拖动边缘或四角缩放
            </span>
          </div>

          {RESIZE_HANDLES.map(({ direction, position, cursor }) => (
            <div
              key={direction}
              data-resize-handle
              onPointerDown={(event) => startResize(direction, event)}
              onPointerMove={movePointer}
              onPointerUp={endPointer}
              onPointerCancel={endPointer}
              title="拖动缩放"
              className={cn(
                "absolute touch-none transition-colors hover:bg-duo-green/20",
                direction.length === 2 ? "z-30" : "z-20",
                position,
                cursor,
              )}
            />
          ))}
    </aside>
  );
}

function ChatMessage({
  message,
  createdAt,
  now,
}: {
  message: GitAssistantUIMessage;
  createdAt: number;
  now: number;
}) {
  const text = message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");
  const flow = message.parts.find((part) => part.type === "data-flow");
  const source = message.parts.find((part) => part.type === "data-source");
  const [copied, setCopied] = useState(false);
  const copyableText = [
    text,
    ...(flow ? [flowToText(flow.data)] : []),
    ...(source?.data.note ? [`说明：${source.data.note}`] : []),
  ]
    .filter(Boolean)
    .join("\n\n");

  async function copyMessage() {
    if (!copyableText) return;
    try {
      await navigator.clipboard.writeText(copyableText);
    } catch {
      const input = document.createElement("textarea");
      input.value = copyableText;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="group/message">
      <Message from={message.role} className="max-w-[94%]">
        <MessageContent
          className={cn(
            "gap-0 !rounded-2xl border !px-3.5 !py-3 text-[14.5px] leading-[1.75] font-normal tracking-[0.005em]",
            message.role === "user"
              ? "border-duo-green-dark/20 !bg-duo-green !text-white"
              : "border-[#e3e7de] !bg-white !text-[#353535]",
          )}
        >
          {message.role === "assistant" && (
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.04em] text-duo-green-dark">
              <Sparkles className="size-2.5" />
              助教
            </p>
          )}

          {text &&
            (message.role === "user" ? (
              <p className="whitespace-pre-wrap">{text}</p>
            ) : (
              <MessageResponse className="w-full text-[14.5px] leading-[1.75] [&_code]:font-mono [&_code]:text-[12.5px] [&_code]:text-[#2f5c0b] [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-[#dfe6d7] [&_pre]:bg-[#f6f8f2] [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-[12.5px] [&_pre]:text-[#2f5c0b]">
                {text}
              </MessageResponse>
            ))}

          {flow && (
            <div className={text ? "mt-2.5" : undefined}>
              <GitFlowDiagram flow={flow.data} />
            </div>
          )}
        </MessageContent>
      </Message>

      {source && <SourceTag source={source.data.source} />}
      {source?.data.note && (
        <p className="mt-1 ml-1 text-[10px] leading-4 font-medium text-[#b45309]">
          {source.data.note}
        </p>
      )}
      <div className="mt-1 ml-1 flex h-7 items-center gap-2">
        <time
          dateTime={new Date(createdAt).toISOString()}
          className="text-[10px] font-medium text-[#9aa791]"
        >
          {formatRelativeTime(createdAt, now)}
        </time>
        {copyableText && (
          <button
            type="button"
            onClick={() => void copyMessage()}
            aria-label={copied ? "已复制回复" : "复制回复"}
            title={copied ? "已复制" : "复制这条回复"}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#dfe6d7] bg-white px-2 text-[10px] font-semibold text-ink-soft opacity-0 transition-colors group-hover/message:opacity-100 hover:border-[#b8ef8f] hover:bg-[#f4ffe9] hover:text-duo-green-dark focus-visible:opacity-100"
          >
            {copied ? (
              <Check className="size-3 text-duo-green-dark" />
            ) : (
              <Copy className="size-3" />
            )}
            {copied ? "已复制" : "复制"}
          </button>
        )}
      </div>
    </div>
  );
}

function formatRelativeTime(createdAt: number, now: number) {
  if (!createdAt || !now) return "刚刚";
  const elapsed = Math.max(0, now - createdAt);
  if (elapsed < 60_000) return "刚刚";
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)} 分钟前`;

  const date = new Date(createdAt);
  const today = new Date(now);
  const time = date.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (date.toDateString() === today.toDateString()) return `今天 ${time}`;
  return `${date.getMonth() + 1}月${date.getDate()}日 ${time}`;
}

function flowToText(flow: {
  title: string;
  summary: string;
  steps: Array<{
    label: string;
    detail: string;
    command: string | null;
  }>;
}) {
  const lines = [
    flow.title,
    flow.summary,
    "",
    ...flow.steps.flatMap((step, index) => [
      `${index + 1}. ${step.label}：${step.detail}`,
      ...(step.command ? [`$ ${step.command}`] : []),
    ]),
  ];
  return lines.join("\n");
}

function ErrorBubble() {
  return (
    <div>
      <Message from="assistant" className="max-w-[94%]">
        <MessageContent className="gap-0 rounded-2xl border border-[#ffd0d0] bg-[#fff7f7] px-3.5 py-3 text-[14.5px] text-[#7f1d1d]">
          助教暂时没连上。你可以先运行 <code>git status</code>
          ，看看当前工作区状态。
        </MessageContent>
      </Message>
      <SourceTag source="error" />
    </div>
  );
}

function SourceTag({ source }: { source: GitAssistantSource }) {
  const copy: Record<
    GitAssistantSource,
    { label: string; className: string }
  > = {
    ai: {
      label: "AI 流程图",
      className: "border-[#bae6fd] bg-[#e0f2fe] text-[#0369a1]",
    },
    local: {
      label: "本地知识库",
      className: "border-[#f0df9a] bg-[#fff8d9] text-[#8a6d00]",
    },
    guard: {
      label: "话题守卫",
      className: "border-[#ffd0d0] bg-[#fff1f1] text-[#b91c1c]",
    },
    error: {
      label: "连接失败",
      className: "border-[#ffd0d0] bg-[#fff1f1] text-[#b91c1c]",
    },
  };
  const item = copy[source];

  return (
    <span
      className={cn(
        "mt-1 ml-1 inline-flex rounded-full border px-2 py-0.5 text-[9px] font-semibold tracking-[0.04em]",
        item.className,
      )}
    >
      {item.label}
    </span>
  );
}
