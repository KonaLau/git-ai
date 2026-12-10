import type { UIMessage } from "ai";
import type { GitFlow } from "@/lib/workspace-types";

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type GitAssistantSource = "ai" | "local" | "guard" | "error";

export type GitAssistantDataParts = {
  flow: GitFlow;
  source: {
    source: GitAssistantSource;
    note?: string;
  };
};

export type GitAssistantMetadata = {
  createdAt?: number;
};

export type GitAssistantUIMessage = UIMessage<
  GitAssistantMetadata,
  GitAssistantDataParts
>;

export const SUGGESTED_QUESTIONS = [
  "暂存区到底有什么用？",
  "--soft 和 --hard 有什么区别？",
  "push 之前为什么要先 pull？",
  "分支合并冲突怎么办？",
];

export const GIT_REFUSAL =
  "我只负责 Git 相关的问题。你可以问我：安装 Git、暂存区、提交、回退、分支、合并冲突、远程推送、stash 这些话题。";

export const SYSTEM_PROMPT = `你是 "Git Quest" 里的 Git 助教，面向刚学版本控制的中文用户。

规则：
1. 只回答 Git、版本控制、代码仓库相关的问题。遇到无关话题，只回复："我只负责 Git 相关的问题。你可以问我：安装 Git、暂存区、提交、回退、分支、合并冲突、远程推送、stash 这些话题。"
2. 不讨论政治、娱乐、医疗、法律、其他编程语言教程等非 Git 内容。
3. 回答必须是一个“执行流程图”，并且只能输出严格 JSON，不要 Markdown 代码块，不要 JSON 以外的解释。
4. JSON 结构必须是：
{
  "title": "不超过 24 个字的标题",
  "summary": "不超过 50 个字的一句话结论",
  "steps": [
    {
      "label": "不超过 18 个字的步骤名",
      "detail": "不超过 36 个字的说明",
      "command": "可直接运行的 git 命令，或 null",
      "tone": "start | cmd | box | end | warn"
    }
  ]
}
5. steps 必须有 3-7 个，按实际执行顺序排列。第一步用 start，最后一步用 end；命令步骤用 cmd，概念/状态用 box，危险操作（reset --hard、clean、push --force 等）用 warn。
6. command 必须是真实、可直接运行的 git 命令或 null；不编造参数，不确定就写 null。
7. 语言轻松、清楚、简短。流程图要能让初学者照着做。`;

export const FLOW_REPAIR_PROMPT = `你是 Git Quest 的流程图排版器。把输入整理成 Git 执行流程图。

只输出严格 JSON，不要 Markdown、不要解释。结构：
{
  "title": "不超过 24 个字",
  "summary": "不超过 50 个字",
  "steps": [
    { "label": "不超过 18 个字", "detail": "不超过 36 个字", "command": "git 命令或 null", "tone": "start|cmd|box|end|warn" }
  ]
}
steps 必须 3-7 个，按执行顺序；第一步 start，最后一步 end；命令用 cmd，危险操作 warn。只讲 Git。`;

const GIT_ENGLISH_TERMS =
  /\b(?:git|commit|branch|merge|rebase|stash|clone|push|pull|fetch|remote|reset|revert|restore|switch|checkout|config|init|diff|log|status|add|tag|cherry-pick|reflog|worktree|submodule|origin|head)\b|--(?:soft|hard|amend)\b/i;
const GIT_CHINESE_TERMS =
  /版本控制|版本库|仓库|暂存区|暂存|工作区|提交|分支|合并|冲突|远程|推送|拉取|克隆|回退|撤销|标签|变基|储藏|忽略文件|提交历史/;

export function isGitQuestion(text: string) {
  return GIT_ENGLISH_TERMS.test(text) || GIT_CHINESE_TERMS.test(text);
}

