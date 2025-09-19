import {
    collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp,
    setDoc, where, writeBatch, increment, limit, orderBy
} from "firebase/firestore";
import { auth, db } from "@/shared/firebase";
import {GroupDoc, MembershipDoc, UserDoc, WithId} from "@/shared/types/models";

const groupsRef = () => collection(db, "groups");
const membershipsRef = () => collection(db, "memberships");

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

    const mRef = doc(db, "memberships", `${gRef.id}_${u.uid}`);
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

    const mRef = doc(db, "memberships", `${id}_${u.uid}`);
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

    const mRef = doc(db, "memberships", `${id}_${u.uid}`);
    const gRef = doc(db, "groups", id);

    const batch = writeBatch(db);
    batch.delete(mRef);
    batch.set(gRef, {
        updatedAt: serverTimestamp(),
        memberCount: increment(-1)
    }, { merge: true });
    await batch.commit();
}

// membership changed -> update a groupIds list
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

// export function subscribeGroupLeaderboard(
//     groupId: string,
//     cb: (rows: Array<WithId<MembershipDoc>>) => void,
//     onError?: (e: any) => void,
//     topN: number = 100
// ) {
//     const q = query(
//         membershipsRef(),
//         where("groupId", "==", groupId),
//         orderBy("points", "desc"),
//         limit(topN)
//     );
//
//     const unsub = onSnapshot(
//         q, (snap) => {
//             const rows = snap.docs.map(
//                 (d) => ({
//                     id: d.id, ...(d.data() as MembershipDoc)
//                 })
//             );
//             cb(rows);
//         },
//         onError
//     );
//     return unsub;
// }

export type LeaderboardRowWithUser = WithId<MembershipDoc> & {
    user?: Pick<UserDoc, "username" | "nickName" | "photoURL">;
};

const _userMiniCache = new Map<string, Pick<UserDoc, "username" | "nickName" | "photoURL">>();

export function subscribeGroupLeaderboardWithUsers(
    groupId: string,
    cb: (rows: Array<LeaderboardRowWithUser>) => void,
    onError?: (e: any) => void,
    topN: number = 100
) {
    const q = query(
        membershipsRef(),
        where("groupId", "==", groupId),
        orderBy("points", "desc"),
        limit(topN)
    );

    const unsub = onSnapshot(
        q,
        async (snap) => {
            const baseRows: Array<WithId<MembershipDoc>> = snap.docs.map(
                (d) => ({ id: d.id, ...(d.data() as MembershipDoc) })
            );

            // Replenish user cache
            const miss = Array.from(
                new Set(baseRows.map((r) => r.uid).filter(
                    (uid) => !_userMiniCache.has(uid)))
            );

            if (miss.length) {
                await Promise.all(
                    miss.map(async (uid) => {
                        const us = await getDoc(doc(db, "users", uid));
                        if (us.exists()) {
                            const u = us.data() as UserDoc;
                            _userMiniCache.set(uid, {
                                username: u.username,
                                nickName: u.nickName ?? null,
                                photoURL: u.photoURL ?? null,
                            });
                        } else {
                            _userMiniCache.set(uid, { username: uid, nickName: null, photoURL: null });
                        }
                    })
                );
            }

            const enriched: Array<LeaderboardRowWithUser> = baseRows.map((r) => ({
                ...r,
                user: _userMiniCache.get(r.uid),
            }));

            cb(enriched);
        },
        onError
    );

    return unsub;
}