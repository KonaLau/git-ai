import {
  GITHUB_REPO,
  GitHubApiError,
  encodeContentPath,
  githubErrorResponse,
  githubFetch,
  parseRepo,
  resolveGitHubToken,
  validateContentPath,
} from "@/lib/github";
import { isBinaryPath } from "@/lib/github-types";

type GitHubContentResponse = {
  path: string;
  sha: string;
  size: number;
  content?: string;
  encoding?: string;
  type: string;
};

type GitHubWriteResponse = {
  content: { path: string; sha: string; size: number };
  commit: { sha: string; html_url: string; message: string };
};

const MAX_FILE_SIZE = 1024 * 1024;

function contentPath(path: string) {
  const { owner, name } = parseRepo(GITHUB_REPO);
  return `/repos/${owner}/${name}/contents/${encodeContentPath(path)}`;
}

async function loadFile(token: string | null, path: string, ref?: string) {
  const data = await githubFetch<GitHubContentResponse | GitHubContentResponse[]>(
    token,
    `${contentPath(path)}${ref ? `?ref=${encodeURIComponent(ref)}` : ""}`,
  );

  if (Array.isArray(data)) {
    throw new GitHubApiError("该路径是目录，不是文件。", 400);
  }
  if (data.type !== "file") {
    throw new GitHubApiError("该路径不是普通文件。", 400);
  }
  if (data.size > MAX_FILE_SIZE) {
    throw new GitHubApiError("文件超过 1 MB，在线编辑器暂不支持。", 413);
  }

  const binary = isBinaryPath(data.path);
  const decoded =
    binary || !data.content
      ? ""
      : Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8");
  const hasNullByte = decoded.includes("\u0000");

  return {
    path: data.path,
    sha: data.sha,
    size: data.size,
    binary: binary || hasNullByte,
    content: hasNullByte ? "" : decoded,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = url.searchParams.get("path");
  const ref = url.searchParams.get("ref") ?? undefined;
  const { token } = resolveGitHubToken(request);

  if (!path) {
    return Response.json({ error: "缺少文件路径。" }, { status: 400 });
  }

  try {
    const safePath = validateContentPath(path);

    try {
      const file = await loadFile(token, safePath, ref);
      return Response.json({ ...file, readOnly: !token });
    } catch (error) {
      if (
        token &&
        error instanceof GitHubApiError &&
        error.status === 401
      ) {
        const file = await loadFile(null, safePath, ref);
        return Response.json({ ...file, readOnly: true });
      }
      throw error;
    }
  } catch (error) {
    return githubErrorResponse(error);
  }
}

export async function PUT(request: Request) {
  const { token } = resolveGitHubToken(request);
  if (!token) {
    return Response.json(
      { error: "请先连接 GitHub，再提交文件修改。" },
      { status: 401 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "请求格式不正确。" }, { status: 400 });
  }

  try {
    const path = validateContentPath(String(body.path ?? ""));
    const content = String(body.content ?? "");
    const message = String(body.message ?? "").trim() || `Update ${path}`;
    const branch = String(body.branch ?? "").trim();
    const sha = String(body.sha ?? "").trim();

    if (Buffer.byteLength(content, "utf8") > MAX_FILE_SIZE) {
      return Response.json(
        { error: "文件超过 1 MB，在线编辑器暂不支持。" },
        { status: 413 },
      );
    }

    const payload = {
      message,
      content: Buffer.from(content, "utf8").toString("base64"),
      ...(branch ? { branch } : {}),
      ...(sha ? { sha } : {}),
    };
    const data = await githubFetch<GitHubWriteResponse>(token, contentPath(path), {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    return Response.json({
      path: data.content.path,
      sha: data.content.sha,
      size: data.content.size,
      commit: data.commit,
    });
  } catch (error) {
    return githubErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  const { token } = resolveGitHubToken(request);
  if (!token) {
    return Response.json(
      { error: "请先连接 GitHub，再删除文件。" },
      { status: 401 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "请求格式不正确。" }, { status: 400 });
  }

  try {
    const path = validateContentPath(String(body.path ?? ""));
    const message = String(body.message ?? "").trim() || `Delete ${path}`;
    const branch = String(body.branch ?? "").trim();
    const sha = String(body.sha ?? "").trim();

    if (!sha) {
      return Response.json(
        { error: "缺少文件 SHA，无法删除。" },
        { status: 400 },
      );
    }

    const data = await githubFetch<{ commit: GitHubWriteResponse["commit"] }>(
      token,
      contentPath(path),
      {
        method: "DELETE",
        body: JSON.stringify({
          message,
          sha,
          ...(branch ? { branch } : {}),
        }),
      },
    );

    return Response.json({ path, commit: data.commit });
  } catch (error) {
    return githubErrorResponse(error);
  }
}
