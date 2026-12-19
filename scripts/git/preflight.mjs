#!/usr/bin/env node
import {
  assertValidRepoAndOrigin,
  getRemoteBranchSha,
  runGit,
} from "./lib.mjs";

const args = new Set(process.argv.slice(2));
const allowDirty = args.has("--allow-dirty");
const strictClean = args.has("--strict");

try {
  const ctx = assertValidRepoAndOrigin();
  runGit(["fetch", "origin", "--prune"], { network: true });

  const remoteBranchSha = getRemoteBranchSha(ctx.branch);
  const remoteMainSha = getRemoteBranchSha("main");

  let ahead = 0;
  let behind = 0;
  if (remoteBranchSha) {
    const counts = runGit([
      "rev-list",
      "--left-right",
      "--count",
      `HEAD...origin/${ctx.branch}`,
    ]).stdout;
    const [aheadStr = "0", behindStr = "0"] = counts.split(/\s+/);
    ahead = Number.parseInt(aheadStr, 10) || 0;
    behind = Number.parseInt(behindStr, 10) || 0;
  }

  console.log("=== VISTACINÉ Git Preflight ===");
  console.log(`Repository Root : ${ctx.repoRoot}`);
  console.log(`Origin Remote   : ${ctx.originUrl}`);
  console.log(`Active Branch   : ${ctx.branch}`);
  console.log(`Local HEAD      : ${ctx.localHead}`);
  console.log(`Remote Branch   : ${remoteBranchSha ?? "(not pushed yet)"}`);
  console.log(`Remote main     : ${remoteMainSha ?? "(missing)"}`);
  console.log(`Working Tree    : ${ctx.isDirty ? "DIRTY" : "CLEAN"}`);
  console.log(`Ahead / Behind  : +${ahead} / -${behind}`);

  if (behind > 0 && ahead > 0) {
    console.error(
      `ERROR: Branch '${ctx.branch}' has diverged (+${ahead}/-${behind}) from origin/${ctx.branch}. Reconcile safely without force-pushing.`
    );
    process.exit(1);
  }

  if (behind > 0) {
    console.error(
      `ERROR: Branch '${ctx.branch}' is behind origin/${ctx.branch} by ${behind} commit(s). Pull or fast-forward before pushing.`
    );
    process.exit(1);
  }

  if (ctx.isDirty && !allowDirty) {
    console.error(
      "ERROR: Working tree has uncommitted changes. Stage & commit intended work (or pass --allow-dirty for read-only inspection)."
    );
    process.exit(1);
  }

  if (strictClean && (!remoteBranchSha || ahead > 0)) {
    console.error(
      `ERROR: Local branch '${ctx.branch}' has unpushed commit(s) (ahead=${ahead}).`
    );
    process.exit(1);
  }

  console.log("Preflight status: OK");
} catch (err) {
  console.error(`PREFLIGHT FAILED: ${err.message}`);
  process.exit(1);
}
