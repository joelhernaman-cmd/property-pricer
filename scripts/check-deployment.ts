import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

type FirebasercFile = {
  projects?: {
    default?: string;
  };
};

type FirebaseJsonFile = {
  firestore?: {
    rules?: string;
    indexes?: string;
  };
  functions?: Array<{
    source?: string;
    codebase?: string;
    predeploy?: string[];
  }>;
  hosting?: unknown;
};

type PackageJsonFile = {
  main?: string;
  scripts?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

function readJsonFile<T>(filePath: string) {
  return JSON.parse(readFileSync(filePath, "utf8")) as T;
}

function logPass(message: string) {
  console.log(`[pass] ${message}`);
}

function logInfo(message: string) {
  console.log(`[info] ${message}`);
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function main() {
  const root = process.cwd();
  const firebaseJsonPath = path.join(root, "firebase.json");
  const firebasercPath = path.join(root, ".firebaserc");
  const appHostingPath = path.join(root, "apphosting.yaml");
  const firestoreRulesPath = path.join(root, "firestore.rules");
  const firestoreIndexesPath = path.join(root, "firestore.indexes.json");
  const packageJsonPath = path.join(root, "package.json");
  const functionsPackageJsonPath = path.join(root, "functions", "package.json");

  assert(existsSync(firebaseJsonPath), "Missing firebase.json.");
  assert(existsSync(firebasercPath), "Missing .firebaserc.");
  assert(existsSync(appHostingPath), "Missing apphosting.yaml.");
  assert(existsSync(firestoreRulesPath), "Missing firestore.rules.");
  assert(existsSync(firestoreIndexesPath), "Missing firestore.indexes.json.");
  assert(existsSync(packageJsonPath), "Missing root package.json.");
  assert(
    existsSync(functionsPackageJsonPath),
    "Missing functions/package.json.",
  );

  const firebaseJson = readJsonFile<FirebaseJsonFile>(firebaseJsonPath);
  const firebaserc = readJsonFile<FirebasercFile>(firebasercPath);
  const rootPackageJson = readJsonFile<PackageJsonFile>(packageJsonPath);
  const functionsPackageJson = readJsonFile<PackageJsonFile>(
    functionsPackageJsonPath,
  );
  const appHostingContents = readFileSync(appHostingPath, "utf8");

  assert(
    firebaseJson.firestore?.rules === "firestore.rules",
    "firebase.json is not pointing Firestore rules at firestore.rules.",
  );
  assert(
    firebaseJson.firestore?.indexes === "firestore.indexes.json",
    "firebase.json is not pointing Firestore indexes at firestore.indexes.json.",
  );
  logPass("firebase.json points to the Firestore rules and indexes files.");

  assert(
    Array.isArray(firebaseJson.functions) && firebaseJson.functions.length > 0,
    "firebase.json does not declare a Functions codebase.",
  );
  assert(
    firebaseJson.functions?.[0]?.source === "functions",
    "firebase.json Functions source must be the functions directory.",
  );
  assert(
    firebaseJson.functions?.[0]?.predeploy?.some((command) =>
      command.includes("run build"),
    ),
    "firebase.json Functions config is missing the predeploy build step.",
  );
  logPass(
    "firebase.json includes the Functions codebase and predeploy build step.",
  );

  if ("hosting" in firebaseJson) {
    logInfo(
      "firebase.json has a classic Hosting block. This app is prepared for Firebase App Hosting instead.",
    );
  } else {
    logPass(
      "Classic Firebase Hosting config is intentionally absent. This repo is prepared for Firebase App Hosting via apphosting.yaml.",
    );
  }

  assert(
    typeof firebaserc.projects?.default === "string" &&
      firebaserc.projects.default.length > 0,
    ".firebaserc is missing a default Firebase project alias.",
  );
  logPass(
    `.firebaserc has a default Firebase project: ${firebaserc.projects?.default}.`,
  );

  JSON.parse(readFileSync(firestoreIndexesPath, "utf8"));
  readFileSync(firestoreRulesPath, "utf8");
  logPass("Firestore rules and indexes files are present and parse cleanly.");

  const requiredAppHostingVariables = [
    "PROPERTY_INGESTION_PROVIDER",
    "PROPERTY_INGESTION_FIRECRAWL_TIMEOUT_MS",
    "FIRECRAWL_API_KEY",
  ] as const;

  for (const variableName of requiredAppHostingVariables) {
    assert(
      appHostingContents.includes(`variable: ${variableName}`),
      `apphosting.yaml is missing the ${variableName} environment mapping.`,
    );
  }
  logPass("App Hosting env mappings include the ingestion provider settings.");

  assert(
    functionsPackageJson.main === "lib/index.js",
    "functions/package.json must set main to lib/index.js for Firebase deploys.",
  );
  assert(
    functionsPackageJson.scripts?.build,
    "functions/package.json is missing a build script.",
  );
  assert(
    functionsPackageJson.scripts?.deploy,
    "functions/package.json is missing a deploy script.",
  );
  logPass(
    "Functions package has a runtime entrypoint and deploy/build scripts.",
  );

  const requiredRootScripts = [
    "build",
    "deploy:firestore",
    "deploy:functions",
    "deploy:hosting:create",
    "deploy:hosting",
    "deploy:check",
  ] as const;

  for (const scriptName of requiredRootScripts) {
    assert(
      rootPackageJson.scripts?.[scriptName],
      `Root package.json is missing the ${scriptName} script.`,
    );
  }

  assert(
    rootPackageJson.devDependencies?.["firebase-tools"],
    "Root package.json is missing firebase-tools in devDependencies.",
  );
  logPass("Root package scripts and local Firebase CLI dependency are ready.");

  logPass("Deployment configuration check completed successfully.");
}

try {
  main();
} catch (error) {
  const message =
    error instanceof Error && error.message.length > 0
      ? error.message
      : "Unknown deployment configuration error.";
  console.error(`[fail] ${message}`);
  process.exitCode = 1;
}
