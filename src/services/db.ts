import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  onSnapshot,
  Timestamp,
  addDoc,
  serverTimestamp,
  getDocFromServer
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { PropertyEntry, HistoryLog } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  const errorString = JSON.stringify(errInfo);
  console.error('Firestore Error: ', errorString);
  throw new Error(errorString);
}

export const testConnection = async () => {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if(error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

export const syncUserRecord = async (uid: string, data: any) => {
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, path), {
      ...data,
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export const getUserRecord = async (uid: string) => {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, path));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export const listenToUserRecord = (uid: string, callback: (data: any) => void) => {
  const path = `users/${uid}`;
  return onSnapshot(doc(db, path), (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data());
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, path);
  });
}

export const listenToProperties = (uid: string, callback: (properties: PropertyEntry[]) => void) => {
  const path = `users/${uid}/properties`;
  const q = query(collection(db, path));
  
  return onSnapshot(q, (snapshot) => {
    const properties = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
    })) as PropertyEntry[];
    callback(properties);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, path);
  });
}

export const addProperty = async (uid: string, property: Omit<PropertyEntry, 'id' | 'history'>) => {
  const path = `users/${uid}/properties`;
  try {
    const docRef = await addDoc(collection(db, path), {
      ...property,
      ownerId: uid,
      dateAdded: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export const updateProperty = async (uid: string, propertyId: string, updates: Partial<PropertyEntry>, logEntries?: Omit<HistoryLog, 'id' | 'timestamp'>[]) => {
  const path = `users/${uid}/properties/${propertyId}`;
  try {
    await updateDoc(doc(db, path), {
      ...updates,
      updatedAt: serverTimestamp()
    });

    if (logEntries && logEntries.length > 0) {
      const historyPath = `${path}/history`;
      for (const log of logEntries) {
        await addDoc(collection(db, historyPath), {
          ...log,
          timestamp: serverTimestamp()
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export const deleteProperty = async (uid: string, propertyId: string) => {
  const path = `users/${uid}/properties/${propertyId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export const listenToHistory = (uid: string, propertyId: string, callback: (history: HistoryLog[]) => void) => {
  const path = `users/${uid}/properties/${propertyId}/history`;
  const q = query(collection(db, path));
  
  return onSnapshot(q, (snapshot) => {
    const logs = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
      timestamp: (doc.data().timestamp as Timestamp)?.toDate().toISOString() || new Date().toISOString()
    })) as HistoryLog[];
    // Sort by timestamp descending
    logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    callback(logs);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, path);
  });
}
