import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import {
  userAllowlistCollection,
  usersCollection,
  withDocumentId,
} from "@/lib/db/converters";
import { getFirebaseAdminAuth, getFirebaseAdminDb } from "@/lib/firebase/admin";
import type {
  AuthenticatedUser,
  UserAllowlistDocument,
  UserAllowlistRecord,
  UserDocument,
  UserRecord,
  UserRole,
} from "@/types/user";

const DEFAULT_SESSION_COOKIE_NAME = "property-price-game-session";
const DEFAULT_SESSION_MAX_AGE_DAYS = 5;

type SessionCreationResult =
  | {
      ok: true;
      sessionCookie: string;
      user: AuthenticatedUser;
    }
  | {
      ok: false;
      error: string;
      status: number;
    };

type DecodedAuthIdentity = {
  uid: string;
  email?: string | null;
  name?: string | null;
};

type UserApproval = {
  email: string;
  displayName: string | null;
  role: UserRole;
  isActive: boolean;
};

function normalizeEmail(email: string | null | undefined) {
  return email?.trim().toLowerCase() ?? "";
}

function buildEmailDocumentId(email: string) {
  return encodeURIComponent(normalizeEmail(email));
}

function getEmailCandidates(email: string | null | undefined) {
  const rawEmail = email?.trim() ?? "";
  const normalizedEmail = normalizeEmail(email);

  return Array.from(
    new Set([rawEmail, normalizedEmail].filter((value) => value.length > 0)),
  );
}

function deriveDisplayName(
  email: string | null | undefined,
  fallbackId: string,
) {
  const source = email?.split("@")[0] ?? fallbackId;

  return source
    .split(/[._-]+/)
    .filter((value) => value.length > 0)
    .map((value) => value.charAt(0).toUpperCase() + value.slice(1))
    .join(" ");
}

function parseEmailList(value: string | null | undefined) {
  return Array.from(
    new Set(
      (value ?? "")
        .split(",")
        .map((entry) => normalizeEmail(entry))
        .filter((entry) => entry.length > 0),
    ),
  );
}

function getConfiguredAllowlistMap() {
  const configuredEntries = new Map<string, UserApproval>();
  const playerEmails = parseEmailList(
    process.env.AUTH_PLAYER_EMAILS ?? process.env.SEED_PLAYER_EMAILS,
  );
  const adminEmails = parseEmailList(
    process.env.AUTH_ADMIN_EMAILS ?? process.env.SEED_ADMIN_EMAILS,
  );

  for (const email of playerEmails) {
    configuredEntries.set(email, {
      email,
      displayName: null,
      role: "player",
      isActive: true,
    });
  }

  for (const email of adminEmails) {
    configuredEntries.set(email, {
      email,
      displayName: null,
      role: "admin",
      isActive: true,
    });
  }

  return configuredEntries;
}

function mapUserRecord(
  documentId: string,
  data: UserDocument | undefined,
  fallbackEmail: string,
  fallbackDisplayName: string | null,
) {
  if (!data) {
    return null;
  }

  const role = data.role;

  if (role !== "player" && role !== "admin") {
    return null;
  }

  const email =
    normalizeEmail(data.email).length > 0
      ? normalizeEmail(data.email)
      : fallbackEmail;

  if (email.length === 0) {
    return null;
  }

  return withDocumentId(documentId, {
    displayName: data.displayName ?? fallbackDisplayName,
    email,
    role,
    isActive: data.isActive !== false,
    createdAt: data.createdAt,
  }) satisfies UserRecord;
}

function mapAllowlistRecord(
  documentId: string,
  data: UserAllowlistDocument | undefined,
  fallbackEmail: string,
) {
  if (!data) {
    return null;
  }

  const role = data.role;

  if (role !== "player" && role !== "admin") {
    return null;
  }

  const email =
    normalizeEmail(data.email).length > 0
      ? normalizeEmail(data.email)
      : fallbackEmail;

  if (email.length === 0) {
    return null;
  }

  return withDocumentId(documentId, {
    email,
    displayName: data.displayName ?? null,
    role,
    isActive: data.isActive !== false,
    createdAt: data.createdAt,
  }) satisfies UserAllowlistRecord;
}

