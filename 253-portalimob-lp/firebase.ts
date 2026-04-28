import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBTiKQlOLCOujFhn7VEJMGYJbrREjxBAbY",
  authDomain: "acessimob-78039.firebaseapp.com",
  projectId: "acessimob-78039",
  storageBucket: "acessimob-78039.firebasestorage.app",
  messagingSenderId: "575172401677",
  appId: "1:575172401677:web:d792883d9b5bb22a1d5344"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);