import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyA1CNggjGFw-aa7LqYYxfKmYJYV7KR_klI",
  authDomain: "smartfind-d1edb.firebaseapp.com",
  projectId: "smartfind-d1edb",
  storageBucket: "smartfind-d1edb.firebasestorage.app",
  messagingSenderId: "262648808821",
  appId: "1:262648808821:web:776fad0ed50989a8e57f3c"
};

const app = initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(app);
export default app;