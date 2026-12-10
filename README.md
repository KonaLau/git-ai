# Git Quest

用多邻国风格的关卡，在模拟 VS Code 里从安装 Git 一路学到提交、回退、远程、分支和 stash。

## 开发

```bash
pnpm install
pnpm dev
```

## AI 助教

AI 助教只回答 Git 相关问题，并强制输出可执行的流程图 JSON。服务端通过 Vercel AI SDK 的 UI Message Stream 下发文本、来源和流程图数据，前端使用 shadcn/ui AI Elements 的 `Conversation`、`Message`、`Loader`、`Suggestion` 渲染。未配置 Key 时自动使用本地知识库。

要启用在线模型，复制 `.env.example` 为 `.env.local`：

- DeepSeek：把 `sk-` 密钥填入 `AI_GATEWAY_API_KEY`，并设置 `AI_GATEWAY_BASE_URL=https://api.deepseek.com/v1`、`AI_GATEWAY_MODEL=deepseek-chat`。
- OpenAI 或兼容服务：配置 `OPENAI_API_KEY`、`OPENAI_BASE_URL`、`OPENAI_MODEL`。
- 如果密钥其实要发给 Vercel AI Gateway，保持默认地址 `https://ai-gateway.vercel.sh/v1` 即可。

话题限制分三层：接口先用 Git 关键词守卫拒绝无关问题，系统提示再次限定范围，返回结果还会被严格 JSON 解析器校验并自动修复。

## 真实 Git 工作区

首页工作区和 `/editor` 都直接操作本机真实 Git 仓库，不经过 GitHub API：

- 不再默认使用当前项目目录。首次进入会先检测 `git --version`，没安装时直接给出各平台安装命令。
- 项目目录由你自己在文件管理器或终端创建，页面只负责打开它；随后执行 `git init`，再点工作区上方的“关联远程”绑定 origin。
- 第一关已经包含检测 Git、自己建目录、初始化仓库和关联远程，后面的真实操作会自动推进关卡。
- 可用 `GIT_WORKSPACE_ROOT` 固定工作区，覆盖页面选择的目录。
- 支持新建、编辑、删除文件，暂存、取消暂存、放弃修改、提交、推送、拉取、切换分支。
- 集成终端只允许运行白名单内的 `git` 子命令，不经过 shell。
- 当前远程是 `git@github.com:KonaLau/git-ai.git` 时，直接使用本机 SSH key 推送，不需要 Token。
- HTTPS 远程才需要 GitHub Token：页面右上角连接，或配置 `GITHUB_TOKEN`；Fine-grained PAT 需要 `Contents: Read and write`。
- 单文件上限 1 MB，二进制文件只读；`.env`、`.git`、`node_modules`、`.next` 不允许在线修改。

## 结构

- `src/app/page.tsx`：Git 闯关首页
- `src/app/editor/page.tsx`：真实 Git 工作区
- `src/app/api/workspace/route.ts`：文件读写、Git 状态与操作接口
- `src/app/api/assistant/route.ts`：AI 助教、多模型回退与话题守卫
- `src/components/ai-elements/`：shadcn/ui AI Elements 对话组件
- `src/components/game/`：关卡、命令卡组、AI 助教与流程图组件
- `src/components/workspace/`：VS Code 风格源代码管理、资源管理器、Monaco、终端
- `src/components/ui/`：shadcn 基础组件
- `src/lib/git-game.ts`：从安装到 stash 的关卡数据
- `src/lib/git-assistant.ts`：系统提示、话题守卫、本地知识库
- `src/lib/git-workspace.ts`：真实 Git 命令、路径安全与工作区文件操作
