import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateId,
  generateText,
  type UIMessageStreamWriter,
} from "ai";
import {
  FLOW_REPAIR_PROMPT,
  GIT_REFUSAL,
  SYSTEM_PROMPT,
  answerLocally,
  isGitQuestion,
  type ChatMessage,
  type ChatRole,
  type GitAssistantUIMessage,
} from "@/lib/git-assistant";
import type {
  GitFlow,
  GitFlowStep,
  GitFlowTone,
} from "@/lib/workspace-types";

const MAX_MESSAGES = 8;
const MAX_LENGTH = 1200;
const FLOW_TONES = new Set<GitFlowTone>([
  "start",
  "cmd",
  "box",
  "end",
  "warn",
]);

type Provider = {
  name: string;
  model: Parameters<typeof generateText>[0]["model"];
};

function messageText(input: Record<string, unknown>) {
  if (typeof input.content === "string") return input.content;
  if (!Array.isArray(input.parts)) return "";

  return input.parts
    .map((part) => {
      if (!part || typeof part !== "object") return "";
      const item = part as Record<string, unknown>;
      return item.type === "text" && typeof item.text === "string"
        ? item.text
        : "";
    })
    .filter(Boolean)
    .join("\n");
}

function sanitizeMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return [];

  const messages: ChatMessage[] = [];

  for (const value of input) {
    if (!value || typeof value !== "object") continue;
    const item = value as Record<string, unknown>;
    const role = item.role;
    if (role !== "user" && role !== "assistant") continue;

    const content = messageText(item).trim().slice(0, MAX_LENGTH);
    if (content) {
      messages.push({ role: role as ChatRole, content });
    }
  }

  return messages.slice(-MAX_MESSAGES);
}

