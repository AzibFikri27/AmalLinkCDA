import admin from 'firebase-admin';
import { getServerConfig } from './config.js';

// Static-knowledge mode: leave Firebase Admin disabled until Firestore credentials
// are configured separately from the Google Drive upload service account.
const ENABLE_FIREBASE_ADMIN = false;

const serverConfig = getServerConfig();

function initializeFirebaseAdmin(): admin.app.App | null {
  if (!ENABLE_FIREBASE_ADMIN) {
    return null;
  }

  if (admin.apps.length > 0) {
    return admin.app();
  }

  const projectId = serverConfig.firebaseProjectId;

  if (serverConfig.firebaseServiceAccount) {
    try {
      return admin.initializeApp({
        credential: admin.credential.cert(serverConfig.firebaseServiceAccount),
        ...(projectId ? { projectId } : {}),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[firebaseAdmin] Failed to initialize with service account:', message);
    }
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    try {
      return admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        ...(projectId ? { projectId } : {}),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[firebaseAdmin] Failed to initialize with application default credentials:', message);
    }
  }

  if (projectId) {
    try {
      return admin.initializeApp({ projectId });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[firebaseAdmin] Failed to initialize without credentials:', message);
    }
  }

  return null;
}

const firebaseAdminApp = initializeFirebaseAdmin();

export function isFirebaseAdminConfigured(): boolean {
  return firebaseAdminApp !== null;
}

export function getFirestore(): admin.firestore.Firestore | null {
  if (!firebaseAdminApp) return null;
  return admin.firestore(firebaseAdminApp);
}
