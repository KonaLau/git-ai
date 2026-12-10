import { NextResponse } from "next/server";
import {
  GITHUB_REPO,
  GITHUB_TOKEN_COOKIE,
  getGitHubUser,
  parseRepo,
  resolveGitHubToken,
} from "@/lib/github";

function repoSummary() {
  const { owner, name } = parseRepo(GITHUB_REPO);
  return {
    owner,
    name,
    fullName: `${owner}/${name}`,
    htmlUrl: `https://github.com/${owner}/${name}`,
  };
}

export async function GET(request: Request) {
  const repo = repoSummary();
  const { token, source } = resolveGitHubToken(request);

  if (!token) {
    return NextResponse.json({
      connected: false,
      source: null,
      repo,
    });
  }

  try {
    const user = await getGitHubUser(token);
    return NextResponse.json({
      connected: true,
      source,
      user,
      repo,
    });
  } catch {
    return NextResponse.json({
      connected: false,
      source: null,
      repo,
      error: "GitHub Token 已失效，请重新连接。",
    });
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "请求格式不正确。" }, { status: 400 });
  }

  const token =
    typeof body === "object" && body && "token" in body
      ? String((body as { token: unknown }).token ?? "").trim()
      : "";

  if (!token) {
    return NextResponse.json(
      { error: "请填写 GitHub Token。" },
      { status: 400 },
    );
  }

  try {
    const user = await getGitHubUser(token);
    const response = NextResponse.json({
      connected: true,
      source: "cookie",
      user,
      repo: repoSummary(),
    });

    response.cookies.set(GITHUB_TOKEN_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Token 无效，或没有访问仓库的权限。" },
      { status: 401 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({
    connected: Boolean(process.env.GITHUB_TOKEN?.trim()),
    source: process.env.GITHUB_TOKEN?.trim() ? "env" : null,
    repo: repoSummary(),
  });

  response.cookies.set(GITHUB_TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
