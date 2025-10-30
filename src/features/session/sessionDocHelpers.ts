import { db } from "@/shared/firebase";
import { doc } from "firebase/firestore";

export const inviteIndexDocRef = (code: string) =>
    doc(db, "inviteIndex", code);

export const userDocRef = (uid: string) =>
    doc(db, "users", uid);

export const userSessionDocRef = (uid: string, sid: string) =>
    doc(db, "users", uid, "sessions", sid);

export const userSessionCommitDocRef = (uid: string, sid: string, commitId: string) =>
    doc(db, "users", uid, "sessions", sid, "commits", commitId);

export const userCurrentSessionDocRef = (uid: string) =>
    doc(db, "users", uid, "sessions", "current");

export const userGroupSessionDocRef = (uid: string, sid: string) =>
    doc(db, "users", uid, "group_sessions", sid);

export const userCurrentGroupSessionDocRef = (uid: string) =>
    doc(db, "users", uid, "state", "groupCurrent");

export const userLobbyGroupDocRef = (uid: string) =>
    doc(db, "users", uid, "state", "lobbyGroup");

export const groupDocRef = (groupId: string) =>
    doc(db, "groups", groupId);

export const groupSessionDocRef = (groupId: string, sid: string) =>
    doc(db, "groups", groupId, "sessions", sid);

export const groupSessionCommitDocRef = (groupId: string, sid: string, commitId: string) =>
    doc(db, "groups", groupId, "sessions", sid, "commits", commitId);

export const groupCurrentSessionDocRef = (groupId: string) =>
    doc(db, "groups", groupId, "sessions", "current");

export const groupSessionPresetDocRef = (groupId: string) =>
    doc(db, "groups", groupId, "sessions", "preset");

export const inviteDocRef = (groupId: string) =>
    doc(db, "groups", groupId, "sessions", "invite");

export const lobbyDocRef = (groupId: string, uid: string) =>
    doc(db, "groups", groupId, "lobby", uid);

export const challengePoolDocRef = (cid: string) =>
    doc(db, "challenge_pool", cid);