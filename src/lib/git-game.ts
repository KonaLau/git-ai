export type FileStatus = "M" | "A" | "D" | "?" | "ok";

export type RepoFile = {
  path: string;
  status: FileStatus;
  language?: string;
  content?: string;
};

export type RepoSnapshot = {
  head: string;
  working: number;
  staged: number;
  commits: number;
  ahead: number;
  behind?: number;
  branch?: string;
};

export type GameStep = {
  label: string;
  teaser: string;
  command: string;
  output: string;
  note: string;
  snapshot: RepoSnapshot;
};

export type GameCommand = {
  id: string;
  command: string;
  label: string;
  hint: string;
  danger?: boolean;
  kind?: "remote" | "folder" | "git-check";
};

export type GameLevel = {
  id: string;
  chapter: string;
  title: string;
  subtitle: string;
  scene: string;
  goal: string;
  branch: string;
  files: RepoFile[];
  initial: RepoSnapshot;
  steps: GameStep[];
  success: string;
  commands: GameCommand[];
  real?: boolean;
};

const readme = `# 我的博客

一个用来记录微小进步的小站。
`;

const homePage = `export default function Page() {
  return (
    <main className="min-h-screen">
      <h1>Hello, Git!</h1>
    </main>
  );
}
`;

const notes = `---
title: 今天的笔记
---

今天学会了把改动装进暂存区。
`;

