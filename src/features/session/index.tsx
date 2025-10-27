import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {AppState, AppStateStatus, Button, ScrollView, Text, StyleSheet, View, TouchableOpacity} from "react-native";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { auth, db } from "@/shared/firebase";
import {
    deleteDoc,
    doc,
    increment,
    onSnapshot,
    setDoc,
    updateDoc,
    runTransaction,
    collection,
    getDoc
} from "firebase/firestore";
import {TimerDoc, SessionSummary, ChallengePool, Commit} from "@/shared/types/models";
import { alertError } from "@/shared/ui/alerts";
import {
    cancelOurScheduledPhaseEndNotifications,
    cancelScheduledNotification,
    scheduleLocalNotificationAt,
    showLocalNotificationNow,
} from "@/shared/notifications";
import {CircularTimer, DurationPicker, TimerText, usePreciseCountdown} from "@/shared/components/TimerComponents";
import { sessionStyles as styles } from "@/shared/styles/SessionStyle";
import AppButton from "@/shared/components/AppButton";
import {DEFAULT_CHALLENGES} from "@/shared/constants";
import AppCheckBox from "@/shared/components/AppCheckBox";
import {ExpandableCard} from "@/shared/components/ExpandableCard";
import {useNotice} from "@/shared/components/FloatingNotice";

// ---------------- types ----------------
export type Stage =
    | "session_setup"
    | "focus_setup"
    | "focus_running"
    | "challenge_setup"
    | "challenge_running";

