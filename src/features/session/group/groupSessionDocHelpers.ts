import { db } from "@/shared/firebase";
import { doc } from "firebase/firestore";

export type Scope =
    | { kind: "personal"; uid: string }
    | { kind: "group"; groupId: string; hostUid?: string; isHost?: boolean };

export function sessionDocRef(scope: Scope) {
    return scope.kind === "personal"
        ? doc(db, "users", scope.uid, "sessions", "current")
        : doc(db, "groups", scope.groupId, "sessions", "current");
}

export function summaryDocRef(scope: Scope, summaryId: string) {
    return scope.kind === "personal"
        ? doc(db, "users", (scope as any).uid, "sessions", summaryId)
        : doc(db, "groups", scope.groupId, "sessions", summaryId);
}

export function commitDocRef(scope: Scope, summaryId: string, phaseUid: string) {
    return scope.kind === "personal"
        ? doc(db, "users", (scope as any).uid, "sessions", summaryId, "commits", phaseUid)
        : doc(db, "groups", scope.groupId, "sessions", summaryId, "commits", phaseUid);
}

export const inviteDocRef = (groupId: string) =>
    doc(db, "groups", groupId, "sessions", "invite");

export const inviteIndexDocRef = (code: string) =>
    doc(db, "inviteIndex", code);

export const lobbyDocRef = (groupId: string, uid: string) =>
    doc(db, "groups", groupId, "lobby", uid);
