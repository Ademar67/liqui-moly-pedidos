
import 'dotenv/config';
import * as admin from 'firebase-admin';
import { collectionName, isCollectionEmpty } from './firestore';
import { mockProducts, mockCustomers, mockOrders } from './data';

function getAdminApp() {
  if (admin.apps.length) return admin.app();

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKeyRaw) {
    console.error('🔥  Error: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY must be set in .env file.');
    process.exit(1);
  }
  
  const privateKey = privateKeyRaw.replace(/\\n/g, '\n');

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
  return admin.app();
}

async function seedCollection(db: admin.firestore.Firestore, collectionName: 'products' | 'customers' | 'orders', data: any[]) {
    const collectionRef = db.collection(collectionName);
    
    // Check if collection is empty using the web sdk helpers since Admin SDK doesn't have a direct count method
    // This requires the client-side firebase config to be correct, which it should be.
    const clientSideEmpty = await isCollectionEmpty(collectionName);
    if (!clientSideEmpty) {
        console.log(`✅  Collection ${collectionName} is not empty. Skipping seeding.`);
        return;
    }
    
    console.log(`🌱  Seeding collection: ${collectionName}...`);
    const batch = db.batch();

    for (const item of data) {
        const docRef = collectionRef.doc(); // Let firestore generate the ID
        batch.set(docRef, item);
    }

    try {
        await batch.commit();
        console.log(`✅  ${data.length} documents seeded into ${collectionName}.`);
    } catch (err) {
        console.error(`❌ Error committing batch for ${collectionName}:`, err);
        throw err;
    }
}

async function main() {
  console.log('🌱  Starting database seeding with Admin SDK...');
  try {
    const app = getAdminApp();
    const db = app.firestore();
    
    await seedCollection(db, collectionName.products, mockProducts);
    await seedCollection(db, collectionName.customers, mockCustomers);
    await seedCollection(db, collectionName.orders, mockOrders);

    console.log('\n🎉  Database seeding complete! All data has been loaded.');
    console.log('👉  You can now close this terminal and refresh the application.');
    process.exit(0);

  } catch (err: any) {
    console.error('\n🔥  An error occurred during seeding. The process has been stopped.');
    if (err?.code === 'permission-denied' || err?.code === 7) {
        console.error(
        'Hint: PERMISSION_DENIED usually means the Firestore API is not enabled on your Google Cloud project or the Service Account credentials in your .env file are incorrect/missing.'
      );
    } else if (err?.code === 5 || err?.code === 'not-found') {
        console.error('Hint: NOT_FOUND can mean the database has not been created in this project yet. Please go to the Firebase Console and create a Firestore database.');
    }
    // Added check for the specific error from the prompt
    if (err instanceof TypeError && err.message.includes("Cannot read properties of undefined (reading 'replace')")) {
        console.error('Hint: This error often happens when FIREBASE_PRIVATE_KEY is not set in your environment variables.');
    }
    process.exit(1);
  }
}

// Only run seed if the required env vars are set.
if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    main();
} else {
    console.log('✅  Skipping database seeding because Firebase Admin credentials are not set. This is normal for client-side development.');
}
