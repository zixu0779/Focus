import {GID, MembershipDoc, membershipId, UID, UserDoc, WithId} from "@/shared/types/models";
import {collection, doc, getDoc, limit, onSnapshot, orderBy, query, where} from "firebase/firestore";
import {db} from "@/shared/firebase";

export const membershipDocRef = (groupId: GID, uid: UID) => doc(db, "memberships", membershipId(groupId, uid));
export const membershipsRef = () => collection(db, "memberships");


export function subscribeMyMemberships(
    uid: UID | null | undefined,
    cb: (rows: Array<WithId<MembershipDoc>>) => void,
    onError?: (e: any) => void
) {
    if (!uid) { cb([]); return () => {}; }
    const q = query(membershipsRef(), where("uid", "==", uid));
    const unsub = onSnapshot(
        q,
        (snap) => {
            const rows = snap.docs.map((d) =>
                ({ id: d.id, ...(d.data() as MembershipDoc) }));
            cb(rows);
        },
        onError
    );
    return unsub;
}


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