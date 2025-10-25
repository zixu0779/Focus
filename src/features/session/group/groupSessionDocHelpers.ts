import { db } from "@/shared/firebase";
import { doc } from "firebase/firestore";

export const inviteDocRef = (groupId: string) =>
    doc(db, "groups", groupId, "sessions", "invite");

export const inviteIndexDocRef = (code: string) =>
    doc(db, "inviteIndex", code);

export const lobbyDocRef = (groupId: string, uid: string) =>
    doc(db, "groups", groupId, "lobby", uid);
