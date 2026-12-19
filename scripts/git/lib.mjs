import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const EXPECTED_ORIGIN_URL =
  "https://github.com/Deepak-CodeX/VISTACINE.git";

const FORBIDDEN_SECRET_PATTERNS = [
  /^\.env(?:\..+)?$/i,
  /\.pem$/i,
  /\.key$/i,
  /^id_rsa$/i,
];

export function isAllowedEnvTemplate(relPath) {
  return path.posix.basename(relPath.replaceAll("\\", "/")) === ".env.example";
}

export function findUnsafeWorkingTreeFiles(porcelainOutput) {
  const unsafe = [];
  for (const rawLine of porcelainOutput.split(/\r?\n/)) {
    if (!rawLine.trim()) continue;
    const entry = rawLine.slice(3).trim();
    const filePath = entry.includes(" -> ") ? entry.split(" -> ").pop() : entry;
    if (!filePath || isAllowedEnvTemplate(filePath)) continue;
    const base = path.posix.basename(filePath.replaceAll("\\", "/"));
    if (FORBIDDEN_SECRET_PATTERNS.some((re) => re.test(base))) {
      unsafe.push(filePath);
    }
  }
  return unsafe;
}

export function runGit(args, { network = false, allowFail = false, cwd } = {}) {
  const prefix =
    network && process.platform === "win32"
      ? ["-c", "http.sslBackend=openssl"]
      : [];
  const res = spawnSync("git", [...prefix, ...args], {
    cwd: cwd ?? process.cwd(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (!allowFail && res.status !== 0) {
    const errText = (res.stderr || res.stdout || "").trim();
    throw new Error(
      `git ${args.join(" ")} failed (exit ${res.status ?? 1}): ${errText}`
    );
  }
  return {
    status: res.status ?? 1,
    stdout: (res.stdout ?? "").trim(),
    stderr: (res.stderr ?? "").trim(),
  };
}

export function assertValidRepoAndOrigin() {
  const top = runGit(["rev-parse", "--show-toplevel"]).stdout;
  const normalizedTop = fs.realpathSync(top);
  const normalizedCwd = fs.realpathSync(process.cwd());
  if (!normalizedCwd.startsWith(normalizedTop)) {
    throw new Error(
      `Current directory (${normalizedCwd}) is outside repository root (${normalizedTop}).`
    );
  }

  const originUrl = runGit(["remote", "get-url", "origin"]).stdout;
  if (originUrl !== EXPECTED_ORIGIN_URL) {
    throw new Error(
      `Unexpected origin URL '${originUrl}'. Expected '${EXPECTED_ORIGIN_URL}'.`
    );
  }

  const branch = runGit(["branch", "--show-current"]).stdout;
  if (!branch) {
    throw new Error(
      "Repository is in detached HEAD state. Checkout a named branch before syncing."
    );
  }

  const localHead = runGit(["rev-parse", "HEAD"]).stdout;
  const porcelain = runGit(["status", "--porcelain=v1"]).stdout;
  const unsafeFiles = findUnsafeWorkingTreeFiles(porcelain);
  if (unsafeFiles.length > 0) {
    throw new Error(
      `Sensitive files detected in working tree status: ${unsafeFiles.join(", ")}`
    );
  }

  return {
    repoRoot: normalizedTop,
    originUrl,
    branch,
    localHead,
    porcelain,
    isDirty: Boolean(porcelain),
  };
}

export function getRemoteBranchSha(branch) {
  const res = runGit(
    ["ls-remote", "--heads", "origin", `refs/heads/${branch}`],
    { network: true }
  );
  if (!res.stdout) return null;
  const [sha] = res.stdout.split(/\s+/);
  return sha || null;
}

export function getRemoteHeadRef() {
  const res = runGit(["ls-remote", "origin", "HEAD"], { network: true });
  if (!res.stdout) return null;
  const [sha] = res.stdout.split(/\s+/);
  return sha || null;
}
