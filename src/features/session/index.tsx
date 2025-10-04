import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, AppStateStatus, Button, Text, View } from "react-native";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { auth, db } from "@/shared/firebase";
import { deleteDoc, doc, increment, onSnapshot, setDoc, updateDoc, runTransaction } from "firebase/firestore";
import type {TimerDoc, SessionSummary} from "@/shared/types/models";
import { alertError } from "@/shared/ui/alerts";
import {
    cancelOurScheduledPhaseEndNotifications,
    cancelScheduledNotification,
    scheduleLocalNotificationAt,
    showLocalNotificationNow,
} from "@/shared/notifications";
import {DurationPicker, TimerText, usePreciseCountdown} from "@/shared/components/TimerComponents";
import { sessionStyles as styles } from "@/shared/styles/SessionStyle";
import AppButton from "@/shared/components/AppButton";

// -------------------- types --------------------
export type Stage =
    | "session_setup"
    | "focus_setup"
    | "focus_running"
    | "challenge_setup"
    | "challenge_running";

// -------------------- utils --------------------
const genId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));
function splitSeconds(ms: number) {
    const sec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return {h, m, s};
}
function formatHMS(ms: number) {
    const { h, m, s } = splitSeconds(ms);
    return { h: pad2(h), m: pad2(m), s: pad2(s) };
}
function formatHumanTime(ms: number) {
    const { h, m, s } = splitSeconds(ms);
    return `${h > 0 ? `${h}h ` : ""}${m > 0 ? `${m}m ` : ""}${s}s`.trim();
}

function calcUsedMs(data: TimerDoc | null, now: number) {
    if (!data) return 0;
    const base = data.accumulatedMs || 0;
    if (data.runState === "running" && data.recentStartAt) return base + Math.max(0, now - data.recentStartAt);
    return base;
}
function calcRemainMs(data: TimerDoc | null, now: number) {
    if (!data) return 0;
    return Math.max(0, (data.targetDurMs || 0) - calcUsedMs(data, now));
}

function computeStageByRemain(s: TimerDoc | null, remainMs: number): Stage {
    if (!s) return "session_setup";
    const ended = Boolean(s.closedAt) || remainMs <= 0;
    if (s.mode === "focus") return ended ? "challenge_setup" : "focus_running";
    if (s.mode === "challenge") return ended ? "focus_setup" : "challenge_running";
    return "focus_setup";
}

const CHALLENGES = [
    "Take 10 deep breaths and focus on inhaling and exhaling.",
    "Stand up and stretch your neck, shoulders and wrists.",
    "Drink a glass of water and walk slowly for 1 minute.",
];
const pickChallenge = () => CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)];