export const levels: GameLevel[] = [
  {
    id: "install-git",
    chapter: "准备营地",
    title: "从零搭好第一个仓库",
    subtitle: "检测 Git · 自己建目录 · 接上远程",
    scene:
      "先用 git --version 确认终端认识 Git；没装也不慌，按提示执行安装命令。然后自己新建一个项目目录，在下方工作区打开它，初始化仓库，最后照示例关联一个远程仓库。",
    goal:
      "检测 Git 版本，自己创建并打开项目目录，完成 git init，再用示例地址关联 origin 并确认结果。",
    branch: "setup",
    files: [],
    initial: {
      head: "—",
      working: 0,
      staged: 0,
      commits: 0,
      ahead: 0,
      branch: "setup",
    },
    real: true,
    steps: [
      {
        label: "检测 Git",
        teaser: "真实执行 git --version",
        command: "git --version",
        output: "",
        note: "没检测到 Git 时，关卡里会直接给出 Windows、macOS、Linux 的安装命令。",
        snapshot: {
          head: "—",
          working: 0,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "setup",
        },
      },
      {
        label: "自己建目录并打开",
        teaser: "用文件管理器或终端新建，再打开",
        command: "新建项目目录",
        output: "项目目录已打开",
        note: "Git Quest 不会替你创建目录。建好后填绝对路径，点“打开这个目录”会自动过关。",
        snapshot: {
          head: "—",
          working: 0,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "setup",
        },
      },
      {
        label: "初始化仓库",
        teaser: "在工作区执行 git init",
        command: "git init",
        output: "Initialized empty Git repository",
        note: "目录变成仓库后，工作区会自动切换成真实编辑器。",
        snapshot: {
          head: "—",
          working: 0,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "setup",
        },
      },
      {
        label: "关联远程仓库",
        teaser: "点工作区上方“关联远程”，弹窗里有示例",
        command: "关联远程仓库",
        output: "origin 已关联",
        note: "示例：git@github.com:your-name/my-blog.git。先在 GitHub 建空仓库，再复制地址。",
        snapshot: {
          head: "—",
          working: 0,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "setup",
        },
      },
      {
        label: "确认远程地址",
        teaser: "git remote -v 查看 origin",
        command: "git remote -v",
        output:
          "origin  git@github.com:your-name/my-blog.git (fetch)\norigin  git@github.com:your-name/my-blog.git (push)",
        note: "看到 fetch 和 push 两行，就说明本地仓库已经接上远程了。",
        snapshot: {
          head: "—",
          working: 0,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "setup",
        },
      },
    ],
    success: "第一个真实仓库已经就位。下一关，让 Git 记住你是谁。",
    commands: [
      {
        id: "version",
        command: "git --version",
        label: "检测 Git",
        hint: "点这张卡会真实执行 git --version；没安装会显示安装命令。",
        kind: "git-check",
      },
      {
        id: "folder",
        command: "新建项目目录",
        label: "建目录",
        hint: "先在文件管理器或终端自己建目录，再在下方工作区打开。",
        kind: "folder",
      },
      {
        id: "init",
        command: "git init",
        label: "初始化仓库",
        hint: "先自己建目录并在下方工作区打开。",
      },
      {
        id: "remote",
        command: "关联远程仓库",
        label: "关联远程",
        hint: "先初始化仓库，再点工作区上方的“关联远程”。示例：git@github.com:your-name/my-blog.git。",
        kind: "remote",
      },
      {
        id: "remote-check",
        command: "git remote -v",
        label: "确认远程",
        hint: "先关联 origin；弹窗里有 SSH 和 HTTPS 两个示例。",
      },
    ],
  },
  {
    id: "config-identity",
    chapter: "身份登记",
    title: "报上名来",
    subtitle: "让每一次提交都有作者",
    scene:
      "Git 会把作者信息写进每一条提交。先配置全局用户名和邮箱，以后在哪个仓库提交都不会忘记署名。",
    goal: "配置 user.name 和 user.email，再用 --list 检查结果。",
    branch: "setup",
    files: [
      {
        path: ".gitconfig",
        status: "A",
        language: "ini",
        content: `[user]
  name = Kona
  email = kona@example.com

[init]
  defaultBranch = main
`,
      },
      {
        path: "README.md",
        status: "ok",
        language: "markdown",
        content:
          "# Git Quest\n\n工具已安装，接下来登记身份，准备开始版本控制。\n",
      },
    ],
    initial: {
      head: "—",
      working: 1,
      staged: 0,
      commits: 0,
      ahead: 0,
      branch: "setup",
    },
    steps: [
      {
        label: "写上名字",
        teaser: "配置全局 user.name",
        command: 'git config --global user.name "Kona"',
        output: "",
        note: "没有输出就是好消息，配置已经写进 .gitconfig。",
        snapshot: {
          head: "—",
          working: 1,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "setup",
        },
      },
      {
        label: "写上邮箱",
        teaser: "配置全局 user.email",
        command: 'git config --global user.email "kona@example.com"',
        output: "",
        note: "名字和邮箱都齐了，之后每条提交都会带上署名。",
        snapshot: {
          head: "—",
          working: 1,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "setup",
        },
      },
      {
        label: "检查配置",
        teaser: "用列表确认两项都在",
        command: "git config --global --list",
        output:
          "user.name=Kona\nuser.email=kona@example.com\ninit.defaultbranch=main",
        note: "看到名字和邮箱，身份登记就完成了。",
        snapshot: {
          head: "—",
          working: 1,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "setup",
        },
      },
    ],
    success: "身份登记完成。下一关，在真实仓库里留下第一条提交。",
    commands: [
      {
        id: "name",
        command: 'git config --global user.name "Kona"',
        label: "写上名字",
        hint: "先配置 user.name，再配置邮箱。",
      },
      {
        id: "email",
        command: 'git config --global user.email "kona@example.com"',
        label: "写上邮箱",
        hint: "名字还没配置好；先完成 user.name。",
      },
      {
        id: "list",
        command: "git config --global --list",
        label: "检查配置",
        hint: "先把名字和邮箱都配置好，再检查列表。",
      },
      {
        id: "status",
        command: "git status",
        label: "看看现场",
        hint: "这里还没有仓库；先完成身份配置。",
      },
      {
        id: "init",
        command: "git init",
        label: "初始化仓库",
        hint: "先把身份配置好，下一关再初始化仓库。",
      },
    ],
  },
  {
    id: "init-repo",
    chapter: "新手村",
    title: "点亮第一个仓库",
    subtitle: "init → status → add → commit",
    scene:
      "你有一个博客项目，但 Git 还没开始记录它。现在初始化仓库，把文件暂存，再留下第一条提交。",
    goal: "初始化仓库，看看状态，把文件放进暂存区并完成第一次提交。",
    branch: "setup",
    files: [
      {
        path: "README.md",
        status: "?",
        language: "markdown",
        content: readme,
      },
      {
        path: "src/app/page.tsx",
        status: "?",
        language: "tsx",
        content: homePage,
      },
      {
        path: "public/grain.svg",
        status: "?",
        language: "xml",
        content: `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8">
  <circle cx="1" cy="1" r="1" fill="#3c3c3c" opacity=".08" />
</svg>
`,
      },
    ],
    initial: {
      head: "—",
      working: 3,
      staged: 0,
      commits: 0,
      ahead: 0,
      branch: "setup",
    },
    steps: [
      {
        label: "初始化仓库",
        teaser: "让当前文件夹拥有 .git",
        command: "git init",
        output:
          "Initialized empty Git repository in D:/blog/.git/\nSwitched to branch 'main'",
        note: "从这一刻开始，这个文件夹会记录每一次变化。",
        snapshot: {
          head: "—",
          working: 3,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "main",
        },
      },
      {
        label: "看看现场",
        teaser: "确认哪些文件还没被跟踪",
        command: "git status",
        output:
          "On branch main\n\nNo commits yet\n\nUntracked files:\n  README.md\n  src/app/page.tsx\n  public/grain.svg",
        note: "三个文件都还是未跟踪状态，先挑进暂存区。",
        snapshot: {
          head: "—",
          working: 3,
          staged: 0,
          commits: 0,
          ahead: 0,
          branch: "main",
        },
      },
      {
        label: "放进篮子",
        teaser: "把三个文件都暂存",
        command: "git add .",
        output: "3 files staged",
        note: "暂存区准备好了，可以写提交信息了。",
        snapshot: {
          head: "—",
          working: 0,
          staged: 3,
          commits: 0,
          ahead: 0,
          branch: "main",
        },
      },
      {
        label: "第一次提交",
        teaser: "给仓库留下第一条记录",
        command: 'git commit -m "chore: initialize repository"',
        output:
          "[main 1a2b3c4] chore: initialize repository\n 3 files changed, 24 insertions(+)",
        note: "时间线有第一条记录了。你完成了 init → add → commit。",
        snapshot: {
          head: "1a2b3c4",
          working: 0,
          staged: 0,
          commits: 1,
          ahead: 0,
          branch: "main",
        },
      },
    ],
    success: "仓库点亮成功。下一关，进入每天都会用到的提交流程。",
    commands: [
      {
        id: "init",
        command: "git init",
        label: "初始化仓库",
        hint: "先让当前文件夹变成 Git 仓库。",
      },
      {
        id: "status",
        command: "git status",
        label: "看看现场",
        hint: "先初始化仓库，再查看状态。",
      },
      {
        id: "add",
        command: "git add .",
        label: "放进篮子",
        hint: "先看看哪些文件未跟踪，再把它们加进暂存区。",
      },
      {
        id: "commit",
        command: 'git commit -m "chore: initialize repository"',
        label: "第一次提交",
        hint: "暂存区还是空的，先 git add。",
      },
      {
        id: "push",
        command: "git push",
        label: "发到云端",
        hint: "还没有远端，先把第一条提交留在本地。",
      },
      {
        id: "reset-hard",
        command: "git reset --hard",
        label: "一键清空（危险）",
        hint: "新仓库还没建好，不需要硬回退。",
        danger: true,
      },
    ],
  },
  {
    id: "daily-loop",
    chapter: "日常循环",
    title: "留下第一个脚印",
    subtitle: "把三处小改动装进一次提交",
    scene:
      "你刚整理好博客首页：换了配色、补了一段笔记、加了一张小图。现在让 Git 记住这次进步。",
    goal: "看看现场，把三处改动暂存，再写一句清楚的提交信息。",
    branch: "main",
    files: [
      {
        path: "src/app/page.tsx",
        status: "M",
        language: "tsx",
        content: homePage,
      },
      {
        path: "src/content/notes.mdx",
        status: "M",
        language: "mdx",
        content: notes,
      },
      {
        path: "public/grain.svg",
        status: "A",
        language: "xml",
        content: `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8">
  <circle cx="1" cy="1" r="1" fill="#58cc02" opacity=".12" />
</svg>
`,
      },
      {
        path: "README.md",
        status: "ok",
        language: "markdown",
        content: readme,
      },
    ],
    initial: {
      head: "c98e120",
      working: 3,
      staged: 0,
      commits: 125,
      ahead: 0,
      branch: "main",
    },
    steps: [
      {
        label: "看看现场",
        teaser: "先知道哪些文件动了",
        command: "git status",
        output:
          "On branch main\nChanges not staged for commit:\n  modified: src/app/page.tsx\n  modified: src/content/notes.mdx\nUntracked files:\n  public/grain.svg",
        note: "心里有数了，再决定下一步。",
        snapshot: {
          head: "c98e120",
          working: 3,
          staged: 0,
          commits: 125,
          ahead: 0,
          branch: "main",
        },
      },
      {
        label: "把改动放进篮子",
        teaser: "挑出这次要一起提交的改动",
        command: "git add .",
        output: "3 files staged",
        note: "现在它们都在暂存区等你。",
        snapshot: {
          head: "c98e120",
          working: 0,
          staged: 3,
          commits: 125,
          ahead: 0,
          branch: "main",
        },
      },
      {
        label: "写一句提交",
        teaser: "给这次进步留个路标",
        command: 'git commit -m "feat: first little step"',
        output:
          "[main 8ad14c2] feat: first little step\n 3 files changed",
        note: "这一步已经被时间记住了。",
        snapshot: {
          head: "8ad14c2",
          working: 0,
          staged: 0,
          commits: 126,
          ahead: 1,
          branch: "main",
        },
      },
    ],
    success: "第一枚脚印已经留下。你刚刚完成了一次完整的 add → commit。",
    commands: [
      {
        id: "status",
        command: "git status",
        label: "看看现场",
        hint: "先看看哪些文件动了，再决定下一步。",
      },
      {
        id: "add",
        command: "git add .",
        label: "把改动放进篮子",
        hint: "篮子还没准备好；先看看现场。",
      },
      {
        id: "commit",
        command: 'git commit -m "feat: first little step"',
        label: "写一句话",
        hint: "暂存区还是空的，commit 会空手而归。",
      },
      {
        id: "log",
        command: "git log --oneline -3",
        label: "回看历史",
        hint: "先完成这次提交，再回看历史。",
      },
      {
        id: "push",
        command: "git push",
        label: "发到云端",
        hint: "还没有本地提交可以推，先把这次改动记录下来。",
      },
      {
        id: "reset-hard",
        command: "git reset --hard",
        label: "一键清空（危险）",
        hint: "太狠了，会把改动一起抹掉。新手村不需要这个。",
        danger: true,
      },
    ],
  },
  {
    id: "soft-rewind",
    chapter: "时间回廊",
    title: "把后悔变成软回退",
    subtitle: "撤销最近的提交，但保留改动",
    scene:
      "提交完才发现漏了一个文件。别慌，也不用把写好的内容全部重来。软回退只拆提交，不动文件。",
    goal: "翻翻最近的历史，软回退那次提交，把漏掉的文件补上，再完整提交一次。",
    branch: "main",
    files: [
      {
        path: "src/content/notes.mdx",
        status: "M",
        language: "mdx",
        content: notes,
      },
      {
        path: "src/content/reading-list.mdx",
        status: "?",
        language: "mdx",
        content: `# 阅读清单

- 《Pro Git》第 1 章
- 《Pro Git》第 2 章
`,
      },
      {
        path: "src/app/page.tsx",
        status: "ok",
        language: "tsx",
        content: homePage,
      },
    ],
    initial: {
      head: "8ad14c2",
      working: 0,
      staged: 0,
      commits: 126,
      ahead: 0,
      branch: "main",
    },
    steps: [
      {
        label: "翻翻时间线",
        teaser: "确认要退的是哪一条提交",
        command: "git log --oneline -3",
        output:
          "8ad14c2 feat: first little step\nc98e120 style: soften the hero\n0f2be71 docs: first draft",
        note: "很好，目标就是最近这一条。",
        snapshot: {
          head: "8ad14c2",
          working: 0,
          staged: 0,
          commits: 126,
          ahead: 0,
          branch: "main",
        },
      },
      {
        label: "软回退一步",
        teaser: "把提交拆掉，但别碰文件",
        command: "git reset --soft HEAD~1",
        output: "HEAD is now at c98e120 style: soften the hero",
        note: "提交拆掉了，改动还在暂存区。",
        snapshot: {
          head: "c98e120",
          working: 1,
          staged: 3,
          commits: 125,
          ahead: 0,
          branch: "main",
        },
      },
      {
        label: "检查现场",
        teaser: "确认改动和漏掉的文件都还在",
        command: "git status",
        output:
          "On branch main\nChanges to be committed:\n  modified: src/app/page.tsx\n  modified: src/content/notes.mdx\n  new file: public/grain.svg\nUntracked files:\n  src/content/reading-list.mdx",
        note: "看，漏掉的文件也还在。补上就好。",
        snapshot: {
          head: "c98e120",
          working: 1,
          staged: 3,
          commits: 125,
          ahead: 0,
          branch: "main",
        },
      },
      {
        label: "补进篮子",
        teaser: "把漏掉的文件也暂存起来",
        command: "git add src/content/reading-list.mdx",
        output: "1 file staged",
        note: "这次一件都没落下。",
        snapshot: {
          head: "c98e120",
          working: 0,
          staged: 4,
          commits: 125,
          ahead: 0,
          branch: "main",
        },
      },
      {
        label: "补齐提交",
        teaser: "重新写一句完整的提交信息",
        command: 'git commit -m "feat: first little step (complete)"',
        output:
          "[main 3f91ac0] feat: first little step (complete)\n 4 files changed",
        note: "这次完整了，软回退没有弄丢任何东西。",
        snapshot: {
          head: "3f91ac0",
          working: 0,
          staged: 0,
          commits: 126,
          ahead: 1,
          branch: "main",
        },
      },
    ],
    success: "你学会了软回退：像倒带，但没有把带子扯断。",
    commands: [
      {
        id: "log",
        command: "git log --oneline -3",
        label: "翻翻时间线",
        hint: "先确认要退的是哪一条提交。",
      },
      {
        id: "reset-soft",
        command: "git reset --soft HEAD~1",
        label: "软回退一步",
        hint: "这一步之前，先翻翻历史。",
      },
      {
        id: "status",
        command: "git status",
        label: "检查现场",
        hint: "软回退之后再检查，改动应该还在。",
      },
      {
        id: "add-file",
        command: "git add src/content/reading-list.mdx",
        label: "补进篮子",
        hint: "先 status 找到漏掉的文件，再把它补进篮子。",
      },
      {
        id: "commit",
        command: 'git commit -m "feat: first little step (complete)"',
        label: "补齐提交",
        hint: "先把漏掉的文件加进暂存区，再提交。",
      },
      {
        id: "push",
        command: "git push",
        label: "发到云端",
        hint: "等这次提交补完整再推。",
      },
      {
        id: "reset-hard",
        command: "git reset --hard",
        label: "硬回退（危险）",
        hint: "不要用 --hard，它会把改动也抹掉。",
        danger: true,
      },
    ],
  },
  {
    id: "cloud-harbor",
    chapter: "云端港口",
    title: "把提交送到云端",
    subtitle: "同步远端，再安全推送",
    scene:
      "远端多了两条队友的提交，你的提交还在本地排队。包裹已经打包好，准备出海。",
    goal: "确认远端地址，把本地接到最新主线，再把你的提交安全推送。",
    branch: "main",
    files: [
      {
        path: "README.md",
        status: "ok",
        language: "markdown",
        content: readme,
      },
      {
        path: "src/app/page.tsx",
        status: "ok",
        language: "tsx",
        content: homePage,
      },
      {
        path: "src/content/notes.mdx",
        status: "ok",
        language: "mdx",
        content: notes,
      },
    ],
    initial: {
      head: "3f91ac0",
      working: 0,
      staged: 0,
      commits: 126,
      ahead: 1,
      behind: 2,
      branch: "main",
    },
    steps: [
      {
        label: "挂上远端",
        teaser: "把本地仓库和 GitHub 连起来",
        command: "git remote add origin git@github.com:you/git-ai.git",
        output: "",
        note: "origin 是给远端地址起的默认名字，之后就能用它推送。",
        snapshot: {
          head: "3f91ac0",
          working: 0,
          staged: 0,
          commits: 126,
          ahead: 1,
          behind: 2,
          branch: "main",
        },
      },
      {
        label: "确认目的地",
        teaser: "看看 origin 到底指向哪里",
        command: "git remote -v",
        output:
          "origin  git@github.com:you/git-ai.git (fetch)\norigin  git@github.com:you/git-ai.git (push)",
        note: "目的地确认，包裹准备出海。",
        snapshot: {
          head: "3f91ac0",
          working: 0,
          staged: 0,
          commits: 126,
          ahead: 1,
          behind: 2,
          branch: "main",
        },
      },
      {
        label: "接上远端",
        teaser: "把队友的提交接进来，保持直线",
        command: "git pull --rebase origin main",
        output: "Successfully rebased and updated refs/heads/main.",
        note: "你的提交已经接到队友后面，历史保持一条直线。",
        snapshot: {
          head: "3f91ac0",
          working: 0,
          staged: 0,
          commits: 128,
          ahead: 1,
          behind: 0,
          branch: "main",
        },
      },
      {
        label: "推送包裹",
        teaser: "把你的提交送到 origin/main",
        command: "git push -u origin main",
        output:
          "Enumerating objects: 7, done.\nTo github.com:you/git-ai.git\n   9f3a1b2..3f91ac0  main -> main\nbranch 'main' set up to track 'origin/main'.",
        note: "送达。云端和本地终于站在同一条线上了。",
        snapshot: {
          head: "3f91ac0",
          working: 0,
          staged: 0,
          commits: 128,
          ahead: 0,
          behind: 0,
          branch: "main",
        },
      },
    ],
    success: "云端港口打卡成功。你的提交已经抵达 origin/main。",
    commands: [
      {
        id: "add-remote",
        command: "git remote add origin git@github.com:you/git-ai.git",
        label: "挂上远端",
        hint: "先把 origin 绑定到 GitHub 仓库。",
      },
      {
        id: "remote",
        command: "git remote -v",
        label: "确认目的地",
        hint: "先绑定 origin，再检查它指向哪里。",
      },
      {
        id: "pull",
        command: "git pull --rebase origin main",
        label: "接上远端",
        hint: "确认远端地址后，先把队友的提交接进来。",
      },
      {
        id: "push",
        command: "git push -u origin main",
        label: "推送包裹",
        hint: "本地还落后远端，先 pull --rebase origin main。",
      },
      {
        id: "fetch",
        command: "git fetch origin",
        label: "只看一眼远端",
        hint: "fetch 只是取回来看看，还差合并这一步。",
      },
      {
        id: "force",
        command: "git push --force",
        label: "强制推送（危险）",
        hint: "不要 force，队友的提交会被你盖掉。",
        danger: true,
      },
    ],
  },
  {
    id: "branch-forest",
    chapter: "分支森林",
    title: "开一条安全的小路",
    subtitle: "新建分支，写完再合回 main",
    scene:
      "你想尝试新的阅读笔记，又不想打扰主线。开一条 feature 分支，写完、提交，再合回 main。",
    goal: "新建分支，提交笔记，切回 main，再合并分支。",
    branch: "main",
    files: [
      {
        path: "src/content/notes.mdx",
        status: "M",
        language: "mdx",
        content: notes,
      },
      {
        path: "src/content/reading-list.mdx",
        status: "?",
        language: "mdx",
        content: `# 阅读清单

- 《Pro Git》第 1 章
- 《Pro Git》第 2 章
- 《Pro Git》第 3 章
`,
      },
      {
        path: "src/app/page.tsx",
        status: "ok",
        language: "tsx",
        content: homePage,
      },
    ],
    initial: {
      head: "3f91ac0",
      working: 1,
      staged: 0,
      commits: 128,
      ahead: 0,
      behind: 0,
      branch: "main",
    },
    steps: [
      {
        label: "开一条分支",
        teaser: "新建并切换到 feature/notes",
        command: "git switch -c feature/notes",
        output: "Switched to a new branch 'feature/notes'",
        note: "现在你在自己的小路上，随便折腾都不影响 main。",
        snapshot: {
          head: "3f91ac0",
          working: 1,
          staged: 0,
          commits: 128,
          ahead: 0,
          behind: 0,
          branch: "feature/notes",
        },
      },
      {
        label: "暂存笔记",
        teaser: "把新的阅读清单放进篮子",
        command: "git add src/content/notes.mdx",
        output: "1 file staged",
        note: "改动已经上篮，准备在分支上提交。",
        snapshot: {
          head: "3f91ac0",
          working: 0,
          staged: 1,
          commits: 128,
          ahead: 0,
          behind: 0,
          branch: "feature/notes",
        },
      },
      {
        label: "在分支上提交",
        teaser: "留下这次尝试的路标",
        command: 'git commit -m "feat: add reading notes"',
        output:
          "[feature/notes e71c9a4] feat: add reading notes\n 1 file changed",
        note: "提交只在 feature/notes 上，main 还保持原样。",
        snapshot: {
          head: "e71c9a4",
          working: 0,
          staged: 0,
          commits: 129,
          ahead: 1,
          behind: 0,
          branch: "feature/notes",
        },
      },
      {
        label: "切回主线",
        teaser: "回到 main 准备合并",
        command: "git switch main",
        output:
          "Switched to branch 'main'\nYour branch is up to date with 'origin/main'.",
        note: "注意：编辑器里的文件会回到 main 的版本。",
        snapshot: {
          head: "3f91ac0",
          working: 0,
          staged: 0,
          commits: 128,
          ahead: 0,
          behind: 0,
          branch: "main",
        },
      },
      {
        label: "合并回来",
        teaser: "把分支成果接进 main",
        command: "git merge feature/notes",
        output:
          "Updating 3f91ac0..e71c9a4\nFast-forward\n 1 file changed, 3 insertions(+)",
        note: "合作完成。分支可以留着，也可以之后删掉。",
        snapshot: {
          head: "e71c9a4",
          working: 0,
          staged: 0,
          commits: 129,
          ahead: 1,
          behind: 0,
          branch: "main",
        },
      },
    ],
    success: "分支森林穿越成功。你已经会开分支、提交、切回并合并。",
    commands: [
      {
        id: "switch-new",
        command: "git switch -c feature/notes",
        label: "开一条分支",
        hint: "先用 switch -c 新建一条分支。",
      },
      {
        id: "add",
        command: "git add src/content/notes.mdx",
        label: "暂存笔记",
        hint: "先切到新分支，再暂存改动。",
      },
      {
        id: "commit",
        command: 'git commit -m "feat: add reading notes"',
        label: "在分支上提交",
        hint: "先把笔记加进暂存区，再提交。",
      },
      {
        id: "switch-main",
        command: "git switch main",
        label: "切回主线",
        hint: "先在新分支上完成提交，再切回 main。",
      },
      {
        id: "merge",
        command: "git merge feature/notes",
        label: "合并回来",
        hint: "先回到 main，再合并 feature/notes。",
      },
      {
        id: "push",
        command: "git push",
        label: "推送主线",
        hint: "合并完成后再推送 main。",
      },
      {
        id: "delete-branch",
        command: "git branch -D feature/notes",
        label: "删掉分支（危险）",
        hint: "刚合并完就删？先确认主线真的没问题。",
        danger: true,
      },
    ],
  },
  {
    id: "stash-drawer",
    chapter: "整理术",
    title: "把半成品收进抽屉",
    subtitle: "stash → 处理急事 → stash pop",
    scene:
      "笔记写到一半，突然要修一个紧急问题。用 stash 把半成品先收进抽屉，工作区立刻变干净。",
    goal: "查看改动，把半成品储藏起来，确认工作区干净，再把它取回来。",
    branch: "main",
    files: [
      {
        path: "src/content/draft.mdx",
        status: "M",
        language: "mdx",
        content: `# 草稿

写到一半，先去救火。
`,
      },
      {
        path: "src/app/page.tsx",
        status: "M",
        language: "tsx",
        content: homePage,
      },
      {
        path: "src/content/notes.mdx",
        status: "ok",
        language: "mdx",
        content: notes,
      },
    ],
    initial: {
      head: "e71c9a4",
      working: 2,
      staged: 0,
      commits: 129,
      ahead: 1,
      behind: 0,
      branch: "main",
    },
    steps: [
      {
        label: "看看手头",
        teaser: "确认哪些改动是半成品",
        command: "git status",
        output:
          "On branch main\nChanges not staged for commit:\n  modified: src/content/draft.mdx\n  modified: src/app/page.tsx",
        note: "两处改动都还没准备好提交。",
        snapshot: {
          head: "e71c9a4",
          working: 2,
          staged: 0,
          commits: 129,
          ahead: 1,
          behind: 0,
          branch: "main",
        },
      },
      {
        label: "收进抽屉",
        teaser: "把半成品暂存到 stash",
        command: "git stash",
        output:
          "Saved working directory and index state WIP on main: e71c9a4 feat: add reading notes",
        note: "工作区瞬间干净，半成品安全地躺在抽屉里。",
        snapshot: {
          head: "e71c9a4",
          working: 0,
          staged: 0,
          commits: 129,
          ahead: 1,
          behind: 0,
          branch: "main",
        },
      },
      {
        label: "确认干净",
        teaser: "检查工作区是否真的空了",
        command: "git status",
        output:
          "On branch main\nYour branch is ahead of 'origin/main' by 1 commit.\n\nnothing to commit, working tree clean",
        note: "现在可以去处理急事了。",
        snapshot: {
          head: "e71c9a4",
          working: 0,
          staged: 0,
          commits: 129,
          ahead: 1,
          behind: 0,
          branch: "main",
        },
      },
      {
        label: "取回半成品",
        teaser: "把抽屉里的改动放回来",
        command: "git stash pop",
        output:
          "On branch main\nChanges not staged for commit:\n  modified: src/content/draft.mdx\n  modified: src/app/page.tsx\nDropped refs/stash@{0}",
        note: "改动完好无损地回来了，继续写吧。",
        snapshot: {
          head: "e71c9a4",
          working: 2,
          staged: 0,
          commits: 129,
          ahead: 1,
          behind: 0,
          branch: "main",
        },
      },
    ],
    success: "抽屉打开又合上，改动完好无损。你已经掌握 stash 的基本节奏。",
    commands: [
      {
        id: "status",
        command: "git status",
        label: "看看手头",
        hint: "先确认有哪些半成品改动。",
      },
      {
        id: "stash",
        command: "git stash",
        label: "收进抽屉",
        hint: "查看改动之后，再用 stash 收起来。",
      },
      {
        id: "pop",
        command: "git stash pop",
        label: "取回半成品",
        hint: "先储藏，再把它取回来。",
      },
      {
        id: "add",
        command: "git add .",
        label: "全部暂存",
        hint: "这一关练的是储藏，不是提交；先 git stash。",
      },
      {
        id: "commit",
        command: 'git commit -m "wip"',
        label: "提交半成品",
        hint: "半成品还没写完，先收进 stash 而不是提交。",
      },
      {
        id: "reset-hard",
        command: "git reset --hard",
        label: "硬清空（危险）",
        hint: "别用 --hard，半成品会被直接抹掉。",
        danger: true,
      },
    ],
  },
];
