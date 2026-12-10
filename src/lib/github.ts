import type { GitHubUser } from "@/lib/github-types";

const API_BASE = "https://api.github.com";

export const GITHUB_TOKEN_COOKIE = "git_quest_github_token";
export const GITHUB_REPO =
  process.env.GITHUB_REPO?.trim() || "KonaLau/git-ai";

export class GitHubApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
  }
}

export function parseRepo(fullName: string) {
  const [owner, name, extra] = fullName.split("/");
  if (!owner || !name || extra) {
    throw new GitHubApiError("GITHUB_REPO 必须使用 owner/repo 格式", 500);
  }
  return { owner, name };
}

export function resolveGitHubToken(request: Request) {
  const envToken = process.env.GITHUB_TOKEN?.trim();
  if (envToken) {
    return { token: envToken, source: "env" as const };
  }

  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(
    new RegExp(`(?:^|;\\s*)${GITHUB_TOKEN_COOKIE}=([^;]+)`),
  );
  if (match) {
    return { token: decodeURIComponent(match[1]), source: "cookie" as const };
  }

  return { token: null, source: null };
}

export async function githubFetch<T>(
  token: string | null,
  path: string,
  init: RequestInit = {},
) {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/vnd.github+json");
  headers.set("X-GitHub-Api-Version", "2022-11-28");
  headers.set("User-Agent", "git-quest-web-editor");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body) headers.set("Content-Type", "application/json");

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  const text = await response.text();
  let data: unknown = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    const message =
      data &&
      typeof data === "object" &&
      "message" in data &&
      typeof (data as { message: unknown }).message === "string"
        ? (data as { message: string }).message
        : `GitHub API 请求失败（${response.status}）`;
    throw new GitHubApiError(message, response.status);
  }

  return data as T;
}

export async function getGitHubUser(token: string) {
  const user = await githubFetch<{
    login: string;
    avatar_url: string;
  }>(token, "/user");

  return {
    login: user.login,
    avatarUrl: user.avatar_url,
  } satisfies GitHubUser;
}

export function githubErrorResponse(error: unknown) {
  if (error instanceof GitHubApiError) {
    const status =
      error.status === 401
        ? 401
        : error.status === 403
          ? 403
          : error.status === 404
            ? 404
            : error.status === 409
              ? 409
              : error.status === 422
                ? 422
                : 400;
    return Response.json({ error: error.message }, { status });
  }

  console.error("[github]", error);
  return Response.json(
    { error: "GitHub 请求失败，请稍后重试。" },
    { status: 500 },
  );
}

export function encodeContentPath(path: string) {
  return path
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

export function validateContentPath(path: string) {
  const trimmed = path.trim();
  if (
    !trimmed ||
    trimmed.startsWith("/") ||
    trimmed.endsWith("/") ||
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    trimmed.length > 300
  ) {
    throw new GitHubApiError("文件路径不合法。", 400);
  }
  return trimmed;
}
