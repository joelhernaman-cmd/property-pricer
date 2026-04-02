import { loadEnvConfig } from "@next/env";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getFirebaseAdminConfig } from "../../lib/firebase/config";

let envLoaded = false;

function loadScriptEnv() {
  if (envLoaded) {
    return;
  }

  loadEnvConfig(process.cwd());
  envLoaded = true;
}

function getResolvedProjectId() {
  const firebaseAdminConfig = getFirebaseAdminConfig();

  return (
    firebaseAdminConfig.projectId.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    ""
  );
}

function getResolvedStorageBucket() {
  return getFirebaseAdminConfig().storageBucket.trim() || undefined;
}

function assertAdminConfig(caller: string) {
  const firebaseAdminConfig = getFirebaseAdminConfig();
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

  if (missingKeys.length === 0) {
    return;
  }

  throw new Error(
    [
      `Missing Firebase admin config for ${caller}: ${missingKeys.join(", ")}.`,
      "Load your values into .env.local before running this script.",
      "If you are using Firebase emulators, make sure FIRESTORE_EMULATOR_HOST and FIREBASE_AUTH_EMULATOR_HOST are set.",
    ].join(" "),
  );
}

export function getScriptAdminApp(caller = "script") {
  loadScriptEnv();

  if (getApps().length > 0) {
    return getApp();
  }

  const projectId = getResolvedProjectId();
  const storageBucket = getResolvedStorageBucket();

  if (
    process.env.FIRESTORE_EMULATOR_HOST ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST
  ) {
    return initializeApp({
      projectId,
      ...(storageBucket ? { storageBucket } : {}),
    });
  }

  assertAdminConfig(caller);
  const firebaseAdminConfig = getFirebaseAdminConfig();

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail: firebaseAdminConfig.clientEmail,
      privateKey: firebaseAdminConfig.privateKey,
    }),
    projectId,
    ...(storageBucket ? { storageBucket } : {}),
  });
}

export function getScriptAdminDb(caller = "script") {
  return getFirestore(getScriptAdminApp(caller));
}

export function getScriptAdminAuth(caller = "script") {
  return getAuth(getScriptAdminApp(caller));
}

export function getScriptProjectId() {
  loadScriptEnv();
  return getResolvedProjectId();
}

export function ensureScriptEnvLoaded() {
  loadScriptEnv();
}
