import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirebaseClientConfig as readFirebaseClientConfig } from "@/lib/firebase/config";

const REQUIRED_CLIENT_CONFIG_KEYS = [
  "apiKey",
  "authDomain",
  "projectId",
  "appId",
] as const;

function assertFirebaseClientConfig() {
  const firebaseClientConfig = readFirebaseClientConfig();
  const missingKeys = REQUIRED_CLIENT_CONFIG_KEYS.filter(
    (key) => firebaseClientConfig[key].trim().length === 0,
  );

  if (missingKeys.length > 0) {
    throw new Error(
      `Missing Firebase client config: ${missingKeys.join(", ")}.`,
    );
  }
}

export function getFirebaseClientApp(): FirebaseApp {
  assertFirebaseClientConfig();
  const firebaseClientConfig = readFirebaseClientConfig();

  if (getApps().length > 0) {
    return getApp();
  }

  return initializeApp(firebaseClientConfig);
}

export function getFirebaseClientAuth(): Auth {
  return getAuth(getFirebaseClientApp());
}

export function getFirebaseClientConfig() {
  return readFirebaseClientConfig();
}
