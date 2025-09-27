

import {
  getDocs as firestoreGetDocs,
  collection,
  addDoc,
  doc,
  writeBatch,
  query,
  limit,
  getCountFromServer,
  setDoc,
  deleteDoc as firestoreDeleteDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

export const collectionName = {
    products: 'products',
    customers: 'customers',
    orders: 'orders',
    technicalSheets: 'technicalSheets',
    // The collections below are now obsolete as they are merged into 'products'
    // oils: 'oils',
    // treatments: 'treatments',
    // maintenances: 'maintenances',
} as const;

// We only keep the collection names that are still in use
export type CollectionName = typeof collectionName[keyof Omit<typeof collectionName, 'oils' | 'treatments' | 'maintenances'>];

type CollectionId = 'products' | 'customers' | 'orders' | 'technicalSheets';

// Generic function to get all documents from a collection
export async function getDocs<T>(name: CollectionId): Promise<T[]> {
  const querySnapshot = await firestoreGetDocs(collection(db, name));
  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
}

// Generic function to get a single document by a field value
export async function getDocByField<T>(name: CollectionId, field: string, value: string): Promise<T | null> {
  const q = query(collection(db, name), where(field, "==", value), limit(1));
  const querySnapshot = await firestoreGetDocs(q);
  if (querySnapshot.empty) {
    return null;
  }
  const doc = querySnapshot.docs[0];
  return { id: doc.id, ...doc.data() } as T;
}


// Generic function to add or update a document
export async function addOrUpdateDoc<T extends { id?: string }>(
  name: CollectionId,
  data: Omit<T, 'id'>,
  id?: string
): Promise<T> {
  if (id) {
    // Update existing document
    const docRef = doc(db, name, id);
    await setDoc(docRef, data, { merge: true }); 
    return { ...data, id } as T;
  } else {
    // Add new document
    const docRef = await addDoc(collection(db, name), data);
    return { ...data, id: docRef.id } as T;
  }
}

// Function to check if a collection is empty
export async function isCollectionEmpty(name: CollectionId): Promise<boolean> {
    const collectionRef = collection(db, name);
    const q = query(collectionRef, limit(1));
    const snapshot = await getCountFromServer(q);
    return snapshot.data().count === 0;
}
