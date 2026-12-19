#!/usr/bin/env node
import {
  assertValidRepoAndOrigin,
  getRemoteBranchSha,
  getRemoteHeadRef,
} from "./lib.mjs";

try {
  const ctx = assertValidRepoAndOrigin();
  const branchArgIndex = process.argv.indexOf("--branch");
  const targetBranch =
    branchArgIndex !== -1 && process.argv[branchArgIndex + 1]
      ? process.argv[branchArgIndex + 1]
      : ctx.branch;

  const expectedSha =
    targetBranch === ctx.branch
      ? ctx.localHead
      : getRemoteBranchSha(targetBranch);

  const remoteTargetSha = getRemoteBranchSha(targetBranch);
  const remoteMainSha = getRemoteBranchSha("main");
  const remoteOriginHead = getRemoteHeadRef();

  console.log("=== VISTACINÉ GitHub Remote Verification ===");
  console.log(`Target Branch       : ${targetBranch}`);
  console.log(`Local SHA           : ${targetBranch === ctx.branch ? ctx.localHead : "(non-active branch)"}`);
  console.log(`Remote Branch SHA   : ${remoteTargetSha ?? "(missing)"}`);
  console.log(`Remote main SHA     : ${remoteMainSha ?? "(missing)"}`);
  console.log(`Remote origin/HEAD  : ${remoteOriginHead ?? "(missing)"}`);

  if (!remoteTargetSha) {
    console.error(
      `ERROR: Remote branch 'origin/${targetBranch}' does not exist on GitHub.`
    );
    process.exit(1);
  }

  if (targetBranch === ctx.branch && remoteTargetSha !== ctx.localHead) {
    console.error(
      `ERROR: Remote SHA mismatch for '${targetBranch}': local=${ctx.localHead}, remote=${remoteTargetSha}`
    );
    process.exit(1);
  }

  if (expectedSha && remoteTargetSha !== expectedSha) {
    console.error(
      `ERROR: Remote SHA mismatch for '${targetBranch}'.`
    );
    process.exit(1);
  }

  console.log("Remote verification: MATCHED & CONFIRMED");
} catch (err) {
  console.error(`REMOTE VERIFICATION FAILED: ${err.message}`);
  process.exit(1);
}