async function findUserByUid(
  uid: string,
  fallbackEmail: string,
  fallbackDisplayName: string | null,
) {
  const db = getFirebaseAdminDb();
  const users = usersCollection(db);
  const uidDocument = await users.doc(uid).get();

  if (uidDocument.exists) {
    const userRecord = mapUserRecord(
      uidDocument.id,
      uidDocument.data(),
      fallbackEmail,
      fallbackDisplayName,
    );

    return userRecord;
  }

  return null;
}

async function findLegacyUserByEmail(
  email: string | null | undefined,
  fallbackDisplayName: string | null,
) {
  const normalizedEmail = normalizeEmail(email);

  if (normalizedEmail.length === 0) {
    return null;
  }

  const db = getFirebaseAdminDb();
  const users = usersCollection(db);
  const documentByEmailId = await users
    .doc(buildEmailDocumentId(normalizedEmail))
    .get();

  if (documentByEmailId.exists) {
    const userRecord = mapUserRecord(
      documentByEmailId.id,
      documentByEmailId.data(),
      normalizedEmail,
      fallbackDisplayName,
    );

    if (userRecord) {
      return userRecord;
    }
  }

  for (const emailCandidate of getEmailCandidates(normalizedEmail)) {
    const snapshot = await users
      .where("email", "==", emailCandidate)
      .limit(1)
      .get();

    if (snapshot.empty) {
      continue;
    }

    const [document] = snapshot.docs;

    if (!document) {
      continue;
    }

    const userRecord = mapUserRecord(
      document.id,
      document.data(),
      normalizedEmail,
      fallbackDisplayName,
    );

    if (userRecord) {
      return userRecord;
    }
  }

  return null;
}

async function findFirestoreAllowlistApproval(
  email: string | null | undefined,
): Promise<{
  hasAllowlistCollection: boolean;
  approval: UserApproval | null;
}> {
  const normalizedEmail = normalizeEmail(email);

  if (normalizedEmail.length === 0) {
    return {
      hasAllowlistCollection: false,
      approval: null,
    };
  }

  const db = getFirebaseAdminDb();
  const allowlist = userAllowlistCollection(db);
  const collectionSnapshot = await allowlist.limit(1).get();

  if (collectionSnapshot.empty) {
    return {
      hasAllowlistCollection: false,
      approval: null,
    };
  }

  const documentByEmailId = await allowlist
    .doc(buildEmailDocumentId(normalizedEmail))
    .get();

  if (documentByEmailId.exists) {
    const entry = mapAllowlistRecord(
      documentByEmailId.id,
      documentByEmailId.data(),
      normalizedEmail,
    );

    return {
      hasAllowlistCollection: true,
      approval: entry?.isActive
        ? {
            email: entry.email,
            displayName: entry.displayName,
            role: entry.role,
            isActive: true,
          }
        : null,
    };
  }

  for (const emailCandidate of getEmailCandidates(normalizedEmail)) {
    const snapshot = await allowlist
      .where("email", "==", emailCandidate)
      .limit(1)
      .get();

    if (snapshot.empty) {
      continue;
    }

    const [document] = snapshot.docs;

    if (!document) {
      continue;
    }

    const entry = mapAllowlistRecord(
      document.id,
      document.data(),
      normalizedEmail,
    );

    return {
      hasAllowlistCollection: true,
      approval: entry?.isActive
        ? {
            email: entry.email,
            displayName: entry.displayName,
            role: entry.role,
            isActive: true,
          }
        : null,
    };
  }

  return {
    hasAllowlistCollection: true,
    approval: null,
  };
}

async function resolveUserApproval(email: string | null | undefined) {
  const normalizedEmail = normalizeEmail(email);

  if (normalizedEmail.length === 0) {
    return null;
  }

  const firestoreAllowlist =
    await findFirestoreAllowlistApproval(normalizedEmail);

  if (firestoreAllowlist.hasAllowlistCollection) {
    return firestoreAllowlist.approval;
  }

  return getConfiguredAllowlistMap().get(normalizedEmail) ?? null;
}

