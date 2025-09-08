export type UID = string;
export type GID = string;

export interface UserProfile {
    uid: UID;
    username: string;
    groupId?: GID;
    points: number;
    createdAt: number;
}

export interface Group {
    id: GID;
    name: string;
    ownerId: UID;
    members: UID[];
    createdAt: number;
}

export interface StudySession {
    id: string;
    groupId: GID;
    status: 'running'|'break'|'finished';
    startAt: number;
    durationMin: number;
    breakMin: number;
    phaseEndsAt: number;
}
