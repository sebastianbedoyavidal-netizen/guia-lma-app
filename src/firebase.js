import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDgiMzmmFWlGoyD9G0ZQROyUd-tEUExp0M",
  authDomain: "app-lma-hacvp.firebaseapp.com",
  projectId: "app-lma-hacvp",
  storageBucket: "app-lma-hacvp.firebasestorage.app",
  messagingSenderId: "343786470263",
  appId: "1:343786470263:web:75f15997cfc8df537f3f72",
  measurementId: "G-GM5QZDD8NJ"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export async function ensureAuth() {
  if (!auth.currentUser) {
    await signInAnonymously(auth);
  }
  return auth.currentUser;
}