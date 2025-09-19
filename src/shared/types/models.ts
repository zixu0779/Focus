import type { Timestamp } from "firebase/firestore";

export type UID = string;
export type GID = string;

export type WithId<T> = T & { id: string };

export interface UserDoc {
    username: string;
    createdAt: Timestamp;
    updatedAt: Timestamp;

    nickName?: string | null;
    photoURL?: string | null;
    email?: string | null;
    emailVerified?: boolean;
    authProviders?: string[];
    lastActiveAt?: Timestamp | null;
}

export interface GroupDoc {
    name: string;
    ownerId: UID;
    createdAt: Timestamp,
    updatedAt: Timestamp,
    memberCount?: number
}

export type MembershipDoc = {
    groupId: string;
    uid: string;
    role: "owner" | "member";
    joinedAt: Timestamp;
    points: number;

    lastActiveAt?: Timestamp | null;
};

export type TimerStatus = "running" | "break";

export interface TimerDoc {
    id: "current";
    status: TimerStatus;
    startAt: number;
    durationMin: number;
    breakMin: number;
    phaseEndsAt: number;
    scope: "personal" | "group";

    serverNow?: any;
    userId?: string;          // set when scope === "personal"
    groupId?: string;         // set when scope === "group"
}
