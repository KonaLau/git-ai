import {
  GITHUB_REPO,
  GitHubApiError,
  githubErrorResponse,
  githubFetch,
  parseRepo,
  resolveGitHubToken,
} from "@/lib/github";

type GitHubRepoResponse = {
  name: string;
  full_name: string;
  default_branch: string;
  private: boolean;
  html_url: string;
  description: string | null;
  owner: { login: string };
};

type GitHubTreeResponse = {
  tree: Array<{
    path: string;
    sha: string;
    size?: number;
    type: "blob" | "tree" | "commit";
  }>;
  truncated: boolean;
};

type GitHubBranch = { name: string };

async function loadRepoData(token: string | null, branch?: string) {
  const { owner, name } = parseRepo(GITHUB_REPO);
  const base = `/repos/${owner}/${name}`;
  const repo = await githubFetch<GitHubRepoResponse>(token, base);
  const selectedBranch = branch || repo.default_branch;

  const [tree, branches] = await Promise.all([
    githubFetch<GitHubTreeResponse>(
      token,
      `${base}/git/trees/${encodeURIComponent(selectedBranch)}?recursive=1`,
    ),
    githubFetch<GitHubBranch[]>(
      token,
      `${base}/branches?per_page=100`,
    ).catch(() => [] as GitHubBranch[]),
  ]);

  return {
    repo: {
      owner: repo.owner.login,
      name: repo.name,
      fullName: repo.full_name,
      defaultBranch: repo.default_branch,
      private: repo.private,
      htmlUrl: repo.html_url,
      description: repo.description,
    },
    branch: selectedBranch,
    branches:
      branches.length > 0
        ? branches.map((item) => item.name)
        : [repo.default_branch],
    files: tree.tree
      .filter((entry) => entry.type === "blob")
      .map((entry) => ({
        path: entry.path,
        sha: entry.sha,
        size: entry.size ?? 0,
      }))
      .sort((a, b) => a.path.localeCompare(b.path)),
    truncated: tree.truncated,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requestedBranch = url.searchParams.get("branch") ?? undefined;
  const { token } = resolveGitHubToken(request);

  try {
    try {
      const data = await loadRepoData(token, requestedBranch);
      return Response.json({ ...data, readOnly: !token });
    } catch (error) {
      if (
        token &&
        error instanceof GitHubApiError &&
        error.status === 401
      ) {
        const data = await loadRepoData(null, requestedBranch);
        return Response.json({ ...data, readOnly: true });
      }
      throw error;
    }
  } catch (error) {
    return githubErrorResponse(error);
  }
}
