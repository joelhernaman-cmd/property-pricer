import { getFirebaseClientConfig } from "../lib/firebase/config";
import { userAllowlistCollection, weeksCollection } from "../lib/db/converters";
import {
  ensureScriptEnvLoaded,
  getScriptAdminAuth,
  getScriptAdminDb,
  getScriptProjectId,
} from "./shared/firebase-admin";

const REQUIRED_CLIENT_CONFIG_KEYS = [
  "apiKey",
  "authDomain",
  "projectId",
  "appId",
] as const;

function parseEmailList(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
}

function parseIngestionProviders(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
}

function logPass(message: string) {
  console.log(`[pass] ${message}`);
}

function logInfo(message: string) {
  console.log(`[info] ${message}`);
}

async function main() {
  ensureScriptEnvLoaded();

  const projectId = getScriptProjectId();

  if (projectId.length === 0) {
    throw new Error(
      "Missing Firebase project id. Set FIREBASE_ADMIN_PROJECT_ID or NEXT_PUBLIC_FIREBASE_PROJECT_ID in .env.local.",
    );
  }

  logPass(`Firebase project detected: ${projectId}.`);

  const firebaseClientConfig = getFirebaseClientConfig();
  const missingClientKeys = REQUIRED_CLIENT_CONFIG_KEYS.filter(
    (key) => firebaseClientConfig[key].trim().length === 0,
  );

  if (missingClientKeys.length > 0) {
    throw new Error(
      `Missing Firebase web config: ${missingClientKeys.join(", ")}.`,
    );
  }

  logPass("Firebase web app config is present for local sign-in.");

  const db = getScriptAdminDb("setup:check");
  const auth = getScriptAdminAuth("setup:check");

  await Promise.all([
    db.collection("_setupChecks").limit(1).get(),
    auth.listUsers(1),
  ]);

  logPass("Firebase Admin can reach Firestore and Firebase Auth.");

  const [allowlistSnapshot, weeksSnapshot] = await Promise.all([
    userAllowlistCollection(db).limit(5).get(),
    weeksCollection(db).orderBy("weekNumber", "asc").get(),
  ]);

  if (!allowlistSnapshot.empty) {
    logPass(
      `Firestore allowlist is active with ${allowlistSnapshot.size}${allowlistSnapshot.size === 5 ? "+" : ""} visible seeded entries.`,
    );
  } else {
    const adminEmails = parseEmailList(process.env.AUTH_ADMIN_EMAILS);
    const playerEmails = parseEmailList(process.env.AUTH_PLAYER_EMAILS);

    if (adminEmails.length === 0 && playerEmails.length === 0) {
      throw new Error(
        "No invite source found. Seed the userAllowlist collection or set AUTH_ADMIN_EMAILS / AUTH_PLAYER_EMAILS in .env.local.",
      );
    }

    logInfo(
      `Firestore allowlist is empty, so sign-in approval will fall back to env allowlists (${adminEmails.length} admin, ${playerEmails.length} player).`,
    );
  }

  if (weeksSnapshot.empty) {
    throw new Error(
      "No weeks are seeded yet. Run npm run seed:weeks before opening the player home screen.",
    );
  }

  const activeWeek = weeksSnapshot.docs.find(
    (document) => document.data().isActive === true,
  );

  if (activeWeek) {
    logPass(
      `Weeks collection is ready with ${weeksSnapshot.size} weeks. Active week: ${activeWeek.id}.`,
    );
  } else {
    logInfo(
      `Weeks collection is seeded with ${weeksSnapshot.size} weeks, but no week is marked active yet.`,
    );
  }

  const ingestionProviders = parseIngestionProviders(
    process.env.PROPERTY_INGESTION_PROVIDER,
  );

  if (ingestionProviders.includes("firecrawl")) {
    if ((process.env.FIRECRAWL_API_KEY ?? "").trim().length > 0) {
      logPass("Firecrawl backup ingestion is configured.");
    } else {
      logInfo(
        "Firecrawl backup ingestion is enabled in PROPERTY_INGESTION_PROVIDER, but FIRECRAWL_API_KEY is not set locally.",
      );
    }
  }

  logPass("Local setup check completed successfully.");
}

void main().catch((error: unknown) => {
  const message =
    error instanceof Error && error.message.length > 0
      ? error.message
      : "Unknown setup error.";
  console.error(`[fail] ${message}`);
  process.exitCode = 1;
});
