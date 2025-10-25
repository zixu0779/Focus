import {ChallengePool} from "@/shared/types/models";

export const DEFAULT_CHALLENGES: ChallengePool[] = [
    { challengeId: "breath-1", challengeText: "Take 10 deep breaths and focus on inhaling and exhaling.", points: 10 },
    { challengeId: "stretch-1", challengeText: "Stand up and stretch your neck, shoulders and wrists.", points: 10 },
    { challengeId: "water-walk-1", challengeText: "Drink a glass of water and walk slowly for 1 minute.", points: 10 },
];

export const INVITE_TTL_MS = 300000; // 5 minutes