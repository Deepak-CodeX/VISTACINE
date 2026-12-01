#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const steps = [
  {
    name: "Workspace Typecheck",
    command: "npm run typecheck",
    shell: true,
  },
  {
    name: "Workspace Lint",
    command: "npm run lint",
    shell: true,
  },
  {
    name: "JS/TS Unit Tests (Vitest)",
    command: "npm run test:js",
    shell: true,
  },
  {
    name: "Next.js Production Build",
    command: "npm run build",
    shell: true,
  },
  {
    name: "Python Lint (Ruff)",
    cmd: "uv",
    args: ["run", "--directory", "apps/api", "ruff", "check", "app", "tests"],
    shell: false,
  },
  {
    name: "Python Backend Tests (pytest)",
    cmd: "uv",
    args: ["run", "--directory", "apps/api", "pytest"],
    shell: false,
  },
];

for (const step of steps) {
  console.log(`\n==> [${step.name}]`);
  const result = step.shell
    ? spawnSync(step.command, { stdio: "inherit", shell: true })
    : spawnSync(step.cmd, step.args, { stdio: "inherit", shell: false });

  if (result.status !== 0) {
    console.error(`\nFAILED: ${step.name} (exit code ${result.status ?? 1})`);
    process.exit(result.status ?? 1);
  }
}

console.log("\nAll VISTACINÉ Phase 0 & Phase 1 verification checks passed.");
