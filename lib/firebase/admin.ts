import "server-only";
import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type App,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getFirebaseAdminConfig as readFirebaseAdminConfig } from "@/lib/firebase/config";

function getResolvedProjectId() {
  const firebaseAdminConfig = readFirebaseAdminConfig();
  return (
    firebaseAdminConfig.projectId.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    ""
  );
}

function getResolvedStorageBucket() {
  const firebaseAdminConfig = readFirebaseAdminConfig();
  return firebaseAdminConfig.storageBucket.trim() || undefined;
}

function assertFirebaseAdminConfig() {
  const firebaseAdminConfig = readFirebaseAdminConfig();
  const missingKeys: string[] = [];

  if (getResolvedProjectId().length === 0) {
    missingKeys.push("FIREBASE_ADMIN_PROJECT_ID");
  }

  if (
    !process.env.FIRESTORE_EMULATOR_HOST &&
    !process.env.FIREBASE_AUTH_EMULATOR_HOST
  ) {
    if (firebaseAdminConfig.clientEmail.trim().length === 0) {
      missingKeys.push("FIREBASE_ADMIN_CLIENT_EMAIL");
    }

    if (firebaseAdminConfig.privateKey.trim().length === 0) {
      missingKeys.push("FIREBASE_ADMIN_PRIVATE_KEY");
    }
  }

  if (missingKeys.length > 0) {
    throw new Error(
      `Missing Firebase admin config: ${missingKeys.join(", ")}.`,
    );
  }
}

export function getFirebaseAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }

  const projectId = getResolvedProjectId();
  const storageBucket = getResolvedStorageBucket();

  if (
    process.env.FIRESTORE_EMULATOR_HOST ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST
  ) {
    const emulatorOptions = {
      projectId,
      ...(storageBucket ? { storageBucket } : {}),
    };

    return initializeApp(emulatorOptions);
  }

  assertFirebaseAdminConfig();
  const firebaseAdminConfig = readFirebaseAdminConfig();

  const appOptions = {
    credential: cert({
      projectId,
      clientEmail: firebaseAdminConfig.clientEmail,
      privateKey: firebaseAdminConfig.privateKey,
    }),
    projectId,
    ...(storageBucket ? { storageBucket } : {}),
  };

  return initializeApp(appOptions);
}

export function getFirebaseAdminAuth(): Auth {
  return getAuth(getFirebaseAdminApp());
}

export function getFirebaseAdminDb(): Firestore {
  return getFirestore(getFirebaseAdminApp());
}

export function getFirebaseAdminConfig() {
  return readFirebaseAdminConfig();
}
