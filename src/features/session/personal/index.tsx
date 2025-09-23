import React, {useEffect, useMemo, useRef, useState} from "react";
import {AppState, AppStateStatus, Button, Text, View} from "react-native";
import {db, auth} from "@/shared/firebase";
import {deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, Timestamp} from "firebase/firestore";
import type {TimerDoc} from "@/shared/types/models";
import {alertError, alertInfo} from "@/shared/ui/alerts";
import {TICK_INTERVAL_MS} from "@/shared/constants";
import * as Haptics from "expo-haptics";
import Screen from "@/shared/components/Screen";
import {useIsFocused} from "@react-navigation/native";
import {showLocalNotificationNow} from "@/shared/notifications";
import DurationWheel, { TimerText } from "@/shared/components/WheelDurationPicker";
import {pad2} from "@/features/session";

const CHALLENGES = [
    "Take 10 deep breaths and focus on inhaling and exhaling.",
    "Stand up and stretch your neck, shoulders and wrists.",
    "Drink a glass of water and walk slowly for 1 minute.",
];
function pickChallenge() {
    return CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)];
}

type Props = {
    schedulePhaseEndNotification: (data: TimerDoc, logicalNow: number) => void;
    clearScheduledNotification: () => Promise<void> | void;
};

type ChallengeState =
    | { state: "idle"; text?: string; endsAt?: number }
    | { state: "running"; text: string; endsAt: number }
    | { state: "done"; text: string };

type Stage =
    | "session_setup"
    | "focus_setup"
    | "focus_running"
    | "challenge_setup"
    | "challenge_running";