async function bootstrapApprovedUser(
  decodedToken: DecodedAuthIdentity,
  approval: UserApproval,
) {
  const normalizedEmail = normalizeEmail(decodedToken.email) || approval.email;
  const fallbackDisplayName = decodedToken.name?.trim() || null;
  const legacyUser = await findLegacyUserByEmail(
    normalizedEmail,
    fallbackDisplayName,
  );
  const userDocument: UserDocument = {
    email: normalizedEmail,
    displayName:
      legacyUser?.displayName ??
      approval.displayName ??
      fallbackDisplayName ??
      deriveDisplayName(normalizedEmail, decodedToken.uid),
    role: approval.role,
    isActive: true,
    createdAt: legacyUser?.createdAt ?? new Date(),
  };

  await usersCollection(getFirebaseAdminDb())
    .doc(decodedToken.uid)
    .set(userDocument, { merge: true });

  return withDocumentId(decodedToken.uid, userDocument) satisfies UserRecord;
}

async function syncApprovedUserRecord({
  existingUser,
  decodedToken,
  approval,
}: {
  existingUser: UserRecord;
  decodedToken: DecodedAuthIdentity;
  approval: UserApproval;
}) {
  const normalizedEmail = normalizeEmail(decodedToken.email) || approval.email;
  const fallbackDisplayName = decodedToken.name?.trim() || null;
  const nextUserDocument: UserDocument = {
    email: normalizedEmail,
    displayName:
      approval.displayName ??
      existingUser.displayName ??
      fallbackDisplayName ??
      deriveDisplayName(normalizedEmail, decodedToken.uid),
    role: approval.role,
    isActive: true,
    createdAt: existingUser.createdAt,
  };
  const needsUpdate =
    existingUser.email !== nextUserDocument.email ||
    existingUser.displayName !== nextUserDocument.displayName ||
    existingUser.role !== nextUserDocument.role ||
    existingUser.isActive !== nextUserDocument.isActive;

  if (needsUpdate) {
    await usersCollection(getFirebaseAdminDb())
      .doc(decodedToken.uid)
      .set(nextUserDocument, { merge: true });
  }

  return withDocumentId(
    decodedToken.uid,
    nextUserDocument,
  ) satisfies UserRecord;
}

async function findUserByIdOrEmail(decodedToken: DecodedAuthIdentity) {
  const fallbackEmail = normalizeEmail(decodedToken.email);
  const fallbackDisplayName = decodedToken.name?.trim() || null;
  const approval = await resolveUserApproval(decodedToken.email);
  const existingUser = await findUserByUid(
    decodedToken.uid,
    fallbackEmail,
    fallbackDisplayName,
  );

  if (existingUser) {
    if (!existingUser.isActive || !approval || !approval.isActive) {
      return null;
    }

    return syncApprovedUserRecord({
      existingUser,
      decodedToken,
      approval,
    });
  }

  if (!approval || !approval.isActive) {
    return null;
  }

  return bootstrapApprovedUser(decodedToken, approval);
}

function toAuthenticatedUser(
  userRecord: UserRecord,
  decodedToken: Pick<DecodedAuthIdentity, "uid">,
): AuthenticatedUser {
  return {
    uid: decodedToken.uid,
    documentId: userRecord.id,
    displayName: userRecord.displayName,
    email: userRecord.email,
    role: userRecord.role,
    isActive: userRecord.isActive,
  };
}

function getSessionCookieName() {
  return (
    process.env.AUTH_SESSION_COOKIE_NAME?.trim() || DEFAULT_SESSION_COOKIE_NAME
  );
}

function getSessionDurationMs() {
  const configuredDays = Number(process.env.AUTH_SESSION_MAX_AGE_DAYS ?? "");
  const sessionDays =
    Number.isFinite(configuredDays) && configuredDays > 0
      ? configuredDays
      : DEFAULT_SESSION_MAX_AGE_DAYS;

  return sessionDays * 24 * 60 * 60 * 1000;
}

export function sanitizeRedirectPath(
  redirectTo: string | null | undefined,
  fallbackPath = "/",
) {
  if (
    !redirectTo ||
    !redirectTo.startsWith("/") ||
    redirectTo.startsWith("//")
  ) {
    return fallbackPath;
  }

  return redirectTo;
}

export function getDefaultRedirectForRole(role: UserRole) {
  return role === "admin" ? "/admin" : "/";
}

export function getAuthSessionCookieName() {
  return getSessionCookieName();
}

export function getAuthSessionMaxAgeSeconds() {
  return Math.floor(getSessionDurationMs() / 1000);
}

