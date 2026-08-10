
import { initializeApp } from "firebase/app";
import {getAuth, GoogleAuthProvider} from "firebase/auth"

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: "interviewly-6f5b9.firebaseapp.com",
  projectId: "interviewly-6f5b9",
  storageBucket: "interviewly-6f5b9.firebasestorage.app",
  messagingSenderId: "1055156308650",
  appId: "1:1055156308650:web:3029ebaa489e242d0bded3"
};


const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const provider = new GoogleAuthProvider()

export {auth, provider}