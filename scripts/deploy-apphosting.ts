import { existsSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

function getArgumentValue(flagName: string) {
  const match = process.argv.find((entry) => entry.startsWith(`${flagName}=`));
  return match ? match.slice(flagName.length + 1) : undefined;
}

function getFirebaseBinaryPath() {
  const binaryName = process.platform === "win32" ? "firebase.cmd" : "firebase";
  return path.join(process.cwd(), "node_modules", ".bin", binaryName);
}

function main() {
  const firebaseBinaryPath = getFirebaseBinaryPath();

  if (!existsSync(firebaseBinaryPath)) {
    throw new Error(
      "Firebase CLI is not installed locally. Run `npm install` before using deploy scripts.",
    );
  }

  const backendId =
    getArgumentValue("--backend") ||
    process.env.FIREBASE_APPHOSTING_BACKEND_ID?.trim() ||
    "";
  const gitBranch =
    getArgumentValue("--branch") ||
    process.env.FIREBASE_APPHOSTING_GIT_BRANCH?.trim() ||
    "";
  const gitCommit = getArgumentValue("--commit")?.trim() || "";

  if (backendId.length === 0) {
    throw new Error(
      "Missing App Hosting backend id. Set FIREBASE_APPHOSTING_BACKEND_ID in .env.local or pass --backend=your-backend-id.",
    );
  }

  if (gitBranch.length > 0 && gitCommit.length > 0) {
    throw new Error("Use either --branch or --commit, not both.");
  }

  const commandArgs = ["apphosting:rollouts:create", backendId];

  if (gitCommit.length > 0) {
    commandArgs.push("--git_commit", gitCommit);
  } else if (gitBranch.length > 0) {
    commandArgs.push("--git_branch", gitBranch);
  }

  console.log(
    `Creating Firebase App Hosting rollout for backend ${backendId}${gitCommit ? ` at commit ${gitCommit}` : gitBranch ? ` from branch ${gitBranch}` : ""}.`,
  );

  const result = spawnSync(firebaseBinaryPath, commandArgs, {
    cwd: process.cwd(),
    stdio: "inherit",
    shell: false,
  });

  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
  }
}

try {
  main();
} catch (error) {
  const message =
    error instanceof Error && error.message.length > 0
      ? error.message
      : "Unknown App Hosting deploy error.";
  console.error(message);
  process.exitCode = 1;
}
