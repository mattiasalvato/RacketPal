// Function to handle user login
function login() {
  const provider = new firebase.auth.GoogleAuthProvider();
  auth.signInWithPopup(provider)
    .then((result) => {
      // This gives you a Google Access Token. You can use it to access the Google API.
      const credential = result.credential;
      const token = credential.accessToken;
      // The signed-in user info.
      const user = result.user;

      // Check if user profile exists
      const userProfileRef = db.collection('artifacts').doc('__app_id').collection('users').doc(user.uid).collection('profile');
      userProfileRef.get().then((doc) => {
        if (doc.exists) {
          // Update last active
          userProfileRef.update({
            lastActive: new Date()
          });
          window.location.href = 'home_matchlist.html';
        } else {
          // Create a new profile
          userProfileRef.set({
            name: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            lastActive: new Date(),
            favoriteSport: 'Tennis', // Default value
            levels: {
              tennis: 'Beginner',
              padel: 'Beginner'
            },
            availability: ''
          }).then(() => {
            window.location.href = 'user_profile.html';
          });
        }
      });
    })
    .catch((error) => {
      // Handle Errors here.
      const errorCode = error.code;
      const errorMessage = error.message;
      // The email of the user's account used.
      const email = error.email;
      // The firebase.auth.AuthCredential type that was used.
      const credential = error.credential;
      console.error("Error during login:", errorCode, errorMessage);
    });
}

// Function to handle user logout
function logout() {
  auth.signOut().then(() => {
    // Sign-out successful.
    window.location.href = 'login.html';
  }).catch((error) => {
    // An error happened.
    console.error("Error during logout:", error);
  });
}

// Listen for auth state changes
auth.onAuthStateChanged(user => {
  if (user) {
    // User is signed in.
    console.log("User is signed in:", user);
    if(window.location.pathname.endsWith('login.html')) {
        window.location.href = "home_matchlist.html";
    }
  } else {
    // User is signed out.
    console.log("User is signed out");
    if(!window.location.pathname.endsWith('login.html')) {
        window.location.href = "login.html";
    }
  }
});
