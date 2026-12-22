import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_DIR = path.join(__dirname, "data");
const OUT_PATH = path.join(DATA_DIR, "github.json");

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
if (!token) {
  console.log("No GITHUB_TOKEN found; skipping GitHub API fetch (exit 0).");
  process.exit(0);
}

const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
const username = config.username;

if (!username) {
  console.error("Missing 'username' in profile/config.json.");
  process.exit(1);
}

const query = `
  query($login: String!) {
    user(login: $login) {
      login
      followers {
        totalCount
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: STARGAZERS, direction: DESC }) {
        totalCount
        nodes {
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      pullRequests {
        totalCount
      }
      issues {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": `${username}-profile-cards`,
  },
  body: JSON.stringify({ query, variables: { login: username } }),
});

if (!response.ok) {
  const text = await response.text();
  throw new Error(`GitHub GraphQL API failed (${response.status}): ${text}`);
}

const payload = await response.json();
if (payload.errors?.length) {
  throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
}

const user = payload.data?.user;
if (!user) {
  throw new Error(`GitHub user '${username}' not found.`);
}

const repos = user.repositories.nodes ?? [];
const stars = repos.reduce((sum, repo) => sum + (repo.stargazerCount ?? 0), 0);

const langMap = new Map();
for (const repo of repos) {
  for (const edge of repo.languages?.edges ?? []) {
    const name = edge.node?.name;
    const size = edge.size ?? 0;
    if (!name || size <= 0) continue;
    const prev = langMap.get(name) ?? { name, size: 0, color: edge.node.color || null };
    prev.size += size;
    if (!prev.color && edge.node.color) prev.color = edge.node.color;
    langMap.set(name, prev);
  }
}

const languages = [...langMap.values()].sort((a, b) => b.size - a.size);
const calendar = user.contributionsCollection.contributionCalendar;
const days = (calendar.weeks ?? []).flatMap((w) =>
  (w.contributionDays ?? []).map((d) => ({
    date: d.date,
    count: d.contributionCount,
    level: d.contributionLevel,
  }))
);

const output = {
  fetchedAt: new Date().toISOString(),
  source: "github",
  username: user.login,
  stats: {
    commits:
      (user.contributionsCollection.totalCommitContributions ?? 0) +
      (user.contributionsCollection.restrictedContributionsCount ?? 0),
    prs: user.pullRequests.totalCount ?? 0,
    issues: user.issues.totalCount ?? 0,
    stars,
    repos: user.repositories.totalCount ?? 0,
    followers: user.followers.totalCount ?? 0,
  },
  totalContributions: calendar.totalContributions ?? 0,
  weeks: (calendar.weeks ?? []).map((w) =>
    (w.contributionDays ?? []).map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: d.contributionLevel,
    }))
  ),
  days,
  languages,
};

await mkdir(DATA_DIR, { recursive: true });
await writeFile(OUT_PATH, JSON.stringify(output, null, 2) + "\n", "utf8");
console.log(`Saved GitHub data for ${user.login} to profile/data/github.json`);
