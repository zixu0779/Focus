import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendEmailVerification,
    signOut as fbSignOut,
    reload,
    getIdToken,
    type User,
} from "firebase/auth";
import { auth } from "@/shared/firebase/core";
import AsyncStorage from "@react-native-async-storage/async-storage";

const RESEND_KEY = (uid: string) => `verify:lastSent:${uid}`;
const DEFAULT_RESEND_WINDOW_MS = 60_000;

export async function signUpWithEmail(email: string, password: string) {
    const c = await createUserWithEmailAndPassword(auth, email, password);
    await sendEmailVerification(c.user);
    await AsyncStorage.setItem(RESEND_KEY(c.user.uid), String(Date.now()));
    return c.user;
}

export async function signInWithEmail(email: string, password: string) {
    const c = await signInWithEmailAndPassword(auth, email, password);
    return c.user;
}

export async function sendVerificationEmail( user: User) {
    const key = RESEND_KEY(user.uid);
    const last = Number((await AsyncStorage.getItem(key)) || 0);
    const now = Date.now();

    if (now - last < DEFAULT_RESEND_WINDOW_MS) {
        const err: any = new Error("Too many requests (email verification already sent recently)");
        err.code = "auth/too-many-requests/verify-email";
        err.nextAllowedAt = last + DEFAULT_RESEND_WINDOW_MS;
        throw err;
    }

    await sendEmailVerification(user);
    await AsyncStorage.setItem(key, String(now));
}

export async function forceRefreshCurrentUser(): Promise<User | null> {
    const user = auth.currentUser;
    if (!user) return null;
    await reload(user);
    await getIdToken(user, true);
    return user;
}

export async function signOut() {
    await fbSignOut(auth);
}

export { auth };
