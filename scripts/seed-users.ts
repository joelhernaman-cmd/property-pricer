import { userAllowlistCollection } from "../lib/db/converters";
import {
  ensureScriptEnvLoaded,
  getScriptAdminAuth,
  getScriptAdminDb,
  getScriptProjectId,
} from "./shared/firebase-admin";
import type { UserAllowlistDocument, UserRole } from "../types/user";

type SeedUserInput = {
  displayName?: string | null;
  email: string;
  role: UserRole;
  isActive?: boolean;
  password?: string | null;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function getArgumentValue(flagName: string) {
  const match = process.argv.find((entry) => entry.startsWith(`${flagName}=`));
  return match ? match.slice(flagName.length + 1) : undefined;
}

function deriveDisplayName(email: string) {
  const [localPart = "User"] = email.split("@");

  return localPart
    .split(/[._-]+/)
    .filter((value) => value.length > 0)
    .map((value) => value.charAt(0).toUpperCase() + value.slice(1))
    .join(" ");
}

function parseBooleanValue(value: string | undefined) {
  if (!value) {
    return false;
  }

  const normalizedValue = value.trim().toLowerCase();

  return (
    normalizedValue === "true" ||
    normalizedValue === "1" ||
    normalizedValue === "yes"
  );
}

function hasFlag(flagName: string) {
  return process.argv.includes(flagName);
}

function shouldCreateAuthUsers() {
  return (
    hasFlag("--create-auth-users") ||
    parseBooleanValue(process.env.SEED_CREATE_AUTH_USERS)
  );
}

function getDefaultPassword() {
  return (
    getArgumentValue("--default-password") || process.env.SEED_DEFAULT_PASSWORD
  );
}

function parseUsersFromJson(value: string | undefined) {
  if (!value) {
    return [] as SeedUserInput[];
  }

  const parsed = JSON.parse(value) as unknown;

  if (!Array.isArray(parsed)) {
    throw new Error("SEED_USERS_JSON must be a JSON array.");
  }

  return parsed as SeedUserInput[];
}

function parseUsersFromEmailList(value: string | undefined, role: UserRole) {
  if (!value) {
    return [] as SeedUserInput[];
  }

  return value
    .split(",")
    .map((entry) => normalizeEmail(entry))
    .filter((entry) => entry.length > 0)
    .map(
      (email): SeedUserInput => ({
        email,
        role,
        displayName: deriveDisplayName(email),
        isActive: true,
      }),
    );
}

function getSeedUsers() {
  const jsonUsers = parseUsersFromJson(
    getArgumentValue("--users-json") || process.env.SEED_USERS_JSON,
  );
  const adminUsers = parseUsersFromEmailList(
    getArgumentValue("--admin-emails") ||
      process.env.SEED_ADMIN_EMAILS ||
      process.env.AUTH_ADMIN_EMAILS,
    "admin",
  );
  const playerUsers = parseUsersFromEmailList(
    getArgumentValue("--player-emails") ||
      process.env.SEED_PLAYER_EMAILS ||
      process.env.AUTH_PLAYER_EMAILS,
    "player",
  );
  const mergedUsers = [...jsonUsers, ...adminUsers, ...playerUsers];
  const dedupedUsers = new Map<string, SeedUserInput>();

  for (const user of mergedUsers) {
    const email = normalizeEmail(user.email);

    if (email.length === 0) {
      continue;
    }

    dedupedUsers.set(email, {
      email,
      role: user.role,
      displayName: user.displayName ?? deriveDisplayName(email),
      isActive: user.isActive ?? true,
      password:
        typeof user.password === "string" && user.password.trim().length > 0
          ? user.password
          : null,
    });
  }

  return Array.from(dedupedUsers.values());
}

function buildAllowlistDocumentId(email: string) {
  return encodeURIComponent(normalizeEmail(email));
}

async function seedFirebaseAuthUsers(seedUsers: SeedUserInput[]) {
  const auth = getScriptAdminAuth("seed:users");
  const defaultPassword = getDefaultPassword();

  if (
    seedUsers.some(
      (user) =>
        user.password == null &&
        (defaultPassword == null || defaultPassword.trim().length === 0),
    )
  ) {
    throw new Error(
      "Creating Firebase Auth users requires a password. Set SEED_DEFAULT_PASSWORD or pass --default-password=..., or include a password field for each user in SEED_USERS_JSON.",
    );
  }

  let createdCount = 0;
  let updatedCount = 0;

  for (const user of seedUsers) {
    const email = normalizeEmail(user.email);
    const password = user.password?.trim() || defaultPassword?.trim() || "";
    const displayName = user.displayName ?? deriveDisplayName(email);
    const disabled = user.isActive === false;

    try {
      const existingUser = await auth.getUserByEmail(email);
      await auth.updateUser(existingUser.uid, {
        displayName,
        disabled,
        ...(password ? { password } : {}),
      });
      updatedCount += 1;
    } catch (error) {
      if (
        typeof error === "object" &&
        error &&
        "code" in error &&
        error.code === "auth/user-not-found"
      ) {
        await auth.createUser({
          email,
          password,
          displayName,
          disabled,
        });
        createdCount += 1;
        continue;
      }

      throw error;
    }
  }

  return {
    createdCount,
    updatedCount,
  };
}

async function main() {
  ensureScriptEnvLoaded();
  const seedUsers = getSeedUsers();

  if (seedUsers.length === 0) {
    throw new Error(
      "No seed users provided. Set SEED_USERS_JSON or SEED_ADMIN_EMAILS / SEED_PLAYER_EMAILS.",
    );
  }

  const db = getScriptAdminDb("seed:users");
  const batch = db.batch();
  const now = new Date();

  for (const user of seedUsers) {
    const documentId = buildAllowlistDocumentId(user.email);
    const allowlistDocument: UserAllowlistDocument = {
      displayName: user.displayName ?? deriveDisplayName(user.email),
      email: normalizeEmail(user.email),
      role: user.role,
      isActive: user.isActive ?? true,
      createdAt: now,
    };

    batch.set(userAllowlistCollection(db).doc(documentId), allowlistDocument, {
      merge: true,
    });
  }

  await batch.commit();

  const authSummary = shouldCreateAuthUsers()
    ? await seedFirebaseAuthUsers(seedUsers)
    : null;

  console.log(
    `Seeded ${seedUsers.length} allowlist entries for project ${getScriptProjectId()}.`,
  );

  if (authSummary) {
    console.log(
      `Firebase Auth users ready: ${authSummary.createdCount} created, ${authSummary.updatedCount} updated.`,
    );
    console.log(
      "Approved users can now sign in and will get a Firestore users/{uid} document automatically on first successful sign-in.",
    );
  } else {
    console.log(
      "Firebase Auth users were not created. Re-run with --create-auth-users and --default-password=... if you want the invite list and Auth accounts provisioned together.",
    );
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