export type ResolvedUserIdentity = {
  uid: string;
  displayName: string;
  email: string | null;
};

export async function resolveUserIdentityMap(userIds: string[]) {
  const uniqueUserIds = Array.from(
    new Set(
      userIds
        .map((userId) => userId.trim())
        .filter((userId) => userId.length > 0),
    ),
  );

  if (uniqueUserIds.length === 0) {
    return new Map<string, ResolvedUserIdentity>();
  }

  const auth = getFirebaseAdminAuth();
  const authUsersResult = await auth.getUsers(
    uniqueUserIds.map((uid) => ({
      uid,
    })),
  );
  const authUsersById = new Map(
    authUsersResult.users.map((user) => [user.uid, user] as const),
  );
  const db = getFirebaseAdminDb();
  const firestoreUsersByUid = new Map(
    (
      await Promise.all(
        uniqueUserIds.map(async (uid) => {
          const authUser = authUsersById.get(uid);
          const snapshot = await usersCollection(db).doc(uid).get();

          if (!snapshot.exists) {
            return null;
          }

          return mapUserRecord(
            snapshot.id,
            snapshot.data(),
            normalizeEmail(authUser?.email),
            authUser?.displayName?.trim() ?? null,
          );
        }),
      )
    )
      .filter((entry): entry is UserRecord => entry !== null)
      .map((entry) => [entry.id, entry] as const),
  );
  const uniqueEmails = Array.from(
    new Set(
      authUsersResult.users
        .filter((user) => !firestoreUsersByUid.has(user.uid))
        .map((user) => normalizeEmail(user.email))
        .filter((email) => email.length > 0),
    ),
  );
  const firestoreUsers = await Promise.all(
    uniqueEmails.map(async (email) => {
      const snapshot = await usersCollection(db)
        .where("email", "==", email)
        .where("isActive", "==", true)
        .limit(1)
        .get();
      const [document] = snapshot.docs;

      return {
        email,
        displayName: document?.data().displayName ?? null,
      };
    }),
  );
  const firestoreDisplayNameByEmail = new Map(
    firestoreUsers.map((entry) => [entry.email, entry.displayName] as const),
  );

  return new Map(
    uniqueUserIds.map((uid) => {
      const authUser = authUsersById.get(uid);
      const firestoreUser = firestoreUsersByUid.get(uid);
      const email = firestoreUser?.email ?? normalizeEmail(authUser?.email);
      const displayName =
        firestoreUser?.displayName ??
        firestoreDisplayNameByEmail.get(email) ??
        authUser?.displayName?.trim() ??
        deriveDisplayName(email || null, uid);

      return [
        uid,
        {
          uid,
          displayName,
          email: email || null,
        } satisfies ResolvedUserIdentity,
      ] as const;
    }),
  );
}

export async function createSessionFromIdToken(
  idToken: string,
): Promise<SessionCreationResult> {
  if (idToken.trim().length === 0) {
    return {
      ok: false,
      error: "A Firebase ID token is required to create a session.",
      status: 400,
    };
  }

  try {
    const auth = getFirebaseAdminAuth();
    const decodedToken = await auth.verifyIdToken(idToken, true);
    const userRecord = await findUserByIdOrEmail(decodedToken);

    if (!userRecord) {
      return {
        ok: false,
        error: "This account is not approved for access.",
        status: 403,
      };
    }

    const sessionCookie = await auth.createSessionCookie(idToken, {
      expiresIn: getSessionDurationMs(),
    });

    return {
      ok: true,
      sessionCookie,
      user: toAuthenticatedUser(userRecord, decodedToken),
    };
  } catch (error) {
    console.error("Unable to create a secure session.", error);
    return {
      ok: false,
      error: "Unable to create a secure session for this account.",
      status: 401,
    };
  }
}

export const getCurrentUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(getSessionCookieName())?.value;

    if (!sessionCookie) {
      return null;
    }

    try {
      const decodedToken = await getFirebaseAdminAuth().verifySessionCookie(
        sessionCookie,
        true,
      );
      const userRecord = await findUserByIdOrEmail(decodedToken);

      if (!userRecord) {
        return null;
      }

      return toAuthenticatedUser(userRecord, decodedToken);
    } catch (error) {
      console.error("Unable to resolve the current user session.", error);
      return null;
    }
  },
);
