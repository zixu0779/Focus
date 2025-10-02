import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, AppStateStatus, Button, Text, View } from "react-native";
import { auth, db } from "@/shared/firebase";
import { deleteDoc, doc, onSnapshot, setDoc } from "firebase/firestore";
import type { TimerDoc } from "@/shared/types/models";
import { alertError } from "@/shared/ui/alerts";
import { TICK_INTERVAL_MS } from "@/shared/constants";
import * as Haptics from "expo-haptics";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import {
    cancelScheduledNotification,
    scheduleLocalNotificationAt,
    showLocalNotificationNow,
} from "@/shared/notifications";
import { DurationPicker, TimerText } from "@/shared/components/TimerComponents";
import { sessionStyles as styles } from "@/shared/styles/SessionStyle";
import AppButton from "@/shared/components/AppButton";

// -------------------- utils --------------------
export function pad2(n: number) {
    return n < 10 ? `0${n}` : String(n);
}
// TODO: split into two func, one return h, m, s;
//  the other turn h, m, s to string with "xh ym zs" format
function formatHMSFromMs(ms: number) {
    const sec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h > 0 ? `${h}h ` : ""}${m > 0 ? `${m}m ` : ""}${s}s`;
}

// -------------------- challenge pool --------------------
const CHALLENGES = [
    "Take 10 deep breaths and focus on inhaling and exhaling.",
    "Stand up and stretch your neck, shoulders and wrists.",
    "Drink a glass of water and walk slowly for 1 minute.",
];
function pickChallenge() {
    return CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)];
}

// -------------------- types --------------------
type Stage =
    | "session_setup"
    | "focus_setup"
    | "focus_running"
    | "challenge_setup"
    | "challenge_running";

// -------------------- component --------------------
export default function SessionScreen() {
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
    const [now, setNow] = useState(Date.now());
    const [starting, setStarting] = useState(false);
    const [ending, setEnding] = useState(false);
    const [challengeDraft, setChallengeDraft] = useState<string | null>(null);

    // durations
    const [focusH, setFocusH] = useState(0);
    const [focusM, setFocusM] = useState(0);
    const [focusS, setFocusS] = useState(0);
    const [challengeH, setChallengeH] = useState(0);
    const [challengeM, setChallengeM] = useState(0);
    const [challengeS, setChallengeS] = useState(0);

    // pause states
    const [focusPaused, setFocusPaused] = useState(false);
    const [challengePaused, setChallengePaused] = useState(false);
    const focusPausedRemainRef = useRef(0);
    const challengePausedRemainRef = useRef(0);

    // session cumulative statistics
    const focusAccumMsRef = useRef(0);
    const challengeCountRef = useRef(0);
    // focus effective time tracking
    const focusActiveSinceRef = useRef<number | null>(null);
    const focusEffectiveMsRef = useRef(0);

    // ticker
    const tickRef = useRef<number | null>(null);
    useEffect(() => {
        if (tickRef.current) return;
        tickRef.current = setInterval(
            () => setNow(Date.now()),
            TICK_INTERVAL_MS
        ) as unknown as number;
        return () => {
            if (tickRef.current) {
                clearInterval(tickRef.current);
                tickRef.current = null;
            }
        };
    }, []);

    // notifications
    const scheduledIdRef = useRef<string | null>(null);

    const schedulePhaseEndNotification = useCallback(
        (data: TimerDoc, logicalNow: number) => {
            if (logicalNow >= data.phaseEndsAt) return;
            const fireDate = new Date(data.phaseEndsAt);
            const isFocus = data.mode === "focus";
            const title = isFocus ? "Focus finished" : "Challenge finished";
            const body = isFocus
                ? "Time to take a break."
                : "Start a new focus session?";
            (async () => {
                try {
                    scheduledIdRef.current = await scheduleLocalNotificationAt(
                        fireDate,
                        title,
                        body
                    );
                } catch {}
            })();
        },
        []
    );

    const clearScheduledNotification = useCallback(async () => {
        if (scheduledIdRef.current) {
            try {
                await cancelScheduledNotification(scheduledIdRef.current);
            } catch {}
            scheduledIdRef.current = null;
        }
    }, []);

    // subscribe to personal timer doc
    useEffect(() => {
        const u = auth.currentUser;
        if (!u) return;

        (async () => {
            try {
                await clearScheduledNotification();
            } catch {}
        })();

        const ref = doc(db, "users", u.uid, "timers", "current");
        return onSnapshot(ref, (snap) => {
            const data = (snap.data() as TimerDoc) || null;
            setSession(data);
            if (data) schedulePhaseEndNotification(data, Date.now());
        });
    }, [clearScheduledNotification, schedulePhaseEndNotification]);

    // Focus end
    const focusEndHandledAtRef = useRef<number | null>(null);
    useEffect(() => {
        if (!session) return;
        if (focusPaused) return;
        if (session.mode !== "focus") return;

        const ended = now >= session.phaseEndsAt;
        if (!ended) return;
        const endAt = session.phaseEndsAt;
        if (focusEndHandledAtRef.current === endAt) return;
        focusEndHandledAtRef.current = endAt;

        if (focusActiveSinceRef.current != null) {
            focusEffectiveMsRef.current += Math.max(
                0,
                endAt - focusActiveSinceRef.current
            );
            focusActiveSinceRef.current = null;
        }
        focusAccumMsRef.current += Math.max(0, focusEffectiveMsRef.current);
        focusEffectiveMsRef.current = 0;

        setChallengeDraft(pickChallenge());

        if (!isFocused || !appActive) {
            (async () => {
                try {
                    await Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success
                    );
                } catch {}
                try {
                    await showLocalNotificationNow(
                        "Time’s up",
                        "Focus finished. Ready for a quick challenge?"
                    );
                } catch {}
            })();
        }
    }, [session, now, focusPaused, isFocused, appActive]);

    // Challenge end：+1 count
    const challengeEndHandledAtRef = useRef<number | null>(null);
    useEffect(() => {
        if (!session) return;
        if (session.mode !== "challenge") return;
        if (challengePaused) return;
        const ended = now >= session.phaseEndsAt;
        if (!ended) return;
        const endAt = session.phaseEndsAt;
        if (challengeEndHandledAtRef.current === endAt) return;
        challengeEndHandledAtRef.current = endAt;

        if (!isFocused || !appActive) {
            (async () => {
                try {
                    await Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success
                    );
                } catch {}
                try {
                    await showLocalNotificationNow(
                        "Time’s up",
                        "Challenge finished. Start a new focus session?"
                    );
                } catch {}
            })();
        }
        challengeCountRef.current += 1;
        setNow(Date.now());
    }, [session, now, challengePaused, isFocused, appActive]);

    async function startFocus() {
        try {
            setStarting(true);
            const u = auth.currentUser!;
            const rawMs = (focusH * 3600 + focusM * 60 + focusS) * 1000;
            const focusTotalMs = Math.max(1000, rawMs);
            const phaseEndsAt = Date.now() + focusTotalMs;
            await setDoc(doc(db, "users", u.uid, "timers", "current"), {
                mode: "focus",
                startAt: Date.now(),
                phaseEndsAt,
                durationMs: focusTotalMs,
            } as TimerDoc);

            setFocusPaused(false);
            focusPausedRemainRef.current = 0;
            focusEffectiveMsRef.current = 0;
            focusActiveSinceRef.current = Date.now();

            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } catch (e: any) {
            alertError(e, "Failed to start session");
        } finally {
            setStarting(false);
        }
    }

    async function stopFocus() {
        if (!session) return;
        try {
            await clearScheduledNotification();
            const u = auth.currentUser!;
            const nowTs = Date.now();
            if (focusActiveSinceRef.current != null) {
                focusEffectiveMsRef.current += nowTs - focusActiveSinceRef.current;
                focusActiveSinceRef.current = null;
            }
            await setDoc(
                doc(db, "users", u.uid, "timers", "current"),
                { phaseEndsAt: nowTs },
                { merge: true }
            );
            setNow(Date.now());
            setFocusPaused(false);
            focusPausedRemainRef.current = 0;
            try {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch {}
        } catch (e: any) {
            alertError(e, "Failed to stop focus");
        }
    }

    async function pauseFocus() {
        if (!session) return;
        try {
            if (focusActiveSinceRef.current != null) {
                focusEffectiveMsRef.current += Date.now() - focusActiveSinceRef.current;
                focusActiveSinceRef.current = null;
            }

            focusPausedRemainRef.current = Math.max(0, session.phaseEndsAt - now);
            setFocusPaused(true);
            await clearScheduledNotification();
            try {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch {}
        } catch (e: any) {
            alertError(e, "Failed to pause focus");
        }
    }

    async function resumeFocus() {
        if (!session) return;
        try {
            const remain = Math.max(1000, focusPausedRemainRef.current || 0);
            const newEndsAt = Date.now() + remain;
            const u = auth.currentUser!;
            await setDoc(
                doc(db, "users", u.uid, "timers", "current"),
                { phaseEndsAt: newEndsAt },
                { merge: true }
            );
            setFocusPaused(false);
            focusPausedRemainRef.current = 0;
            focusActiveSinceRef.current = Date.now();
            setNow(Date.now());
            try {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch {}
        } catch (e: any) {
            alertError(e, "Failed to resume focus");
        }
    }

    function startChallenge() {
        const u = auth.currentUser!;
        const text = challengeDraft ?? pickChallenge();
        const rawMs = (challengeH * 3600 + challengeM * 60 + challengeS) * 1000;
        const totalMs = Math.max(1000, rawMs);
        const startAt = Date.now();
        const endsAt = startAt + totalMs;
        setDoc(doc(db, "users", u.uid, "timers", "current"), {
            mode: "challenge",
            startAt,
            phaseEndsAt: endsAt,
            durationMs: totalMs,
            challengeText: text,
        } as TimerDoc);
        setChallengePaused(false);
        challengePausedRemainRef.current = 0;
        setChallengeDraft(null);
    }

    function finishChallenge() {
        if (!session || session.mode !== "challenge") return;
        const u = auth.currentUser!;
        setDoc(
            doc(db, "users", u.uid, "timers", "current"),
            { phaseEndsAt: Date.now() },
            { merge: true }
        );
        setChallengePaused(false);
        challengePausedRemainRef.current = 0;
        setNow(Date.now());
    }

    function skipChallenge() {
        const u = auth.currentUser!;
        if (!session) return;
        setDoc(
            doc(db, "users", u.uid, "timers", "current"),
            { mode: "idle" } as Partial<TimerDoc>,
            { merge: true }
        );
        setChallengePaused(false);
        challengePausedRemainRef.current = 0;
    }

    function pauseChallenge() {
        if (!session || session.mode !== "challenge") return;
        challengePausedRemainRef.current = Math.max(
            0,
            session.phaseEndsAt - now
        );
        setChallengePaused(true);
        try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {}
    }

    function resumeChallenge() {
        if (!session || session.mode !== "challenge" || !challengePaused) return;
        const remain = Math.max(1000, challengePausedRemainRef.current || 0);
        const u = auth.currentUser!;
        setDoc(
            doc(db, "users", u.uid, "timers", "current"),
            { phaseEndsAt: Date.now() + remain },
            { merge: true }
        );
        setChallengePaused(false);
        challengePausedRemainRef.current = 0;
        setNow(Date.now());
        try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch {}
    }

    async function endSession() {
        if (!session) return;
        try {
            setEnding(true);
            const u = auth.currentUser!;
            await clearScheduledNotification();
            await deleteDoc(doc(db, "users", u.uid, "timers", "current"));
            focusAccumMsRef.current = 0;
            focusEffectiveMsRef.current = 0;
            focusActiveSinceRef.current = null;
            challengeCountRef.current = 0;
            setFocusPaused(false);
            focusPausedRemainRef.current = 0;
            setChallengePaused(false);
            challengePausedRemainRef.current = 0;
            if (!isFocused || !appActive) {
                try {
                    await Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Success
                    );
                } catch {}
                try {
                    await showLocalNotificationNow(
                        "Session ended",
                        "Your focus session has ended."
                    );
                } catch {}
            } else {
                try {
                    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                } catch {}
            }
        } catch (e: any) {
            alertError(e, "Failed to end session");
        } finally {
            setEnding(false);
        }
    }

    function gotoGroupSetup() {
        const durationSec = focusH * 3600 + focusM * 60 + focusS;
        navigation.navigate("GroupSessionSetup", { durationSec });
    }

    // derived states
    const mode = session?.mode;
    const inPhase = !!session && now < session.phaseEndsAt;

    let stage: Stage;
    if (!session) {
        stage = "session_setup";
    } else if (mode === "focus") {
        stage = focusPaused || inPhase ? "focus_running" : "challenge_setup";
    } else if (mode === "challenge") {
        stage = challengePaused || inPhase ? "challenge_running" : "focus_setup";
    } else {
        stage = "focus_setup";
    }

    // auto pick challenge when entering challenge_setup
    useEffect(() => {
        if (stage === "challenge_setup" && !challengeDraft) {
            setChallengeDraft(pickChallenge());
        }
    }, [stage, challengeDraft]);

    const hms = useMemo(() => {
        let ms = 0;
        if (stage === "challenge_running") {
            ms = challengePaused
                ? challengePausedRemainRef.current
                : Math.max(0, (session?.phaseEndsAt ?? 0) - now);
        } else if (stage === "focus_running") {
            ms = focusPaused
                ? focusPausedRemainRef.current
                : Math.max(0, (session?.phaseEndsAt ?? 0) - now);
        }
        const sec = Math.max(0, Math.floor(ms / 1000));
        const h = pad2(Math.floor(sec / 3600));
        const m = pad2(Math.floor((sec % 3600) / 60));
        const s = pad2(sec % 60);
        return { h, m, s };
    }, [stage, session?.phaseEndsAt, now, focusPaused, challengePaused]);

    const title =
        stage === "session_setup"
            ? "New Session"
            : stage === "focus_running" || stage === "focus_setup"
                ? "Focus Time"
                : stage === "challenge_setup" || stage === "challenge_running"
                    ? "Break Time"
                    : undefined;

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

    const renderRunningButtons = () => {
        if (stage === "focus_running")
            return (
                <>
                    <Button
                        title={focusPaused ? "Resume" : "Pause"}
                        onPress={focusPaused ? resumeFocus : pauseFocus}
                    />
                    <Button title="Stop Focus" onPress={stopFocus} />
                    <Button
                        title={ending ? "Ending Session..." : "End Session"}
                        onPress={endSession}
                        disabled={ending}
                    />
                </>
            );
        if (stage === "challenge_running")
            return (
                <>
                    <Button
                        title={challengePaused ? "Resume" : "Pause"}
                        onPress={challengePaused ? resumeChallenge : pauseChallenge}
                    />
                    <Button title="Skip Challenge" onPress={skipChallenge} />
                    <Button title="Challenge Finished" onPress={finishChallenge} />
                    <Button
                        title={ending ? "Ending Session..." : "End Session"}
                        onPress={endSession}
                        disabled={ending}
                    />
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
                        <Text style={styles.cardInfoText}>
                            {formatHMSFromMs(focusAccumMsRef.current)}
                        </Text>
                    </View>
                    <View style={styles.cardInfoRow}>
                        <Text style={styles.cardInfoTitle}>Challenges completed: </Text>
                        <Text style={styles.cardInfoText}>{challengeCountRef.current}</Text>
                    </View>
                    <View style={styles.cardInfoRow}>
                        <Text style={styles.cardInfoTitle}>Points Earned: </Text>
                        {/*TODO: points tracking*/}
                        <Text style={styles.cardInfoText}>{}</Text>
                    </View>
                </View>
            );
        }
        return null;
    }

    return (
        <>
            {stage === "session_setup" || stage === "focus_setup" || stage === "challenge_setup" ? (
                <>
                    {/* Hero Card Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerTag}>{tag}</Text>
                        <Text style={styles.headerTitle}>{title}</Text>
                        <Text style={styles.headerSubtitle}>{subtitle}</Text>
                    </View>

                    <View style={styles.pageItemContainer}>
                        {/* Set Time */}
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

                        {/* Info Card varies by stage */}
                        {renderInfoCard()}

                        {/* Buttons */}
                        {stage === "session_setup" ? (
                            <View style={styles.ctaRow}>
                                <AppButton label={"Start Solo"} onPress={startFocus} loading={starting} />
                                <AppButton label={"Start Group"} onPress={gotoGroupSetup} />
                                <AppButton label={"Schedule"} disabled />
                            </View>
                        ) : stage === "focus_setup" ? (
                            <View style={styles.ctaRow}>
                                <AppButton label={"Start Focus"} onPress={startFocus} loading={starting} />
                                <AppButton label={"End Session"} onPress={endSession} loading={ending} />
                            </View>
                        ) : (
                            <View style={styles.ctaRow}>
                                <AppButton label={"Start Challenge"} onPress={startChallenge} />
                                <AppButton label={"Skip Challenge"} onPress={skipChallenge} />
                                <AppButton label={"End Session"} onPress={endSession} loading={ending} />
                            </View>
                        )}
                    </View>
                </>
            ) : (
                // focus_running || challenge_running
                <View style={styles.runningWrap}>
                    <Text style={styles.runningTitle}>{title}</Text>
                    {!!challengeText && (
                        <View style={styles.runningChallengeWrap}>
                            <Text style={styles.runningChallengeText}>
                                {`Challenge: ${challengeText}`}
                            </Text>
                        </View>
                    )}
                    <TimerText hms={hms} />
                    <View style={{ marginTop: 12 }}>{renderRunningButtons()}</View>
                </View>
            )}
        </>
    );
}