export default function PersonalTimerScreen({ schedulePhaseEndNotification, clearScheduledNotification }: Props) {
    const isFocused = useIsFocused();
    const appStateRef = useRef<AppStateStatus>(AppState.currentState);
    const [appActive, setAppActive] = useState(appStateRef.current === "active");
    useEffect(() => {
        const sub = AppState.addEventListener("change", (s) => {
            appStateRef.current = s;
            setAppActive(s === "active");
        });
        return () => sub.remove();
    }, []);

    const [session, setSession] = useState<(TimerDoc & { serverNow?: Timestamp }) | null>(null);
    const [now, setNow] = useState(Date.now());
    const [starting, setStarting] = useState(false);
    const [ending, setEnding] = useState(false);
    const [challenge, setChallenge] = useState<ChallengeState>({ state: "idle" });
    const preparedForEndsAtRef = useRef<number | null>(null);

    const [focusH, setFocusH] = useState(0);
    const [focusM, setFocusM] = useState(0);
    const [focusS, setFocusS] = useState(0);
    const [challengeH, setChallengeH] = useState(0);
    const [challengeM, setChallengeM] = useState(0);
    const [challengeS, setChallengeS] = useState(0);

    // ticker
    const tickRef = useRef<number | null>(null);
    useEffect(() => {
        if (tickRef.current) return;
        tickRef.current = setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS) as unknown as number;
        return () => {
            if (tickRef.current) {
                clearInterval(tickRef.current);
                tickRef.current = null;
            }
        };
    }, []);

    // subscribe to personal timer doc
    useEffect(() => {
        const u = auth.currentUser;
        if (!u) return;

        // clear notifications when source changes
        (async () => { try { await clearScheduledNotification(); } catch {} })();

        const ref = doc(db, "users", u.uid, "timers", "current");
        return onSnapshot(ref, async (snap) => {
            const data = (snap.data() as (TimerDoc & { serverNow?: Timestamp })) || null;
            setSession(data);
            if (data) schedulePhaseEndNotification(data, Date.now());
        });
    }, [clearScheduledNotification, schedulePhaseEndNotification]);

    useEffect(() => {
        if (!session) {
            preparedForEndsAtRef.current = null;
            if (challenge.state !== "idle")
                setChallenge({ state: "idle" });
            return;
        }
        const ended = now >= session.phaseEndsAt;
        if (ended) {
            if (preparedForEndsAtRef.current !== session.phaseEndsAt) {
                preparedForEndsAtRef.current = session.phaseEndsAt;
                setChallenge({ state: "idle", text: pickChallenge() });
            }
        }
    }, [session, now]);

    // Frontend alert
    const lastFocusAlertAtRef = useRef<number | null>(null);
    const lastChallengeAlertAtRef = useRef<number | null>(null);

    useEffect(() => {
        if (!session) return;
        const ended = now >= session.phaseEndsAt;
        if (!ended) return;
        if (lastFocusAlertAtRef.current === session.phaseEndsAt) return;
        lastFocusAlertAtRef.current = session.phaseEndsAt;

        if (!isFocused || !appActive) {
            (async () => {
                try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
                try { await showLocalNotificationNow("Time’s up", "Focus finished. Ready for a quick challenge?"); } catch {}
            })();
        }
    }, [session, now, isFocused, appActive]);

    useEffect(() => {
        if (challenge.state !== "running") return;
        const ended = challenge.endsAt! <= now;
        if (!ended) return;
        if (lastChallengeAlertAtRef.current === challenge.endsAt) return;
        lastChallengeAlertAtRef.current = challenge.endsAt!;

        if (!isFocused || !appActive) {
            (async () => {
                try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
                try { await showLocalNotificationNow("Time’s up", "Challenge finished. Start a new focus session?"); } catch {}
            })();
        }
    }, [challenge, now, isFocused, appActive]);

    async function startFocus() {
        try {
            setStarting(true);
            const u = auth.currentUser!;
            const rawMs = (focusH * 3600 + focusM * 60 + focusS) * 1000;
            if (rawMs <= 0) {
                return alertInfo("Invalid Time", "Focus Time must be larger than 0 second.");
            }
            const focusTotalMs = Math.max(1000, rawMs);
            const durationMin = Math.max(1, Math.ceil(focusTotalMs / 60000));
            const phaseEndsAt = Date.now() + focusTotalMs;
            await setDoc(doc(db, "users", u.uid, "timers", "current"), {
                status: "running",
                startAt: Date.now(),
                durationMin,
                phaseEndsAt,
                scope: "personal",
                userId: u.uid,
                serverNow: serverTimestamp(),
            } as TimerDoc & { serverNow?: Timestamp });
            setChallenge({ state: "idle" });
            preparedForEndsAtRef.current = null;
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } catch (e: any) {
            alertError(e, "Failed to start session");
        } finally {
            setStarting(false);
        }
    }

    async function endSession() {
        if (!session) return;
        try {
            setEnding(true);
            const u = auth.currentUser!;
            await clearScheduledNotification();
            await deleteDoc(doc(db, "users", u.uid, "timers", "current"));
            setChallenge({ state: "idle" });
            preparedForEndsAtRef.current = null;
            if (!isFocused || !appActive) {
                try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
                try { await showLocalNotificationNow("Session ended", "Your focus session has ended."); } catch {}
            } else {
                try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
            }
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch (e: any) {
            alertError(e, "Failed to end session");
        } finally {
            setEnding(false);
        }
    }

    function startChallenge() {
        const text = (challenge.state === "idle" && challenge.text) ? challenge.text : pickChallenge();
        const rawMs = (challengeH * 3600 + challengeM * 60 + challengeS) * 1000;
        if (rawMs <= 0) return alertInfo("Invalid Time", "Challenge Time must be larger than 0 second.");
        const totalMs = Math.max(1000, rawMs);
        setChallenge({ state: "running", text, endsAt: Date.now() + totalMs });
    }

    function finishChallenge() {
        if (challenge.state !== "running") return;
        setChallenge({ state: "done", text: challenge.text });
    }

    // === Derived view state ===
    const isFocusActive = !!session && now < session.phaseEndsAt;
    const isFocusEnded = !!session && now >= session.phaseEndsAt;

    const focusRemainMs = isFocusActive ? (session!.phaseEndsAt - now) : 0;
    const challengeRemainMs = challenge.state === "running" ? Math.max(0, (challenge.endsAt! - now)) : 0;
    const challengeEnded = challenge.state === "running" && challengeRemainMs <= 0;

    let stage: Stage;
    if (!session) {
        stage = (challenge.state === "done") ? "focus_setup" : "session_setup";
    } else if (isFocusActive) {
        stage = "focus_running";
    } else if (challenge.state === "running" && !challengeEnded) {
        stage = "challenge_running";
    } else if (challenge.state === "idle") {
        stage = "challenge_setup";
    } else {
        stage = "focus_setup";
    }

    const hms = useMemo(() => {
        const ms = stage === "challenge_running" ? challengeRemainMs : focusRemainMs;
        const sec = Math.max(0, Math.floor(ms / 1000));
        const h = pad2(Math.floor(sec / 3600));
        const m = pad2(Math.floor((sec % 3600) / 60));
        const s = pad2(sec % 60);
        return `${h}:${m}:${s}`;
    }, [stage, challengeRemainMs, focusRemainMs]);

    const title = (
        stage === "session_setup" ? "New Session" :
            stage === "focus_setup" ? "Challenge complete!" :
                stage === "focus_running" ? "Focus Time" :
                    stage === "challenge_setup" ? "Nice work! Ready for a quick challenge?" :
                        "Challenge Time"
    );

    const challengeText = stage === "challenge_setup" ? (challenge.text ?? pickChallenge()) : undefined;

    const renderPrimaryButton = () => {
        if (stage === "session_setup" ) return (
            <Button title={starting ? "Starting..." : "Start Focus"} onPress={startFocus} disabled={starting} />
        );
        if (stage === "focus_setup") return (
            <>
                <Button title={starting ? "Starting Focus..." : "Start Focus"} onPress={startFocus} disabled={starting}/>
                <Button title={ending ? "Ending Session..." : "End Session"} onPress={endSession} disabled={ending}/>
            </>
        );
        if (stage === "focus_running") return (
            <Button title={ending ? "Ending Session..." : "End Session"} onPress={endSession} disabled={ending} />
        );
        if (stage === "challenge_setup") return (
            <>
                <Button title="Start Challenge" onPress={startChallenge} />
                <Button title={ending ? "Ending Session..." : "End Session"} onPress={endSession} disabled={ending} />
            </>
    );
        if (stage === "challenge_running") return (
            <>
                <Button title="Finish Challenge" onPress={finishChallenge} />
                <Button title={ending ? "Ending Session..." : "End Session"} onPress={endSession} disabled={ending} />
            </>
        );
    };

    // timing wheel props
    const wheelProps = (stage === "session_setup" || stage === "focus_setup")
        ? { label: "Set Focus Time", h: focusH, m: focusM, s: focusS,
            onChange: (h:number,m:number,s:number)=>{setFocusH(h);setFocusM(m);setFocusS(s);} }
        : stage === "challenge_setup"
            ? { label: "Set Challenge Time", h: challengeH, m: challengeM, s: challengeS,
                onChange: (h:number,m:number,s:number)=>{setChallengeH(h);setChallengeM(m);setChallengeS(s);} }
            : undefined;

    return (
        <Screen style={{ alignItems: "center", justifyContent: "center", gap: 12 }}>
            <Text style={{ fontSize: 18 }}>{title}</Text>

            {challengeText && (
                <View style={{ paddingHorizontal: 16, maxWidth: 520 }}>
                    <Text style={{ fontSize: 16 }}>{`Challenge: ${challengeText}`}</Text>
                </View>
            )}

            <TimerFace hms={hms} wheel={wheelProps} />

            <View style={{ marginTop: 8 }}>
                {renderPrimaryButton()}
            </View>
        </Screen>
    );
}

// Subcomponent
function TimerFace({ hms, wheel
}: {
    hms: string;
    wheel?: {
        label: string; h: number; m: number; s: number;
        onChange: (h:number,m:number,s:number)=>void }
}) {
    if (!wheel) return <TimerText hms={hms} />;
    return (
        <View style={{ width: "100%", maxWidth: 700 }}>
            <DurationWheel label={wheel.label} h={wheel.h} m={wheel.m} s={wheel.s}
                           onChange={wheel.onChange} />
        </View>
    );
}