function getProviders(): Provider[] {
  const providers: Provider[] = [];
  const gatewayKey = process.env.AI_GATEWAY_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (gatewayKey) {
    const gateway = createOpenAICompatible({
      name: "gateway",
      apiKey: gatewayKey,
      baseURL:
        process.env.AI_GATEWAY_BASE_URL?.trim() ||
        "https://ai-gateway.vercel.sh/v1",
    });
    providers.push({
      name: "gateway",
      model: gateway(
        process.env.AI_GATEWAY_MODEL?.trim() ||
          process.env.OPENAI_MODEL?.trim() ||
          "openai/gpt-4o-mini",
      ),
    });
  }

  if (openaiKey) {
    const openai = createOpenAICompatible({
      name: "openai",
      apiKey: openaiKey,
      baseURL:
        process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
    });
    providers.push({
      name: "openai",
      model: openai(process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini"),
    });
  }

  return providers;
}

async function callText(
  provider: Provider,
  system: string,
  messages: ChatMessage[],
  maxOutputTokens: number,
) {
  const { text } = await generateText({
    model: provider.model,
    system,
    messages,
    temperature: 0.2,
    maxOutputTokens,
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(30000),
  });
  const answer = text.trim();
  if (!answer) throw new Error("AI returned an empty answer");
  return answer;
}

function normalizeStep(input: unknown): GitFlowStep | null {
  if (!input || typeof input !== "object") return null;
  const item = input as Record<string, unknown>;
  const label =
    typeof item.label === "string" ? item.label.trim().slice(0, 30) : "";
  if (!label) return null;

  const detail =
    typeof item.detail === "string" ? item.detail.trim().slice(0, 70) : "";
  const command =
    typeof item.command === "string" && item.command.trim()
      ? item.command.trim().slice(0, 140)
      : null;
  const tone =
    typeof item.tone === "string" && FLOW_TONES.has(item.tone as GitFlowTone)
      ? (item.tone as GitFlowTone)
      : "box";

  return { label, detail, command, tone };
}

function parseFlow(raw: string): GitFlow | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;

  let data: unknown;
  try {
    data = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;

  const object = data as Record<string, unknown>;
  const title =
    typeof object.title === "string"
      ? object.title.trim().slice(0, 40)
      : "";
  const summary =
    typeof object.summary === "string"
      ? object.summary.trim().slice(0, 90)
      : "";
  const rawSteps = Array.isArray(object.steps) ? object.steps : [];
  const steps = rawSteps
    .slice(0, 7)
    .map(normalizeStep)
    .filter((step): step is GitFlowStep => Boolean(step));

  if (!title || steps.length < 2) return null;
  return { title, summary: summary || title, steps };
}

async function ensureFlow(
  provider: Provider,
  question: string,
  answer: string,
) {
  const direct = parseFlow(answer);
  if (direct) return { flow: direct, raw: answer };

  try {
    const repaired = await callText(
      provider,
      FLOW_REPAIR_PROMPT,
      [
        {
          role: "user",
          content: `用户问题：${question}\n\n原回答：${answer}`,
        },
      ],
      900,
    );
    const flow = parseFlow(repaired);
    if (flow) return { flow, raw: repaired };
  } catch {
    // Keep the original answer if the repair call fails.
  }

  return { flow: null, raw: answer };
}

function commandsToMarkdown(text: string) {
  const lines = text.split("\n");
  const output: string[] = [];
  let commands: string[] = [];

  function flushCommands() {
    if (commands.length === 0) return;
    output.push("```bash", ...commands, "```");
    commands = [];
  }

  for (const line of lines) {
    if (line.startsWith("$ ")) {
      commands.push(line);
      continue;
    }
    flushCommands();
    output.push(line);
  }
  flushCommands();

  return output.join("\n").trim();
}

function fallbackNote(errors: string[]) {
  const prefix =
    errors.length > 0
      ? `在线模型调用失败（${errors.join("，")}）`
      : "未配置在线模型";
  return `${prefix}，已回退本地 Git 知识库。`;
}

function looksLikeJsonOutput(text: string) {
  return /^(?:```(?:json)?\s*)?\{/i.test(text.trim());
}

function writeText(
  writer: UIMessageStreamWriter<GitAssistantUIMessage>,
  text: string,
) {
  const id = generateId();
  writer.write({ type: "text-start", id });

  const chunkSize = 28;
  for (let index = 0; index < text.length; index += chunkSize) {
    writer.write({
      type: "text-delta",
      id,
      delta: text.slice(index, index + chunkSize),
    });
  }

  writer.write({ type: "text-end", id });
}

function assistantResponse({
  text,
  flow,
  source,
  note,
}: {
  text: string;
  flow?: GitFlow;
  source: "ai" | "local" | "guard";
  note?: string;
}) {
  const stream = createUIMessageStream<GitAssistantUIMessage>({
    execute: ({ writer }) => {
      writer.write({ type: "start" });
      writer.write({
        type: "data-source",
        data: { source, note },
      });
      writeText(writer, text);
      if (flow) {
        writer.write({ type: "data-flow", data: flow });
      }
      writer.write({ type: "finish" });
    },
  });

  return createUIMessageStreamResponse({ stream });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "请求格式不正确。" }, { status: 400 });
  }

  const messages = sanitizeMessages(
    typeof body === "object" && body && "messages" in body
      ? (body as { messages: unknown }).messages
      : [],
  );
  const lastUser = [...messages].reverse().find((item) => item.role === "user");

  if (!lastUser) {
    return Response.json({ error: "缺少问题内容。" }, { status: 400 });
  }

  if (!isGitQuestion(lastUser.content)) {
    return assistantResponse({
      text: GIT_REFUSAL,
      source: "guard",
    });
  }

  const providers = getProviders();
  const errors: string[] = [];

  for (const provider of providers) {
    try {
      const raw = await callText(provider, SYSTEM_PROMPT, messages, 900);
      const { flow, raw: finalRaw } = await ensureFlow(
        provider,
        lastUser.content,
        raw,
      );

      if (flow) {
        return assistantResponse({
          text: flow.summary,
          flow,
          source: "ai",
        });
      }

      if (!looksLikeJsonOutput(finalRaw)) {
        return assistantResponse({
          text: finalRaw,
          source: "ai",
          note: "模型没有返回可绘制的流程图，已显示文字说明。",
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      errors.push(
        /401/.test(message) ? `${provider.name} 401` : provider.name,
      );
      console.error(
        `[git-assistant] ${provider.name}:`,
        message.slice(0, 240),
      );
    }
  }

  return assistantResponse({
    text: commandsToMarkdown(answerLocally(lastUser.content)),
    source: "local",
    note: fallbackNote(errors),
  });
}