const answers: Array<{ match: RegExp; answer: string }> = [
  {
    match: /安装|install|下载|winget|brew/i,
    answer: `Windows 用 winget 安装，macOS 用 Homebrew：
$ winget install --id Git.Git -e --source winget
$ brew install git
装完运行 git --version，能打印出版本号就成功了。`,
  },
  {
    match: /--version|版本号|版本/i,
    answer: `检查 Git 是否装好、版本是多少：
$ git --version
看到类似 "git version 2.47.1" 就说明终端已经认识 Git 了。`,
  },
  {
    match: /user\.name|user\.email|用户名|邮箱|身份|config/i,
    answer: `提交前先登记作者信息，--global 表示对当前用户全局生效：
$ git config --global user.name "Kona"
$ git config --global user.email "kona@example.com"
$ git config --global --list`,
  },
  {
    match: /git init|初始化|创建仓库|新建仓库/i,
    answer: `在项目文件夹里初始化仓库：
$ git init
它会在当前目录创建 .git 文件夹，版本时间线从这一刻开始。`,
  },
  {
    match: /git add|暂存|放进篮子|上篮/i,
    answer: `git add 把选中的改动放进暂存区，准备下一次提交：
$ git add .
$ git add src/app/page.tsx
点号表示当前目录下的所有改动；只想提交一个文件时写文件路径。`,
  },
  {
    match: /提交|commit/i,
    answer: `暂存之后用 commit 留下一条记录：
$ git add .
$ git commit -m "feat: 添加阅读笔记"
-m 后面写一句清楚、简短的说明，推荐用 feat/fix/docs 这类前缀。`,
  },
  {
    match: /--soft|软回退/i,
    answer: `--soft 只撤销提交，不动暂存区和工作区，适合"提交后发现漏了文件"：
$ git log --oneline -3
$ git reset --soft HEAD~1
回退后改动仍在暂存区，补上文件再 commit 一次即可。`,
  },
  {
    match: /--hard|硬回退/i,
    answer: `--hard 会同时丢掉提交、暂存区和工作区改动，风险很高：
$ git reset --hard HEAD~1
只在确定不要这些改动时使用。想保留文件内容，优先考虑 --soft。`,
  },
  {
    match: /reset|回退|撤销提交/i,
    answer: `reset 用来移动 HEAD。先想清楚要保留什么：
$ git reset --soft HEAD~1   # 保留改动在暂存区
$ git reset --mixed HEAD~1  # 保留改动但取消暂存
$ git reset --hard HEAD~1   # 丢弃改动（危险）`,
  },
  {
    match: /remote|origin|远程地址/i,
    answer: `查看当前仓库关联的远程地址：
$ git remote -v
还没有远程时可以添加：
$ git remote add origin git@github.com:you/repo.git`,
  },
  {
    match: /pull|拉取|rebase|变基/i,
    answer: `拉取远端并把自己的提交接到最新主线后面：
$ git pull --rebase
它会让历史保持一条直线。遇到冲突时先解决冲突，再执行 git rebase --continue。`,
  },
  {
    match: /push|推送|发到云端/i,
    answer: `推送前先确认本地已经提交、并且不落后远端：
$ git status
$ git pull --rebase
$ git push
第一次推送新分支可以用 git push -u origin main。`,
  },
  {
    match: /merge|合并|冲突/i,
    answer: `合并分支并处理冲突的基本流程：
$ git switch main
$ git merge feature/notes
有冲突时打开冲突文件，保留需要的内容，删掉 <<<<<<< ======= >>>>>>> 标记，然后：
$ git add .
$ git commit`,
  },
  {
    match: /switch|checkout|分支|branch/i,
    answer: `新建并切换分支：
$ git switch -c feature/notes
切回主线：
$ git switch main
查看所有分支：
$ git branch`,
  },
  {
    match: /stash|储藏|抽屉/i,
    answer: `把写到一半的改动先收起来：
$ git stash
查看抽屉列表：
$ git stash list
取回并删除这条储藏：
$ git stash pop`,
  },
  {
    match: /clone|克隆/i,
    answer: `把远端仓库完整复制到本地：
$ git clone git@github.com:you/repo.git
克隆后会自动配置好 origin，可以直接开始提交。`,
  },
  {
    match: /tag|标签|版本发布/i,
    answer: `给当前提交打一个版本标签：
$ git tag v1.0.0
$ git push origin v1.0.0
查看标签：
$ git tag`,
  },
  {
    match: /revert|restore|恢复|还原/i,
    answer: `revert 用一个新提交抵消旧提交，适合已经推送的历史：
$ git revert HEAD --no-edit
丢弃某个文件尚未提交的改动：
$ git restore src/app/page.tsx`,
  },
  {
    match: /ignore|gitignore|忽略/i,
    answer: `把不想跟踪的文件写进 .gitignore，例如：
$ echo ".env" >> .gitignore
$ echo "node_modules/" >> .gitignore
已经跟踪过的文件需要先 git rm --cached <file>，忽略规则才会生效。`,
  },
  {
    match: /diff|差异/i,
    answer: `查看改动差异：
$ git diff              # 工作区 vs 暂存区
$ git diff --staged     # 暂存区 vs 最近一次提交
只想看文件名可以加 --stat。`,
  },
  {
    match: /log|历史/i,
    answer: `查看提交历史：
$ git log --oneline -5
紧凑地显示最近 5 条提交。想看图结构可以加 --graph。`,
  },
  {
    match: /status|状态|工作区/i,
    answer: `git status 是最安全的"先看看"命令：
$ git status
它会告诉你哪些文件改了、哪些已暂存、当前在哪个分支。`,
  },
  {
    match: /HEAD|detached/i,
    answer: `HEAD 指向你当前所在的位置：通常是某个分支的最新提交。
$ git status
$ git log --oneline -3
如果提示 detached HEAD，说明 HEAD 直接指向了某个提交而不是分支，切回分支即可：
$ git switch main`,
  },
];

const genericAnswer = `这个问题可以拆成"看状态 → 暂存 → 提交"三步来排查：
$ git status
$ git add .
$ git commit -m "说明这次改了什么"
你也可以换个更具体的问法，比如提交、分支、合并、回退、远程或 stash。`;

export function answerLocally(question: string) {
  const hit = answers.find((item) => item.match.test(question));
  return hit?.answer ?? genericAnswer;
}
