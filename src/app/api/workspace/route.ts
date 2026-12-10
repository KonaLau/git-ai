import { resolveGitHubToken } from "@/lib/github";
import {
  WorkspaceError,
  assertWorkspaceEnabled,
  checkout,
  commit,
  deleteFile,
  discard,
  fetchRemote,
  getBranches,
  getLog,
  getRemoteInfo,
  getStatus,
  getTree,
  initRepository,
  pull,
  push,
  readFile,
  runTerminalCommand,
  setRuntimeRoot,
  setRemote,
  stage,
  unstage,
  writeFile,
} from "@/lib/git-workspace";
import {
  checkGitAvailability,
  clearWorkspaceRoot,
  createWorkspaceDirectory,
  createWorkspaceEntry,
  getWorkspaceSession,
  listWorkspaceDirectories,
  openWorkspaceDirectory,
  resolveWorkspaceRoot,
  runSetupCommand,
} from "@/lib/workspace-store";

function errorResponse(error: unknown) {
  if (error instanceof WorkspaceError) {
    return Response.json({ error: error.message }, { status: error.status });
  }

  console.error("[workspace]", error);
  return Response.json(
    { error: "工作区操作失败，请稍后重试。" },
    { status: 500 },
  );
}

function stringValue(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

async function activateWorkspace() {
  const root = await resolveWorkspaceRoot();
  if (!root) {
    throw new WorkspaceError(
      "还没有选择项目目录。请先在旅程里创建或打开一个 Git 仓库。",
      409,
    );
  }
  setRuntimeRoot(root);
  return root;
}

async function sessionResponse() {
  const session = await getWorkspaceSession();
  if (!session.root || !session.isRepo) return Response.json(session);

  setRuntimeRoot(session.root);
  try {
    return Response.json({ ...session, status: await getStatus() });
  } catch {
    return Response.json({ ...session, isRepo: false });
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const resource = url.searchParams.get("resource") ?? "status";

  try {
    assertWorkspaceEnabled();

    if (resource === "session") {
      return sessionResponse();
    }

    if (resource === "directories") {
      return Response.json(
        await listWorkspaceDirectories(url.searchParams.get("path") ?? ""),
      );
    }

    await activateWorkspace();

    switch (resource) {
      case "status":
        return Response.json(await getStatus());
      case "tree":
        return Response.json(await getTree());
      case "file":
        return Response.json(
          await readFile(url.searchParams.get("path") ?? ""),
        );
      case "log":
        return Response.json(
          await getLog(Number(url.searchParams.get("limit") ?? 20)),
        );
      case "branches":
        return Response.json(await getBranches());
      case "remote":
        return Response.json(await getRemoteInfo());
      default:
        return Response.json({ error: "未知资源。" }, { status: 400 });
    }
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;

  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "请求格式不正确。" }, { status: 400 });
  }

  const action = stringValue(body.action);
  const { token } = resolveGitHubToken(request);

  try {
    assertWorkspaceEnabled();

    if (action === "open") {
      const root = await openWorkspaceDirectory(stringValue(body.path));
      setRuntimeRoot(root);
      return Response.json(await getWorkspaceSession());
    }

    if (action === "check-git") {
      return Response.json(await checkGitAvailability());
    }

    if (action === "setup-command") {
      return Response.json(
        await runSetupCommand(stringValue(body.command)),
      );
    }

    if (action === "create-directory") {
      const root = await createWorkspaceDirectory(
        stringValue(body.parent),
        stringValue(body.name),
      );
      setRuntimeRoot(root);
      return Response.json(await getWorkspaceSession());
    }

    if (action === "create-entry") {
      const kind = body.kind === "file" ? "file" : "directory";
      return Response.json(
        await createWorkspaceEntry(
          stringValue(body.parent),
          stringValue(body.name),
          kind,
        ),
      );
    }

    if (action === "close") {
      await clearWorkspaceRoot();
      setRuntimeRoot(null);
      return Response.json(await getWorkspaceSession());
    }

    await activateWorkspace();

    switch (action) {
      case "init":
        return Response.json(await initRepository());
      case "save":
        return Response.json(
          await writeFile(
            stringValue(body.path),
            stringValue(body.content),
          ),
        );
      case "delete":
        return Response.json(await deleteFile(stringValue(body.path)));
      case "stage":
        return Response.json(
          await stage(body.paths, body.all === true),
        );
      case "unstage":
        return Response.json(
          await unstage(body.paths, body.all === true),
        );
      case "discard":
        return Response.json(await discard(body.paths));
      case "commit":
        return Response.json(await commit(stringValue(body.message)));
      case "push":
        return Response.json(await push(token));
      case "pull":
        return Response.json(await pull(token));
      case "fetch":
        return Response.json(await fetchRemote(token));
      case "checkout":
        return Response.json(await checkout(stringValue(body.branch)));
      case "remote":
        return Response.json(await setRemote(stringValue(body.url)));
      case "command": {
        try {
          return Response.json(
            await runTerminalCommand(stringValue(body.command), token),
          );
        } catch (error) {
          if (error instanceof WorkspaceError) {
            return Response.json({
              output: error.message,
              code: 1,
              refresh: false,
            });
          }
          throw error;
        }
      }
      default:
        return Response.json({ error: "未知操作。" }, { status: 400 });
    }
  } catch (error) {
    return errorResponse(error);
  }
}
