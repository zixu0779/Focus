import type { Timestamp } from "firebase/firestore";

export type UID = string;
export type GID = string;
export const membershipId = (groupId: GID, uid: UID) => `${groupId}_${uid}`;

export type WithId<T> = T & { id: string };

export interface UserDoc {
    username: string;
    createdAt: Timestamp;
    updatedAt: Timestamp;
    title?: string;
    badge?: string;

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
    memberCount?: number,
    totalChallenges: number;
    timeStudied: number; // in minutes
}

export type MembershipDoc = {
    groupId: string;
    uid: string;
    role: "owner" | "member";
    joinedAt: Timestamp;
    points: number;

    lastActiveAt?: Timestamp | null;
};

export type RunState = "running" | "paused";

export interface TimerDoc {
    summaryId: string;
    mode: 'idle' | 'focus' | 'challenge';
    runState: RunState;
    recentStartAt: number | null;
    targetDurMs: number;
    accumulatedMs: number;

    phaseUid: string;
    closedAt?: number | null;
    challengeId?: string | null;
}

export interface SessionSummary {
    sessionId: string;
    startedAt: number;
    finishedAt?: number;
    focusTotalMs: number;
    challengesDone: number;
    pointsEarned: number;
    challengeSubpool: string[];
    photoUri?: string | null;
    desc?: string | null;
}

export interface ChallengePool {
    challengeId: string;
    challengeText: string;
    points: number
}

export interface GroupTimerDoc extends TimerDoc {
    // groupId: GID;
    hostId: UID;
}

export interface GroupSessionSummary extends SessionSummary {
    groupId: GID;
    hostId: UID;
    participants?: UID[];
}

export interface Commit {
    phaseUid: string;
    ms: number;  // total ms committed in this phase
    mode: 'idle' | 'focus' | 'challenge';
    committedAt: number;
    points: number;
}

export interface GroupUserSummary {
    uid: UID;

    joinedAt: number;
    leftAt?: number | null;

    focusTotalMs: number;
    challengesDone: number;
    pointsEarned: number;

    challengeSubpool?: string[];
}