// -------------------- component --------------------
export default function SessionScreenRefactored() {
    const navigation = useNavigation<any>();
    const isFocused = useIsFocused();

    // app state
    const appStateRef = useRef<AppStateStatus>(AppState.currentState);
    const [appActive, setAppActive] = useState(appStateRef.current === "active");
    useEffect(() => {
        const sub = AppState.addEventListener("change", (s) => {
            appStateRef.current = s;
            setAppActive(s === "active");
        });
        return () => sub.remove();
    }, []);

    // firestore session doc
    const [session, setSession] = useState<TimerDoc | null>(null);
    const [starting, setStarting] = useState(false);
    const [ending, setEnding] = useState(false);
    const [challengeDraft, setChallengeDraft] = useState<string | null>(null);

    // summaryId tracking
    const summaryIdRef = useRef<string | null>(null);

    // durations (picker states)
    const [focusH, setFocusH] = useState(0);
    const [focusM, setFocusM] = useState(0);
    const [focusS, setFocusS] = useState(0);
    const [challengeH, setChallengeH] = useState(0);
    const [challengeM, setChallengeM] = useState(0);
    const [challengeS, setChallengeS] = useState(0);

    // local stats tracking
    const [sumFocusMs, setSumFocusMs] = useState(0);
    const [sumChallenges, setSumChallenges] = useState(0);
    const [sumPoints, setSumPoints] = useState(0);

    // phase commit locking
    const committingRef = useRef(false);
    async function safeCommitPhase(s: TimerDoc) {
        if (committingRef.current) return;
        committingRef.current = true;
        try {
            await commitPhaseTx(s);
        } finally {
            committingRef.current = false;
        }
    }

    // notifications
    useEffect(() => {
        (async () => {
            try { await cancelOurScheduledPhaseEndNotifications(); } catch {}
        })();
    }, []);
    const scheduledIdRef = useRef<string | null>(null);
    const scheduledKeyRef = useRef<string | null>(null);
    const clearScheduledNotification = useCallback(async () => {
        if (scheduledIdRef.current) {
            try {
                await cancelScheduledNotification(scheduledIdRef.current);
            } catch {}
            scheduledIdRef.current = null;
        }
        scheduledKeyRef.current = null;
    }, []);
    const schedulePhaseEndNotification = useCallback((data: TimerDoc, logicalNow: number) => {
        const remain = calcRemainMs(data, logicalNow);
        if (data.closedAt || data.runState !== "running" || remain <= 0) return;
        const fireDate = new Date(logicalNow + remain);
        const key = `${data.phaseUid}:${fireDate.getTime()}`;
        if (scheduledKeyRef.current === key) return;

        const isFocus = data.mode === "focus";
        const title = isFocus ? "Focus finished" : "Challenge finished";
        const body = isFocus ? "Time to take a break." : "Start a new focus session?";
        (async () => {
            try {
                await clearScheduledNotification();
                scheduledIdRef.current = await scheduleLocalNotificationAt(
                    fireDate, title, body,
                    { type: 'phaseEnd', phaseUid: data.phaseUid }
                );
                scheduledKeyRef.current = key;
            } catch {}
        })();
    }, [clearScheduledNotification]);

    // subscribe current session
    useEffect(() => {
        const u = auth.currentUser;
        if (!u) return;

        (async () => {
            try { await clearScheduledNotification(); } catch {}
        })();

        const ref = doc(db, "users", u.uid, "sessions", "current");
        return onSnapshot(ref, (snap) => {
            const data = (snap.data() as TimerDoc) || null;
            setSession(data);
            summaryIdRef.current = data?.summaryId ?? null;
            if (data) schedulePhaseEndNotification(data, Date.now());
        });
    }, [clearScheduledNotification, schedulePhaseEndNotification]);

    // auto commit in case missed
    useEffect(() => {
        if (!session) return;
        const remain = calcRemainMs(session, Date.now());
        if (remain <= 0 && !session.closedAt) {
            safeCommitPhase(session).catch(() => {});
        }
    }, [session?.phaseUid]);

    // subscribe for summary updates
    useEffect(() => {
        const u = auth.currentUser;
        const sid = summaryIdRef.current ?? session?.summaryId ?? null;
        if (!u || !sid) return;

        const ref = doc(db, "users", u.uid, "sessions", sid);
        return onSnapshot(ref, (snap) => {
            const sum = (snap.data() as SessionSummary) || null;
            if (sum) {
                setSumFocusMs(sum.focusTotalMs ?? 0);
                setSumChallenges(sum.challengesDone ?? 0);
                setSumPoints(sum.pointsEarned ?? 0);
            } else {
                setSumFocusMs(0);
                setSumChallenges(0);
                setSumPoints(0);
            }
        });
    }, [session?.summaryId]);

    // -------------------- generic phase operations --------------------
    async function ensureSummary() {
        const u = auth.currentUser!;
        let sid = summaryIdRef.current ?? session?.summaryId ?? null;
        if (!sid) {
            sid = genId();
            await setDoc(doc(db, "users", u.uid, "sessions", sid), {
                sessionId: sid,
                startedAt: Date.now(),
                focusTotalMs: 0,
                challengesDone: 0,
                pointsEarned: 0,
            } as SessionSummary);
            summaryIdRef.current = sid;
        }
        return sid;
    }

    async function commitPhaseTx(s: TimerDoc) {
        const u = auth.currentUser!;
        const sessRef = doc(db, "users", u.uid, "sessions", "current");
        const summaryRef = doc(db, "users", u.uid, "sessions", (s.summaryId as string));
        const commitRef = doc(
            db, "users", u.uid, "sessions", (s.summaryId as string), "commits", (s.phaseUid as string)
        );

        await runTransaction(db, async (tx) => {
            const sessSnap = await tx.get(sessRef);
            const cur = sessSnap.data() as TimerDoc | undefined;
            if (!cur) throw new Error("missing session");
            if (cur.closedAt) return; // already closed → idempotent return

            const commitSnap = await tx.get(commitRef);
            if (commitSnap.exists()) return; // already committed → idempotent return

            const now = Date.now();
            const elapsed =
                cur.runState === "running" && cur.recentStartAt ? Math.max(0, now - cur.recentStartAt) : 0;
            const newAccum = Math.min(cur.targetDurMs, (cur.accumulatedMs || 0) + elapsed);

            tx.update(sessRef, {
                runState: "paused",
                recentStartAt: null,
                accumulatedMs: newAccum,
                closedAt: now,
            });

            if (cur.mode === "focus") {
                tx.update(summaryRef, { focusTotalMs: increment(newAccum) });
            } else {
                tx.update(summaryRef, { challengesDone: increment(1), pointsEarned: increment(10) });
            }

            tx.set(commitRef, {
                phaseUid: cur.phaseUid,
                ms: newAccum,
                mode: cur.mode,
                committedAt: now,
            });
        });
    }

    async function beginPhase(mode: "focus" | "challenge", totalMs: number, challengeText?: string | null) {
        try {
            await ensureSummary();
            await clearScheduledNotification();
            const tick = Date.now();
            await setDoc(doc(db, "users", auth.currentUser!.uid, "sessions", "current"), {
                summaryId: summaryIdRef.current,
                mode,
                runState: "running", // runState only valid in running phase
                recentStartAt: tick,
                targetDurMs: Math.max(1000, totalMs),
                accumulatedMs: 0,
                phaseUid: genId(),
                closedAt: null,
                challengeText: mode === "challenge" ? (challengeText ?? null) : null,
            } as TimerDoc);
            try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
        } catch (e: any) {
            alertError(e, "Failed to start phase");
        }
    }

    async function pausePhase() {
        if (!session || session.runState !== "running") return;
        try {
            countdownClear();
            const t = Date.now();
            const add = session.recentStartAt ? Math.max(0, t - session.recentStartAt) : 0;
            const newAccum = session.accumulatedMs + add;
            await clearScheduledNotification();
            await updateDoc(doc(db, "users", auth.currentUser!.uid, "sessions", "current"), {
                runState: "paused",
                recentStartAt: null,
                accumulatedMs: newAccum,
            });
            try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
        } catch (e: any) {
            alertError(e, "Failed to pause phase");
        }
    }

    async function resumePhase() {
        if (!session || session.runState !== "paused") return;
        try {
            await clearScheduledNotification();
            const tick = Date.now();
            await updateDoc(doc(db, "users", auth.currentUser!.uid, "sessions", "current"), {
                runState: "running",
                recentStartAt: tick,
            });
            try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
        } catch (e: any) {
            alertError(e, "Failed to resume phase");
        }
    }

    async function closePhaseAndCommit() {
        if (!session) return;
        try {
            countdownClear();
            await clearScheduledNotification();
            await safeCommitPhase(session);
        } catch (e: any) {
            alertError(e, "Failed to close phase");
        }
    }

    async function skipChallenge() {
        if (!session) return;
        try {
            await clearScheduledNotification();
            await updateDoc(doc(db, "users", auth.currentUser!.uid, "sessions", "current"), { mode: "idle" } as Partial<TimerDoc>);
        } catch (e: any) {
            alertError(e, "Failed to skip challenge");
        }
    }

    async function endSession() {
        if (!session) return;
        try {
            setEnding(true);
            await clearScheduledNotification();

            const u = auth.currentUser!;
            const sid = summaryIdRef.current ?? session.summaryId ?? null;
            if (sid) {
                try { await updateDoc(doc(db, "users", u.uid, "sessions", sid), { finishedAt: Date.now() }); } catch {}
            }
            await deleteDoc(doc(db, "users", u.uid, "sessions", "current"));

            // reset local stats
            summaryIdRef.current = null;

            if (!isFocused || !appActive) {
                try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
                try { await showLocalNotificationNow("Session ended", "Your focus session has ended."); } catch {}
            } else {
                try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
            }
        } catch (e: any) {
            alertError(e, "Failed to end session");
        } finally {
            setEnding(false);
        }
    }

    // -------------------- countdown --------------------
    const { remainMs, displaySec, clear: countdownClear } = usePreciseCountdown(
        {
            targetMs: session?.targetDurMs ?? 0,
            accumMs: session?.accumulatedMs ?? 0,
            runState: (session?.runState as any) ?? "paused",
            recentStartAt: session?.recentStartAt ?? null,
        },
        {
            onDone: async () => {
                if (!session) return;
                try {
                    await clearScheduledNotification();
                    await safeCommitPhase(session);

                    if (!isFocused || !appActive) {
                        try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
                        try {
                            await showLocalNotificationNow(
                                "Time’s up",
                                session.mode === "focus"
                                    ? "Focus finished. Ready for a quick challenge?"
                                    : "Challenge finished. Start a new focus session?"
                            );
                        } catch {}
                    }
                } catch (e) {}
            },
        }
    );

    // -------------------- derived --------------------
    const stage = useMemo(() => computeStageByRemain(session, remainMs), [session, remainMs]);
    const hms = useMemo(() => formatHMS(remainMs), [remainMs]);

    // --------------- UI derived texts ----------------
    const title =
        stage === "session_setup"
            ? "New Session"
            : stage === "focus_running" || stage === "focus_setup"
                ? "Focus Time"
                : "Break Time";

    const subtitle =
        stage === "session_setup"
            ? "Lock in... you got this!"
            : stage === "challenge_setup"
                ? "Nice work! Ready for a quick challenge?"
                : stage === "focus_setup"
                    ? "Tune the timer to your pace!"
                    : undefined;

    const tag =
        stage === "session_setup"
            ? "Let’s get started"
            : stage === "challenge_setup"
                ? "Time to take a break"
                : stage === "focus_setup"
                    ? "Quiet the noise"
                    : undefined;

    const challengeText = useMemo(() => {
        if (stage === "challenge_setup") return challengeDraft ?? "";
        if (stage === "challenge_running") return session?.challengeText;
        return undefined;
    }, [stage, challengeDraft, session?.challengeText]);

    const focusPaused = session?.mode === "focus" && session?.runState === "paused";
    const challengePaused = session?.mode === "challenge" && session?.runState === "paused";

    // -------------------- render helpers --------------------
    const renderRunningButtons = () => {
        if (stage === "focus_running")
            return (
                <>
                    <Button title={focusPaused ? "Resume" : "Pause"} onPress={focusPaused ? resumePhase : pausePhase} />
                    <Button title="Stop Focus" onPress={closePhaseAndCommit} />
                    <Button title={ending ? "Ending Session..." : "End Session"} onPress={endSession} disabled={ending} />
                </>
            );
        if (stage === "challenge_running")
            return (
                <>
                    <Button title={challengePaused ? "Resume" : "Pause"} onPress={challengePaused ? resumePhase : pausePhase} />
                    <Button title="Skip Challenge" onPress={skipChallenge} />
                    <Button title="Challenge Finished" onPress={closePhaseAndCommit} />
                    <Button title={ending ? "Ending Session..." : "End Session"} onPress={endSession} disabled={ending} />
                </>
            );
        return null;
    };

    function renderInfoCard() {
        if (stage === "session_setup") {
            return (
                <View style={styles.card}>
                    <Text style={styles.cardHeader}>Choose your challenges</Text>
                    <View style={{ height: 140 }} />
                </View>
            );
        }
        if (stage === "challenge_setup") {
            const text = challengeText || "";
            return (
                <View style={styles.card}>
                    <Text style={styles.cardHeader}>Challenge</Text>
                    <Text style={styles.cardChallengeContent}>{text}</Text>
                    <Text style={styles.cardChallengePoints}>+10 pts on completion</Text>
                </View>
            );
        }
        if (stage === "focus_setup") {
            return (
                <View style={styles.card}>
                    <Text style={styles.cardHeader}>Process so far</Text>
                    <View style={styles.cardInfoRow}>
                        <Text style={styles.cardInfoTitle}>Focus time total: </Text>
                        <Text style={styles.cardInfoText}>{formatHumanTime(sumFocusMs)}</Text>
                    </View>
                    <View style={styles.cardInfoRow}>
                        <Text style={styles.cardInfoTitle}>Challenges completed: </Text>
                        <Text style={styles.cardInfoText}>{sumChallenges}</Text>
                    </View>
                    <View style={styles.cardInfoRow}>
                        <Text style={styles.cardInfoTitle}>Points Earned: </Text>
                        <Text style={styles.cardInfoText}>{sumPoints}</Text>
                    </View>
                </View>
            );
        }
        return null;
    }

    function gotoGroupSetup() {
        const durationSec = focusH * 3600 + focusM * 60 + focusS;
        navigation.navigate("GroupSessionSetup", { durationSec });
    }

    // auto pick challenge when landing challenge_setup
    useEffect(() => {
        if (stage === "challenge_setup" && !challengeDraft) setChallengeDraft(pickChallenge());
    }, [stage, challengeDraft]);

    // -------------------- render --------------------
    return (
        <>
            {stage === "session_setup" || stage === "focus_setup" || stage === "challenge_setup" ? (
                <>
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerTag}>{tag}</Text>
                        <Text style={styles.headerTitle}>{title}</Text>
                        <Text style={styles.headerSubtitle}>{subtitle}</Text>
                    </View>

                    <View style={styles.pageItemContainer}>
                        {/* Duration pickers */}
                        {stage === "challenge_setup" ? (
                            <>
                                <Text style={styles.durationPickerTitle}>⏰Set Challenge Time</Text>
                                <DurationPicker
                                    h={challengeH} m={challengeM} s={challengeS}
                                    onChange={(h, m, s) => {
                                        setChallengeH(h);setChallengeM(m);setChallengeS(s);
                                    }}
                                />
                            </>
                        ) : (
                            <>
                                <Text style={styles.durationPickerTitle}>⏰Set Focus Time</Text>
                                <DurationPicker
                                    h={focusH} m={focusM} s={focusS}
                                    onChange={(h, m, s) => {
                                        setFocusH(h);setFocusM(m);setFocusS(s);
                                    }}
                                />
                            </>
                        )}

                        <View style={styles.divider} />

                        {/* Info Card */}
                        {renderInfoCard()}

                        {/* Buttons by setup stage */}
                        {stage === "session_setup" ? (
                            <View style={styles.ctaRow}>
                                <AppButton
                                    label={starting ? "Starting..." : "Start Solo"}
                                    onPress={async () => {
                                        try {
                                            setStarting(true);
                                            const totalMs = (focusH * 3600 + focusM * 60 + focusS) * 1000;
                                            await beginPhase("focus", totalMs);
                                        } finally {
                                            setStarting(false);
                                        }
                                    }}
                                    loading={starting}
                                />
                                <AppButton label={"Start Group"} onPress={gotoGroupSetup} />
                                <AppButton label={"Schedule"} disabled />
                            </View>
                        ) : stage === "focus_setup" ? (
                            <View style={styles.ctaRow}>
                                <AppButton
                                    label={starting ? "Starting..." : "Start Focus"}
                                    onPress={async () => {
                                        try {
                                            setStarting(true);
                                            const totalMs = (focusH * 3600 + focusM * 60 + focusS) * 1000;
                                            await beginPhase("focus", totalMs);
                                        } finally {
                                            setStarting(false);
                                        }
                                    }}
                                    loading={starting}
                                />
                                <AppButton label={"End Session"} onPress={endSession} loading={ending} />
                            </View>
                        ) : (
                            <View style={styles.ctaRow}>
                                <AppButton
                                    label={"Start Challenge"}
                                    onPress={() => {
                                        const totalMs = (challengeH * 3600 + challengeM * 60 + challengeS) * 1000;
                                        const text = challengeDraft ?? pickChallenge();
                                        setChallengeDraft(null);
                                        beginPhase("challenge", totalMs, text);
                                    }}
                                />
                                <AppButton label={"Skip Challenge"} onPress={skipChallenge} />
                                <AppButton label={"End Session"} onPress={endSession} loading={ending} />
                            </View>
                        )}
                    </View>
                </>
            ) : (
                // running
                <View style={styles.runningWrap}>
                    <Text style={styles.runningTitle}>{title}</Text>
                    {!!challengeText && (
                        <View style={styles.runningChallengeWrap}>
                            <Text style={styles.runningChallengeText}>{`Challenge: ${challengeText}`}</Text>
                        </View>
                    )}
                    <TimerText hms={hms} />
                    <View style={{ marginTop: 12 }}>{renderRunningButtons()}</View>
                </View>
            )}
        </>
    );
}
