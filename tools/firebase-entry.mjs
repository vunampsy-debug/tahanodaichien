// Build one same-origin ES module, requested only when the player needs an account.
export {initializeApp} from "@firebase/app";
export {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence,
  browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, signInWithCredential,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail,
  updateProfile, onAuthStateChanged, signOut, connectAuthEmulator
} from "@firebase/auth";
