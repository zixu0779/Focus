import { auth, db } from "@/shared/firebase";
import { doc, getDoc, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";
import {validateUsername} from "@/shared/utils/validators";

export async function ensureUserDocLight() {
    const u = auth.currentUser;
    if (!u) return;

    const nextEmail       = u.email ?? u.providerData.find(p => p.email)?.email ?? null;
    const nextVerified    = typeof u.emailVerified === "boolean" ? u.emailVerified : undefined;
    const nextNick        = u.displayName ?? null;
    const nextPhoto       = u.photoURL ?? null;
    const nextProviders   = Array.from(new Set(u.providerData.map(p => p?.providerId).filter(Boolean)));

    const ref = doc(db, "users", u.uid);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
        // doc not exists
        const payload: Record<string, any> = {
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            ...(nextEmail ? { email: nextEmail } : {}),
            ...(nextVerified !== undefined ? { emailVerified: nextVerified } : {}),
            ...(nextNick ? { nickName: nextNick } : {}),
            ...(nextPhoto ? { photoURL: nextPhoto } : {}),
            ...(nextProviders.length ? { authProviders: nextProviders } : {}),
        };
        await setDoc(ref, payload, { merge: true });
        return;
    }

    // doc exists, check for updates
    const cur = snap.data() as any;
    const patch: Record<string, any> = {};

    if (nextEmail && nextEmail !== cur.email) patch.email = nextEmail;
    if (nextVerified !== undefined && nextVerified !== cur.emailVerified) patch.emailVerified = nextVerified;
    if (nextNick && nextNick !== cur.nickName) patch.nickName = nextNick;
    if (nextPhoto && nextPhoto !== cur.photoURL) patch.photoURL = nextPhoto;

    // providers
    const curProviders = Array.isArray(cur.authProviders) ? cur.authProviders : [];
    const changedProviders = JSON.stringify([...new Set(curProviders)].sort()) !== JSON.stringify([...new Set(nextProviders)].sort());
    if (nextProviders.length && changedProviders) patch.authProviders = nextProviders;

    if (Object.keys(patch).length) {
        patch.updatedAt = serverTimestamp();
        await setDoc(ref, patch, { merge: true });
    }
}

export function normalizeUsername(raw: string) {
    return raw.trim().toLowerCase();
}

export async function claimUsername(raw: string) {
    const u = auth.currentUser;
    if (!u) throw new Error("Not signed in");

    const slug = validateUsername(raw);  // protection

    const unameRef = doc(db, "usernames", slug);
    const exist = await getDoc(unameRef);
    if (exist.exists() && exist.data()?.uid !== u.uid) throw new Error("username exists");

    const userRef = doc(db, "users", u.uid);
    const userSnap = await getDoc(userRef);
    const old = userSnap.exists() ? (userSnap.data() as any).username : undefined;

    const batch = writeBatch(db);
    batch.set(unameRef, { uid: u.uid });
    if (old && old !== slug) batch.delete(doc(db, "usernames", old));
    batch.set(userRef, {
        username: slug,
        onboardingComplete: true,
        updatedAt: serverTimestamp(),
    }, { merge: true });

    await batch.commit();
    return slug;
}



export async function updateNickName(nickName: string) {
    const u = auth.currentUser;
    if (!u) throw new Error("Not signed in");
    await setDoc(doc(db, "users", u.uid), {
        nickName: nickName.trim(),
        updatedAt: serverTimestamp(),
    }, { merge: true });
}
