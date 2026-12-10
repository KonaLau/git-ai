import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";

export const metadata: Metadata = {
  title: "VS Code 工作区 · Git Quest",
  description:
    "直接在真实 Git 工作区里新增、修改、删除文件，并用 git 命令暂存、提交、推送。",
};

export default function EditorPage() {
  return <WorkspaceShell />;
}
