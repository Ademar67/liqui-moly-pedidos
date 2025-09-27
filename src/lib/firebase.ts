// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "liqui-moly-pedidos-skltd.firebaseapp.com",
  projectId: "liqui-moly-pedidos-skltd",
  storageBucket: "liqui-moly-pedidos-skltd.appspot.com",
  messagingSenderId: "1043835413082",
  appId: "1:1043835413082:web:e6924c461b82f946bc773b55",
  measurementId: "G-B62C6V41P9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { app, db };
