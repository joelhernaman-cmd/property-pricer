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

function readEnvValue(name: string) {
  let value = process.env[name] ?? "";

  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1);
  }

  if (value.startsWith('"') || value.startsWith("'")) {
    value = value.slice(1);
  }

  if (value.endsWith('"') || value.endsWith("'")) {
    value = value.slice(0, -1);
  }

  return value;
}

export function getFirebaseClientConfig(): FirebaseClientConfig {
  return {
    apiKey: readEnvValue("NEXT_PUBLIC_FIREBASE_API_KEY"),
    authDomain: readEnvValue("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"),
    projectId: readEnvValue("NEXT_PUBLIC_FIREBASE_PROJECT_ID"),
    storageBucket: readEnvValue("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"),
    messagingSenderId: readEnvValue("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"),
    appId: readEnvValue("NEXT_PUBLIC_FIREBASE_APP_ID"),
    measurementId: readEnvValue("NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID"),
  };
}

export function getFirebaseAdminConfig(): FirebaseAdminConfig {
  return {
    projectId: readEnvValue("FIREBASE_ADMIN_PROJECT_ID"),
    clientEmail: readEnvValue("FIREBASE_ADMIN_CLIENT_EMAIL"),
    privateKey: readEnvValue("FIREBASE_ADMIN_PRIVATE_KEY").replace(
      /\\n/g,
      "\n",
    ),
    storageBucket: readEnvValue("FIREBASE_STORAGE_BUCKET"),
  };
}

export function getFirebaseFunctionsRegion() {
  return readEnvValue("FIREBASE_FUNCTIONS_REGION") || "australia-southeast1";
}
