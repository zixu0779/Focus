import { db, auth } from "@/shared/firebase";
import {
    doc,
    setDoc,
    getDoc,
    serverTimestamp,
    onSnapshot,
    collection,
    deleteDoc,
    runTransaction, getDocs, writeBatch
} from "firebase/firestore";
import {INVITE_TTL_MS} from "@/shared/constants";
import {inviteDocRef, inviteIndexDocRef, lobbyDocRef} from "@/features/session/group/groupSessionDocHelpers";

const generateInviteCode = () =>
    Math.random().toString(36).slice(2, 8).toUpperCase();

export function observeInvite(
    groupId: string,
    cb: (invite: { code: string; expiresAt: number; active: boolean; ownerId?: string } | null) => void
) {
    return onSnapshot(inviteDocRef(groupId), (snap) => {
        if (!snap.exists()) return cb(null);
        const d = snap.data() as any;
        cb({
            code: d.code,
            expiresAt: d.expiresAt,
            active: !!d.active,
            ownerId: d.ownerId ?? undefined,
        });
    });
}

export async function getOrCreateActiveInvite(groupId: string) {
    const ref = inviteDocRef(groupId);
    const now = Date.now();
    return await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists()) {
            const data = snap.data() as any;
            if (data.active && typeof data.expiresAt === "number" && data.expiresAt > now) {
                // if active and not expired, return existing
                return {
                    code: data.code as string,
                    expiresAt: data.expiresAt as number,
                    active: true,
                };
            }
        }
        // if not exist or expired, create new
        const code = generateInviteCode();
        const expiresAt = now + INVITE_TTL_MS;
        tx.set(ref, {
            code,
            expiresAt,
            active: true,
            ownerId: auth.currentUser?.uid ?? null,
            createdAt: serverTimestamp(),
        });
        tx.set(inviteIndexDocRef(code), {
            groupId,
            updatedAt: serverTimestamp(),
        });
        return { code, expiresAt, active: true };
    });
}

export async function refreshInvite(groupId: string) {
    const ref = inviteDocRef(groupId);
    const code = generateInviteCode();
    const expiresAt = Date.now() + INVITE_TTL_MS;
    await setDoc(ref, {
        code,
        expiresAt,
        active: true,
        ownerId: auth.currentUser?.uid ?? null,
        createdAt: serverTimestamp(),
    }, { merge: true });
    await setDoc(inviteIndexDocRef(code), { groupId: groupId, updatedAt: serverTimestamp() });

    return { code, expiresAt, active: true };
}

export async function markInviteExpired(groupId: string, code: string) {
    const ref = inviteDocRef(groupId);
    await setDoc(ref, {active: false, expiresAt: Date.now()}, { merge: true });
    await deleteDoc(inviteIndexDocRef(code));
}

export async function resolveGroupByInviteCode(code: string): Promise<string | null> {
    const snap = await getDoc(inviteIndexDocRef(code));
    if (!snap.exists()) return null;
    const data = snap.data() as any;
    const groupId = data?.groupId;
    return groupId ||  null;
}

export async function checkLobbyInviting(groupId: string): Promise<boolean> {
    const invRef = inviteDocRef(groupId);
    const inv = await getDoc(invRef);
    if (!inv.exists()) return false;
    const invData = inv.data() as any;
    return !(!invData.active || !invData.expiresAt || Date.now() > invData.expiresAt);
}

export function observeLobby(groupId: string, cb: (list: Array<{ uid: string; name?: string }>) => void) {
    const col = collection(db, "groups", groupId, "lobby");
    return onSnapshot(col, (snap) => {
        const list = snap.docs.map(d => ({ uid: d.id, ...(d.data() as any) }));
        cb(list);
    });
}

export async function removeAllLobbyMembers(gid: string): Promise<number> {
    let removed = 0;
    const membersCol = collection(db, "groups", gid, "lobby");

    const snap = await getDocs(membersCol);
    if (snap.empty) return removed;
    console.info(snap.docs, snap.size);
    try {
        const batch = writeBatch(db);
        snap.docs.forEach((d) =>
            batch.delete(d.ref));
        await batch.commit();
        removed = snap.size;
    } catch (e) {
        console.error("Error removing lobby members:", e);
    }
    return removed;
}

export async function joinLobby({ groupId, uid }: { groupId: string, uid: string | null }) {
    // get username
    if (!uid) return;
    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);
    const user = userSnap.exists() ? userSnap.data() as any : {};

    const meRef = lobbyDocRef(groupId, uid);
    await setDoc(meRef, {
        joinedAt: serverTimestamp(),
        name: user.nickName || user.username || null,
    }, { merge: true });
}

export async function leaveLobby({ groupId, uid }: { groupId: string, uid: string | null }) {
    if (!uid) return null;
    const meRef = lobbyDocRef(groupId, uid);
    await deleteDoc(meRef);
}

