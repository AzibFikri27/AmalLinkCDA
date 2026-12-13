export interface FirestoreDoc {
  data: () => Record<string, unknown>;
}

export interface FirestoreLike {
  collection: (name: string) => {
    where: (field: string, op: string, value: string[]) => {
      get: () => Promise<{ docs: FirestoreDoc[] }>;
    };
  };
}

// Static-knowledge mode: Amal does not read Firestore yet. Firebase Admin stays
// out of the dependency tree until Firestore credentials are configured.
export function isFirebaseAdminConfigured(): boolean {
  return false;
}

export function getFirestore(): FirestoreLike | null {
  return null;
}
