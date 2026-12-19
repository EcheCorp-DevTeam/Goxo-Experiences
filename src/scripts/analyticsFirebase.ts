// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCQttVgMRbQ8Mn3xLPIHjOa--s8uWmxfuI",
  authDomain: "goxo-experiences.firebaseapp.com",
  projectId: "goxo-experiences",
  storageBucket: "goxo-experiences.firebasestorage.app",
  messagingSenderId: "312406877803",
  appId: "1:312406877803:web:9415fdbaaf73c2b57ab32e",
  measurementId: "G-KY15F17ZFG"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);