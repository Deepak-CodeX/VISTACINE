#!/usr/bin/env node
import {
  assertValidRepoAndOrigin,
  getRemoteBranchSha,
  runGit,
} from "./lib.mjs";

try {
  const ctx = assertValidRepoAndOrigin();

  if (ctx.isDirty) {
    console.error(
      "SYNC REFUSED: Working tree has uncommitted changes. Run tests, inspect diff, and commit before syncing."
    );
    process.exit(1);
  }

  console.log(`Fetching origin updates before syncing '${ctx.branch}'...`);
  runGit(["fetch", "origin", "--prune"], { network: true });

  const remoteBefore = getRemoteBranchSha(ctx.branch);
  if (remoteBefore) {
    const counts = runGit([
      "rev-list",
      "--left-right",
      "--count",
      `HEAD...origin/${ctx.branch}`,
    ]).stdout;
    const [aheadStr = "0", behindStr = "0"] = counts.split(/\s+/);
    const ahead = Number.parseInt(aheadStr, 10) || 0;
    const behind = Number.parseInt(behindStr, 10) || 0;

    if (behind > 0) {
      console.error(
        `SYNC REFUSED: '${ctx.branch}' is behind/diverged from origin/${ctx.branch} (+${ahead}/-${behind}). Integrate remote commits first without force-push.`
      );
      process.exit(1);
    }

    if (ahead === 0 && remoteBefore === ctx.localHead) {
      console.log(
        `Branch '${ctx.branch}' is already synchronized at ${ctx.localHead}.`
      );
      process.exit(0);
    }
  }

  console.log(`Pushing '${ctx.branch}' -> origin/${ctx.branch}...`);
  runGit(["push", "-u", "origin", ctx.branch], { network: true });

  const remoteAfter = getRemoteBranchSha(ctx.branch);
  if (!remoteAfter || remoteAfter !== ctx.localHead) {
    console.error(
      `PUSH VERIFICATION FAILED: local=${ctx.localHead}, remote=${remoteAfter ?? "(missing)"}`
    );
    process.exit(1);
  }

  console.log(
    `SYNC VERIFIED: origin/${ctx.branch} matches local HEAD (${ctx.localHead}).`
  );
} catch (err) {
  console.error(`SYNC FAILED: ${err.message}`);
  process.exit(1);
}
