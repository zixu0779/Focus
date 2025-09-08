import { getAuth, signInAnonymously, onAuthStateChanged, updateProfile } from "firebase/auth";
import { db } from "./db";
import { doc, getDoc, setDoc } from "firebase/firestore";

export const auth = getAuth();

export async function anonSignIn(username?: string) {
    const cred = await signInAnonymously(auth);
    if (username) await updateProfile(cred.user, { displayName: username });
    const ref = doc(db, "users", cred.user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
        await setDoc(ref, {
            uid: cred.user.uid,
            username: username || `user_${cred.user.uid.slice(0, 5)}`,
            points: 0,
            createdAt: Date.now(),
        });
    }
    return cred.user;
}

export function watchAuth(cb: (u: any | null) => void) {
    return onAuthStateChanged(auth, cb);
}