// ---------------- utils ----------------
export const genId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));
export function splitSeconds(ms: number) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return {h, m, s};
}
export function formatHMS(ms: number) {
    const { h, m, s } = splitSeconds(ms);
    return { h: pad2(h), m: pad2(m), s: pad2(s) };
}
export function formatHumanTime(ms: number) {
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
    const ended = Boolean(s.closedAt);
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

// ---------------- component ----------------
export default function PersonalSession() {
    const navigation = useNavigation<any>();
    const isFocused = useIsFocused();
    const { show, showSticky } = useNotice();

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

    // session state
    const [session, setSession] = useState<TimerDoc | null>(null);
    const [starting, setStarting] = useState(false);
    const [ending, setEnding] = useState(false);

    // summaryId tracking
    const summaryIdRef = useRef<string | null>(null);

    // durations (picker states)
    const [focusH, setFocusH] = useState(0);
    const [focusM, setFocusM] = useState(0);
    const [focusS, setFocusS] = useState(0);
    const [challengeH, setChallengeH] = useState(0);
    const [challengeM, setChallengeM] = useState(0);
    const [challengeS, setChallengeS] = useState(0);

    // paused states
    const focusPaused = session?.mode === "focus" && session?.runState === "paused";
    const challengePaused = session?.mode === "challenge" && session?.runState === "paused";

    // local stats tracking
    const [sumFocusMs, setSumFocusMs] = useState(0);
    const [sumChallenges, setSumChallenges] = useState(0);
    const [sumPoints, setSumPoints] = useState(0);

    // challenge pool and selected subpool
    const [pool, setPool] = useState<ChallengePool[]>(DEFAULT_CHALLENGES);
    const [subpool, setSubpool] = useState<string[]>([]);
    const [selectedCIds, setSelectedCIds] = useState<Set<string>>(new Set());
    const cid2Challenge = useMemo(() => {
        const m = new Map<string, ChallengePool>();
        for (const c of pool) m.set(c.challengeId, c);
        return m;
    }, [pool]);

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

    useEffect(() => {
        const uid = auth.currentUser?.uid;
        if (!uid) return;

        (async () => {
            try {
                const ptrSnap = await getDoc(doc(db, "users", uid, "state", "groupCurrent"));
                if (!ptrSnap.exists()) return;

                const { groupId, sid } = ptrSnap.data() as any;
                if (!groupId || !sid) {
                    await deleteDoc(ptrSnap.ref); return;
                }

                const [curSnap, sumSnap] = await Promise.all([
                    getDoc(doc(db, "groups", groupId, "sessions", "current")),
                    getDoc(doc(db, "groups", groupId, "sessions", sid)),
                ]);
                const cur = curSnap.data() as any | undefined;
                const sum = sumSnap.data() as any | undefined;

                const stillActive =
                    !!cur &&
                    cur.summaryId === sid &&
                    !(sum && sum.finishedAt);

                if (stillActive) {
                    navigation.navigate("GroupSession", { groupId, sid, totalMs: 0 });
                } else {
                    await deleteDoc(doc(db, "users", uid, "state", "groupCurrent"));
                }
            } catch (e) {
                console.warn("restore group session failed", e);
            }
        })();
    }, [auth.currentUser?.uid]);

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
                setSubpool((sum as any).challengeSubpool ?? []);
            } else {
                setSumFocusMs(0); setSumChallenges(0); setSumPoints(0); setSubpool([]);
            }
        });
    }, [session?.summaryId]);

    // subscribe firebase challenge pool
    useEffect(() => {
        try {
            const ref = collection(db, "challenge_pool");
            return onSnapshot(ref, (snap) => {
                const items: ChallengePool[] = snap.docs.map((d) => {
                    const data = d.data() as any;
                    return {
                        challengeId: d.id,
                        challengeText: String(data?.challengeText ?? ""),
                        points: Number(data?.points ?? 0)
                    } as ChallengePool;
                });
                if (items.length) setPool(items);
            });
        } catch {}
    }, []);

    // ---------------- generic phase operations ----------------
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

            let pts = 0;
            if (cur.mode !== "focus") {
                const cid = (cur as any).challengeId as string | null | undefined;
                if (cid) {
                    const chRef = doc(db, "challenge_pool", cid);
                    const chSnap = await tx.get(chRef);
                    if (chSnap.exists()) {
                        const data = chSnap.data() as any;
                        const p = Number(data?.points);
                        if (Number.isFinite(p)) pts = p;
                    }
                }
            }

            tx.update(sessRef, {
                runState: "paused",
                recentStartAt: null,
                accumulatedMs: newAccum,
                closedAt: now,
            });

            if (cur.mode === "focus") {
                tx.update(summaryRef, { focusTotalMs: increment(newAccum) });
            } else {
                tx.update(summaryRef, { challengesDone: increment(1), pointsEarned: increment(pts) } as any);
            }

            tx.set(commitRef, {
                phaseUid: cur.phaseUid,
                ms: newAccum,
                mode: cur.mode,
                committedAt: now,
                points: pts,
            } as Commit);
        });
    }

    async function beginPhase(mode: "focus" | "challenge", totalMs: number, challengeId?: string | null) {
        if (totalMs <= 0) {
            show(`Cannot start with 0 ${mode} time`);
            return;
        }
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
                challengeId: mode === "challenge" ? (challengeId ?? null) : null,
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
            if (doneTimerRef.current) { clearTimeout(doneTimerRef.current); doneTimerRef.current = null; }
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
            navigation.replace("SessionReview", { kind: "personal", sid: session.summaryId });
            setEnding(false);
        }
    }

    function gotoGroupSetup() {
        navigation.navigate("GroupSetup", {
            focusH, focusM, focusS,
            challengePoolId: selectedCIds ?? null,
        });
    }

    // ---------------- countdown ----------------
    const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => {
        return () => {
            if (doneTimerRef.current) {
                clearTimeout(doneTimerRef.current);
                doneTimerRef.current = null;
            }
        };
    }, [(session as any)?.phaseUid]);
    const { remainMs, clear: countdownClear } = usePreciseCountdown(
        {
            targetMs: session?.targetDurMs ?? 0,
            accumMs: session?.accumulatedMs ?? 0,
            runState: (session?.runState as any) ?? "paused",
            recentStartAt: session?.recentStartAt ?? null,
        },
        {
            onDone: async () => {
                if (!session) return;
                // Delay 1s at 0s before committing
                if (doneTimerRef.current) { clearTimeout(doneTimerRef.current); doneTimerRef.current = null; }
                doneTimerRef.current = setTimeout(async () => {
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
                }, 1000);
            },
        }
    );

    // ---------------- derived states ----------------
    const stage = useMemo(() => computeStageByRemain(session, remainMs), [session, remainMs]);
    const hms = useMemo(() => formatHMS(remainMs), [remainMs]);

    // ---------------- challenge & pool ----------------
    const [challengeCandidate, setChallengeCandidate] = useState<ChallengePool | null>(null);
    const challengeText = useMemo(() => {
        if (stage === "challenge_setup") return challengeCandidate?.challengeText ?? "";
        if (stage === "challenge_running") {
            const cid = (session as any)?.challengeId ?? null;
            if (cid) return cid2Challenge.get(cid)?.challengeText;
        }
        return undefined;
    }, [stage, challengeCandidate, (session as any)?.challengeId, cid2Challenge]);
    // auto pick challenge candidate when entering challenge_setup
    useEffect(() => {
        if (stage === "challenge_setup") {
            if ((subpool?.length ?? 0) > 0 && !challengeCandidate) {
                const cid = subpool[Math.floor(Math.random() * subpool.length)];
                const ch = cid2Challenge.get(cid) || null;
                if (ch) setChallengeCandidate(ch);
            }
        } else {
            setChallengeCandidate(null);
        }
    }, [stage, subpool, pool, cid2Challenge, challengeCandidate]);

    // ---------------- UI derived texts ----------------
    const title =
        stage === "session_setup"
            ? "New Session"
            : stage === "focus_running" || stage === "focus_setup"
                ? "Focus Time"
                : "Challenge Time";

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

    // -------------------- render helpers --------------------
    const [containerY, setContainerY] = useState(0);
    const [topBlockH, setTopBlockH] = useState(0);
    const [ctaY, setCtaY] = useState(0);
    const visibleInfoH = Math.max(0, ctaY - containerY - topBlockH);

    const runningTitleBottomY = 180, challengeCardTop2CTA = 120;
    const [runningBox, setRunningBox] = useState<{ y: number; h: number }>({ y: 0, h: 0 });
    const runningChallengeCardTopY = useMemo(() => ctaY - challengeCardTop2CTA, [ctaY]);

    const renderCTAButtons = () => {
        const wrapCta = (children: React.ReactNode) => (
            <View style={styles.ctaStickyContainer}
                  onLayout={(e) => {
                      setCtaY(e.nativeEvent.layout.y);
                  }}>
                <View style={styles.ctaRow}>{children}</View>
            </View>
        );

        if (stage === "focus_running") {
            return wrapCta(
                <>
                    <View style={styles.btnCell}>
                        <AppButton label={focusPaused ? "Resume" : "Pause"}
                                   onPress={focusPaused ? resumePhase : pausePhase}/>
                    </View>
                    <View style={styles.btnCell}>
                        <AppButton label="End Focus" onPress={closePhaseAndCommit}/>
                    </View>
                    <View style={styles.btnCell}>
                        <AppButton label={ending ? "Ending Session..." : "End Session"} onPress={endSession}
                                   loading={ending}/>
                    </View>
                </>
            );
        }
        if (stage === "challenge_running") {
            return wrapCta(
                <>
                    <View style={styles.btnCell}>
                        <AppButton label={challengePaused ? "Resume" : "Pause"}
                                   onPress={challengePaused ? resumePhase : pausePhase}/>
                    </View>
                    <View style={styles.btnCell}>
                        <AppButton label="Skip Challenge" onPress={skipChallenge}/>
                    </View>
                    <View style={styles.btnCell}>
                        <AppButton label="Challenge Finished" onPress={closePhaseAndCommit} style={{paddingHorizontal: 10}}/>
                    </View>
                    <View style={styles.btnCell}>
                        <AppButton label={ending ? "Ending Session..." : "End Session"} onPress={endSession}
                                   loading={ending}/>
                    </View>
                </>
            );
        }
        if (stage === "session_setup") {
            return wrapCta(
                <>
                    <View style={styles.btnCell}>
                        <AppButton
                            label={"Start Solo"} loading={starting}
                            onPress={async () => {
                                if (focusH * 3600 + focusM * 60 + focusS <= 0) {
                                    show("Cannot start with 0 focus time");
                                    return;
                                }
                                try {
                                    setStarting(true);
                                    await persistSubpoolIfNeeded();
                                    const totalMs = (focusH * 3600 + focusM * 60 + focusS) * 1000;
                                    await beginPhase("focus", totalMs);
                                } finally {
                                    setStarting(false);
                                }
                            }}
                        />
                    </View>
                    <View style={styles.btnCell}>
                        <AppButton label={"Start Group"} onPress={gotoGroupSetup} />
                    </View>
                </>
            );
        }
        if (stage === "focus_setup") {
            return wrapCta(
                <>
                    <View style={styles.btnCell}>
                        <AppButton
                            label={"Start Focus"} loading={starting}
                            onPress={async () => {
                                try {
                                    setStarting(true);
                                    const totalMs = (focusH * 3600 + focusM * 60 + focusS) * 1000;
                                    await beginPhase("focus", totalMs);
                                } finally {
                                    setStarting(false);
                                }
                            }}
                        />
                    </View>
                    <View style={styles.btnCell}>
                        <AppButton label={"End Session"} onPress={endSession} loading={ending} />
                    </View>
                </>
            );
        }
        if (stage === "challenge_setup") {
            return wrapCta(
                <>
                    <View style={styles.btnCell}>
                        <AppButton
                            label={"Start Challenge"}
                            onPress={async () => {
                                const totalMs = (challengeH * 3600 + challengeM * 60 + challengeS) * 1000;
                                const cid = challengeCandidate ? challengeCandidate.challengeId : null;
                                await beginPhase("challenge", totalMs, cid);
                            }}
                        />
                    </View>
                    <View style={styles.btnCell}>
                        <AppButton label={"Skip Challenge"} onPress={skipChallenge} />
                    </View>
                    <View style={styles.btnCell}>
                        <AppButton label={"End Session"} onPress={endSession} loading={ending} />
                    </View>
                </>
            );
        }
        return null;
    };

    const renderChallengePicker = () => {
        const allChecked = selectedCIds.size === pool.length && pool.length > 0;
        return (
            <>
                <Text style={styles.cardHeader}>Choose your challenges</Text>
                <View style={styles.lightDivider} />
                <View style={{ height: visibleInfoH-140 }}>
                    <ScrollView>
                        {pool.map((c) => {
                            const checked = selectedCIds.has(c.challengeId);
                            return (
                                <View key={c.challengeId} style={styles.challengePickerRow}>
                                    <AppCheckBox
                                        value={checked} size={28}
                                        onValueChange={(v) => {
                                            setSelectedCIds((prev) => {
                                                const next = new Set(prev);
                                                if (v) next.add(c.challengeId); else next.delete(c.challengeId);
                                                return next;
                                            });
                                        }}
                                    />
                                    <Text style={styles.challengePickerRowText} numberOfLines={2}>{c.challengeText}</Text>
                                    <Text style={styles.challengePickerRowPoints}>{c.points} pts</Text>
                                </View>
                            );
                        })}
                    </ScrollView>
                </View>
                <View style={[styles.challengePickerRow, { height: "auto", marginBottom: 0 }]}>
                    <AppCheckBox
                        value={allChecked} size={28}
                        onValueChange={(v) => {
                            setSelectedCIds(() => {
                                if (!v) return new Set<string>();
                                return new Set<string>(pool.map(p => p.challengeId));
                            });
                        }}
                    />
                    <Text style={styles.challengePickerRowText}>Select All</Text>
                </View>
            </>
        );
    };

    const renderInfoCard = () => {
        const cardsWrap = (children: React.ReactNode) => (
            <View style={{ height: Math.max(0, visibleInfoH), overflow: 'hidden' }}>
                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.setupScrollContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {children}
                  </ScrollView>
            </View>
        );
        if (stage === "session_setup") {
            return cardsWrap(
                <View style={styles.card}>
                    {renderChallengePicker()}
                </View>
            );
        }
        if (stage === "challenge_setup") {
            const noPresetMsg = "No preset challenges were selected for this session.";
            const hasCandidate = Boolean(challengeCandidate);
            return cardsWrap(
                <>
                    <View style={styles.card}>
                        <Text style={styles.cardHeader}>Challenge</Text>
                        {hasCandidate ? (
                            <>
                                <Text style={styles.cardChallengeContent}>{challengeCandidate!.challengeText}</Text>
                                <Text style={styles.cardChallengePoints}>{`+${challengeCandidate!.points} pts on completion`}</Text>
                            </>
                        ) : (
                            <Text style={styles.cardChallengeContent}>{noPresetMsg}</Text>
                        )}
                    </View>
                    <ExpandableCard
                        title={"Progress so far"}
                        expanded={<>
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
                        </>}
                    />
                </>
            );
        }
        if (stage === "focus_setup") {
            return cardsWrap(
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
    };

    const renderDurationPickers = () => {
        if (stage === "challenge_setup") {
            return (
                <>
                    <DurationPicker
                        h={challengeH} m={challengeM} s={challengeS}
                        onChange={(h, m, s) => { setChallengeH(h); setChallengeM(m); setChallengeS(s); }}
                    />
                </>
            );
        }
        if (stage === "session_setup" || stage === "focus_setup") {
            return (
                <>
                    <DurationPicker
                        h={focusH} m={focusM} s={focusS}
                        onChange={(h, m, s) => { setFocusH(h); setFocusM(m); setFocusS(s); }}
                    />
                </>
            );
        }
    };

    const persistSubpoolIfNeeded = useCallback(async () => {
        const sid = await ensureSummary();
        const u = auth.currentUser!;
        await updateDoc(doc(db, "users", u.uid, "sessions", sid), {
            challengeSubpool: Array.from(selectedCIds),
        } as any);
    }, [selectedCIds]);

    // -------------------- render --------------------
    return (
        <View style={styles.screen}>
            {stage === "session_setup" || stage === "focus_setup" || stage === "challenge_setup" ? (
                <>
                    <View style={[styles.header, {marginRight: -20}]}>
                        <Text style={styles.headerTag}>{tag}</Text>
                        <Text style={styles.headerTitle}>{title}</Text>
                        <Text style={styles.headerSubtitle}>{subtitle}</Text>
                    </View>
                    <View style={[styles.pageItemContainer]}
                          onLayout={(e) => setContainerY(e.nativeEvent.layout.y)}>
                        <View style={{ paddingHorizontal: 28 }}
                              onLayout={(e) => setTopBlockH(e.nativeEvent.layout.height)}>
                            {renderDurationPickers()}
                            <View style={styles.divider}/>
                        </View>
                        {renderInfoCard()}
                    </View>
                </>
            ) : (
                <View style={styles.runningContainer}
                      pointerEvents="box-none"
                      onLayout={(e) => setRunningBox({
                          y: e.nativeEvent.layout.y,
                          h: e.nativeEvent.layout.height
                      })}>
                    <Text style={styles.runningTitle}>{title}</Text>
                    <View style={[styles.runningCircle,
                        { top: runningTitleBottomY, bottom: (runningBox.y + runningBox.h) - runningChallengeCardTopY}]}>
                        <CircularTimer
                            totalMs={session?.targetDurMs ?? 0}
                            remainMs={remainMs}
                            strokeWidth={18}
                        >
                            <TimerText hms={hms} />
                        </CircularTimer>
                    </View>
                    {stage === "challenge_running" && challengeText && (
                        // TODO: press to pop an alert
                        <View style={[styles.runningChallengeWrap, {top: runningChallengeCardTopY}]}>
                            <TouchableOpacity activeOpacity={0.8} onPress={() => showSticky(challengeText!)}>
                                <View style={styles.card}>
                                    <Text style={styles.cardHeader}>Challenge</Text>
                                    <Text style={styles.runningChallengeText} numberOfLines={1}>
                                        {challengeText}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            )}
                {renderCTAButtons()}
        </View>
    );
}

