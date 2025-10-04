import {
    collection, doc, getDoc, onSnapshot, query, serverTimestamp,
    where, writeBatch, increment
} from "firebase/firestore";
import { auth, db } from "@/shared/firebase";
import {GroupDoc, MembershipDoc, WithId} from "@/shared/types/models";
import {membershipDocRef, membershipsRef} from "@/services/memberships";

export const groupsRef = () => collection(db, "groups");

export async function createGroup(name: string) {
    const u = auth.currentUser;
    if (!u) throw new Error("Not signed in");
    const batch = writeBatch(db);

    const gRef = doc(groupsRef());
    batch.set(gRef, {
        name: name.trim(),
        ownerId: u.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        memberCount: 1,
    } as Partial<GroupDoc>);

    const mRef = membershipDocRef(gRef.id, u.uid);
    batch.set(mRef, {
        groupId: gRef.id,
        uid: u.uid,
        role: "owner",
        joinedAt: serverTimestamp(),
        points: 0,
    } as Partial<MembershipDoc>);

    batch.set(doc(db, "users", u.uid), {
        updatedAt: serverTimestamp()
    }, { merge: true });
    await batch.commit();
    return gRef.id;
}

// TODO: check if already joined
export async function joinGroup(groupId: string) {
    const u = auth.currentUser;
    if (!u) throw new Error("Not signed in");
    const id = groupId.trim();

    const gRef = doc(db, "groups", id);
    const gSnap = await getDoc(gRef);
    if (!gSnap.exists()) throw new Error("Group not found");

    const mRef = membershipDocRef(id, u.uid);
    const mSnap = await getDoc(mRef);
    if (mSnap.exists()) return;

    const batch = writeBatch(db);
    batch.set(mRef, {
        groupId: id,
        uid: u.uid,
        role: "member",
        joinedAt: serverTimestamp(),
        points: 0,
    } as Partial<MembershipDoc>);
    batch.set(gRef, {
        updatedAt: serverTimestamp(),
        memberCount: increment(1)
    }, { merge: true });
    await batch.commit();
}

// TODO: owner issues.
export async function leaveGroup(groupId: string) {
    const u = auth.currentUser;
    if (!u) throw new Error("Not signed in");
    const id = groupId.trim();

    const mRef = membershipDocRef(id, u.uid);
    const gRef = doc(db, "groups", id);

    const batch = writeBatch(db);
    batch.delete(mRef);
    batch.set(gRef, {
        updatedAt: serverTimestamp(),
        memberCount: increment(-1)
    }, { merge: true });
    await batch.commit();
}

// Return my groups: a list consist of (gid + GroupDoc)
export function subscribeMyGroups(
    cb: (rows: Array<WithId<GroupDoc>>) => void,
    onError?: (e: any) => void
) {
    const u = auth.currentUser;
    if (!u) { cb([]); return () => {}; }

    const q = query(membershipsRef(), where("uid", "==", u.uid));
    const unsub = onSnapshot(q, async (snap) => {
        const groupIds = snap.docs.map((d) => (d.data() as any).groupId as string);
        if (groupIds.length === 0) { cb([]); return; }

        const rows: Array<WithId<GroupDoc>> = [];
        await Promise.all(
            groupIds.map(async (gid) => {
                const g = await getDoc(doc(db, "groups", gid));
                if (g.exists())
                {
                    const data = g.data() as GroupDoc;
                    rows.push({ id: g.id, ...data });
                }
            })
        );
        cb(rows);
    }, onError);

    return () => unsub();
}
