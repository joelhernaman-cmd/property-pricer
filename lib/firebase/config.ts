export type FirebaseClientConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId: string;
};

export type FirebaseAdminConfig = {
  projectId: string;
  clientEmail: string;
  privateKey: string;
  storageBucket: string;
};

function normalizeEnvValue(value: string | undefined) {
  let normalizedValue = value ?? "";

  if (
    normalizedValue.length >= 2 &&
    ((normalizedValue.startsWith('"') && normalizedValue.endsWith('"')) ||
      (normalizedValue.startsWith("'") && normalizedValue.endsWith("'")))
  ) {
    normalizedValue = normalizedValue.slice(1, -1);
  }

  if (normalizedValue.startsWith('"') || normalizedValue.startsWith("'")) {
    normalizedValue = normalizedValue.slice(1);
  }

  if (normalizedValue.endsWith('"') || normalizedValue.endsWith("'")) {
    normalizedValue = normalizedValue.slice(0, -1);
  }

  return normalizedValue;
}

function readServerEnvValue(name: string) {
  return normalizeEnvValue(process.env[name]);
}

export function getFirebaseClientConfig(): FirebaseClientConfig {
  return {
    // Direct NEXT_PUBLIC_* access lets Next inline these values into client bundles.
    apiKey: normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
    authDomain: normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
    projectId: normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
    storageBucket: normalizeEnvValue(
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    ),
    messagingSenderId: normalizeEnvValue(
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    ),
    appId: normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
    measurementId: normalizeEnvValue(
      process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
    ),
  };
}

export function getFirebaseAdminConfig(): FirebaseAdminConfig {
  return {
    projectId: readServerEnvValue("FIREBASE_ADMIN_PROJECT_ID"),
    clientEmail: readServerEnvValue("FIREBASE_ADMIN_CLIENT_EMAIL"),
    privateKey: readServerEnvValue("FIREBASE_ADMIN_PRIVATE_KEY").replace(
      /\\n/g,
      "\n",
    ),
    storageBucket: readServerEnvValue("FIREBASE_STORAGE_BUCKET"),
  };
}

export function getFirebaseFunctionsRegion() {
  return readServerEnvValue("FIREBASE_FUNCTIONS_REGION") || "australia-southeast1";
}
