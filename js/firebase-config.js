// Replace with your Firebase project's configuration
const firebaseConfig = {
  apiKey: "__firebase_config.apiKey",
  authDomain: "__firebase_config.authDomain",
  projectId: "__firebase_config.projectId",
  storageBucket: "__firebase_config.storageBucket",
  messagingSenderId: "__firebase_config.messagingSenderId",
  appId: "__app_id"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firestore
const db = firebase.firestore();

// Initialize Auth
const auth = firebase.auth();

// Initial auth token (optional)
const initialAuthToken = "__initial_auth_token";

if (initialAuthToken) {
  auth.signInWithCustomToken(initialAuthToken).catch(function(error) {
    // Handle Errors here.
    var errorCode = error.code;
    var errorMessage = error.message;
    console.error("Error signing in with custom token:", errorCode, errorMessage);
  });
}
