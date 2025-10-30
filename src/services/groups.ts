import {
    collection, doc, getDoc, onSnapshot, query, serverTimestamp,
    where, writeBatch, increment,
    FieldPath
} from "firebase/firestore";
import { auth, db } from "@/shared/firebase";
import {GroupDoc, GroupSessionSummary, MembershipDoc, SessionSummary, UserDoc, WithId} from "@/shared/types/models";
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
        totalChallenges: 0,
        timeStudied: 0,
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
        rows.sort((a, b) => {
            const an = a.name ?? "";
            const bn = b.name ?? "";
            return an.localeCompare(bn, "en", { sensitivity: "base", numeric: true });
        });
        cb(rows);
    }, onError);

    return () => unsub();
}

// Return group members: a list consist of (uid + UserDoc)
export function subscribeGroupMembers(
    groupId: string,
    cb: (rows: Array<WithId<UserDoc>>) => void,
    onError?: (e: any) => void
) {
    const u = auth.currentUser;
    if (!u) { cb([]); return () => {}; }

    const q = query(membershipsRef(), where("groupId", "==", groupId));
    const unsub = onSnapshot(q, async (snap) => {
        const memberships = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as MembershipDoc),
        }));
        if (memberships.length === 0) { cb([]); return; }
        
        const userIds = [...new Set(memberships.map((m) => m.uid))];

        const rows: Array<WithId<UserDoc>> = [];
        await Promise.all(
            userIds.map(async (uid) => {
                const u = await getDoc(doc(db, "users", uid));
                if (u.exists())
                {
                    const data = u.data() as UserDoc;
                    rows.push({ id: u.id, ...data });
                }
            })
        );
        cb(rows);
    }, onError);

    return () => unsub();
}

// Return my sessions: a list consist of user solo sessions
export function subscribeMySoloSessions(
    userId: string,
    cb: (rows: Array<SessionSummary>) => void,
    onError?: (e: any) => void
) {
    const u = auth.currentUser;
    if (!u) { cb([]); return () => {}; }

    const sessionsRef = collection(db, "users", userId, "sessions");
    const unsub = onSnapshot(sessionsRef, async (snap) => {
        let sessions = snap.docs.map((d) => (d.data() as SessionSummary));
        if (sessions.length === 0) { cb([]); return; }
        sessions = sessions.filter(session => session.finishedAt !== undefined);
        cb(sessions);
    }, onError);

    return () => unsub();
}

// Return my sessions: a list consist of user group sessions
export function subscribeMyGroupSessions(
    userId: string,
    cb: (rows: Array<WithId<GroupSessionSummary>>) => void,
    onError?: (e: any) => void
) {
    const u = auth.currentUser;
    if (!u) { cb([]); return () => {}; }

    const sessionsRef = collection(db, "users", userId, "group_sessions");
    const unsub = onSnapshot(sessionsRef, async (snap) => {
        let sessions = snap.docs.map((d) => (d.data() as GroupSessionSummary));
        if (sessions.length === 0) { cb([]); return; }
        sessions = sessions.filter(session => session.finishedAt !== undefined);
        
        const rows: Array<WithId<GroupSessionSummary>> = [];
        await Promise.all(
            sessions.map(async (session) => {
                const u = await getDoc(doc(db, "groups", session.groupId));
                if (u.exists())
                {
                    const data = u.data().name as string;
                    rows.push({ id: data, ...session });
                }
            })
        );
        cb(rows);
    }, onError);

    return () => unsub();
}
