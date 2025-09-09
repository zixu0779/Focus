import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
    getAuth,
    initializeAuth,
    signInAnonymously,
    onAuthStateChanged,
    updateProfile,
    getReactNativePersistence
} from "firebase/auth";
import { firebaseApp } from "./app";
import { db } from "./db";
import { doc, getDoc, setDoc } from "firebase/firestore";

export const auth = initializeAuth(firebaseApp, {
            persistence: getReactNativePersistence(AsyncStorage),
        });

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
