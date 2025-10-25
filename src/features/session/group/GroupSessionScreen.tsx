import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, AppStateStatus, ScrollView, Text, View } from "react-native";
import { useIsFocused, useNavigation, useRoute } from "@react-navigation/native";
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
    getDoc
} from "firebase/firestore";
import {
    TimerDoc,
    SessionSummary,
    ChallengePool,
    Commit,
    GroupSessionSummary,
    GroupTimerDoc
} from "@/shared/types/models";
import { alertError } from "@/shared/ui/alerts";
import {
    cancelOurScheduledPhaseEndNotifications,
    cancelScheduledNotification,
    scheduleLocalNotificationAt,
    showLocalNotificationNow,
} from "@/shared/notifications";
import { CircularTimer, DurationPicker, TimerText, usePreciseCountdown } from "@/shared/components/TimerComponents";
import { sessionStyles as styles } from "@/shared/styles/SessionStyle";
import AppButton from "@/shared/components/AppButton";
import { ExpandableCard } from "@/shared/components/ExpandableCard";
import {DEFAULT_CHALLENGES} from "@/shared/constants";

// ---------------- types ----------------
export type Stage =
    | "focus_setup"
    | "focus_running"
    | "challenge_setup"
    | "challenge_running";

type RouteParams = {
    groupId: string;
    sid: string; // group session id
    totalMs: number;
};

// ---------------- utils ----------------
const genId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function pickRandom<T>(arr: T[]): T | null {
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const idx = Math.floor(Math.random() * arr.length);
    return (arr[idx] ?? null) as T | null;
}

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));
function splitSeconds(ms: number) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return { h, m, s };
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

function computeStageByRemain(s: TimerDoc | null, _remainMs: number): Stage {
    if (!s) return "focus_setup"; // 没有 current 文档时，先停在 setup，避免空跑导致 0s
    const ended = Boolean(s.closedAt);
    if (s.mode === "focus") return ended ? "challenge_setup" : "focus_running";
    if (s.mode === "challenge") return ended ? "focus_setup" : "challenge_running";
    return "focus_setup";
}

// ---------------- component ----------------
export default function GroupSession() {
    const nav = useNavigation<any>();
    const route = useRoute<any>();
    const { groupId, sid, totalMs } = (route.params || {}) as RouteParams;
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

    // session state（group current）
    const [session, setSession] = useState<TimerDoc | null>(null);
    const [starting, setStarting] = useState(false);
    const [ending, setEnding] = useState(false);

    // durations (picker states)
    const { h, m, s } = splitSeconds(totalMs);
    const [focusH, setFocusH] = useState(h);
    const [focusM, setFocusM] = useState(m);
    const [focusS, setFocusS] = useState(s);
    const [challengeH, setChallengeH] = useState(0);
    const [challengeM, setChallengeM] = useState(0);
    const [challengeS, setChallengeS] = useState(0);

    // paused states
    const focusPaused = session?.mode === "focus" && session?.runState === "paused";
    const challengePaused = session?.mode === "challenge" && session?.runState === "paused";

    // group summary stats tracking
    const [sumFocusMs, setSumFocusMs] = useState(0);
    const [sumChallenges, setSumChallenges] = useState(0);
    const [sumPoints, setSumPoints] = useState(0);

    // challenge subpool (来自 GroupSessionSummary；为空则回退 DEFAULT_CHALLENGES)
    const [subpool, setSubpool] = useState<ChallengePool[]>(DEFAULT_CHALLENGES);

    const cid2Challenge = useMemo(() => {
        const m = new Map<string, ChallengePool>();
        for (const c of subpool) m.set(c.challengeId, c);
        return m;
    }, [subpool]);

    // --- host id cache (one-per group, avoid repeated reads) ---
    const hostIdRef = useRef<string | null>(null);
    const [hostReady, setHostReady] = useState(false);
    // optimistic running
    const optimisticRef = useRef<{ startAt: number; totalMs: number } | null>(null);
    useEffect(() => {
        let mounted = true;
        (async () => {
            if (!groupId) return;
            try {
                const id = await getGroupOwnerId(groupId);
                if (mounted) {
                    hostIdRef.current = id ?? null;
                    setHostReady(true);
                }
            } catch {}
        })();
        return () => {
            mounted = false;
        };
    }, [groupId]);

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
            try {
                await cancelOurScheduledPhaseEndNotifications();
            } catch {}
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
        const title =
            stage === "focus_running" || stage === "focus_setup"
                ? "Focus Time"
                : "Challenge Time";
        const body = isFocus ? "Time to take a break." : "Start a new focus session?";
        (async () => {
            try {
                await clearScheduledNotification();
                scheduledIdRef.current = await scheduleLocalNotificationAt(
                    fireDate,
                    title,
                    body,
                    { type: "phaseEnd", phaseUid: data.phaseUid }
                );
                scheduledKeyRef.current = key;
            } catch {}
        })();
    }, [clearScheduledNotification]);

    // ----------- permissions (host vs participant) -----------
    const currentUid = auth.currentUser?.uid;
    const isHost = useMemo(() => {
        if (!currentUid || !hostReady) return false;
        return hostIdRef.current === currentUid;
    }, [currentUid, hostReady]);

    // ---------------- Firestore subscriptions (GROUP PATHS) ----------------
    const autoStartedRef = useRef(false);
    useEffect(() => {
        if (autoStartedRef.current) return;
        if (!hostReady || !isHost) return;
        if (!groupId || !sid) return;

        const ms = Number(totalMs);
        if (!session && ms > 0) {
            autoStartedRef.current = true;
            optimisticRef.current = { startAt: Date.now(), totalMs: ms };
            beginPhase("focus", ms).catch(() => {
                optimisticRef.current = null;
                autoStartedRef.current = false;
            });
        }
    }, [hostReady, isHost, session, totalMs, groupId, sid]);

    // current (groups/{gid}/sessions/current)
    const pointerSetRef = useRef(false);
    useEffect(() => {
        if (!groupId || !sid) return;

        (async () => {
            try {
                await clearScheduledNotification();
            } catch {}
        })();

        const ref = doc(db, "groups", groupId, "sessions", "current");
        return onSnapshot(ref, (snap) => {
            const data = (snap.data() as TimerDoc) || null;
            setSession(data);
            if (data) {
                optimisticRef.current = null;
                if ((data as any).summaryId && currentUid && !pointerSetRef.current) {
                    setMyGroupPointer(groupId, (data as any).summaryId).catch(() => {});
                    pointerSetRef.current = true;
                }
                schedulePhaseEndNotification(data, Date.now());
            }
        });
    }, [groupId, sid, clearScheduledNotification, schedulePhaseEndNotification]);

    // auto commit only by host
    useEffect(() => {
        if (!session) return;
        const remain = calcRemainMs(session, Date.now());
        if (remain <= 0 && !session.closedAt && isHost) {
            safeCommitPhase(session).catch(() => {});
        }
    }, [session?.phaseUid, isHost]);

    // summary (groups/{gid}/sessions/{sid})
    useEffect(() => {
        if (!groupId || !sid) return;
        const ref = doc(db, "groups", groupId, "sessions", sid);
        return onSnapshot(ref, (snap) => {
            const sum = (snap.data() as GroupSessionSummary) || null; // group summary
            if (sum) {
                setSumFocusMs(sum.focusTotalMs ?? 0);
                setSumChallenges(sum.challengesDone ?? 0);
                setSumPoints(sum.pointsEarned ?? 0);
                if (sum.finishedAt) {
                    clearMyGroupPointer().catch(() => {});
                    if (!isHost) nav.replace("PersonalHome");
                }
                if (subpool) return;
                const spIds = (sum as any).challengeSubpool ?? [];
                const sp = spIds
                    .map((cid: string) => DEFAULT_CHALLENGES.find((ch) => ch.challengeId === cid))
                    .filter(Boolean) as ChallengePool[];
                setSubpool(sp.length ? sp : DEFAULT_CHALLENGES);
            } else {
                setSumFocusMs(0);
                setSumChallenges(0);
                setSumPoints(0);
                setSubpool(DEFAULT_CHALLENGES);
            }
        });
    }, [groupId, sid]);


    // ---------------- group helpers ----------------
    function myGroupPtrRef(uid: string) {
        return doc(db, "users", uid, "state", "groupCurrent");
    }
    async function setMyGroupPointer(groupId: string, sid: string) {
        const uid = auth.currentUser?.uid;
        if (!uid) return;
        await setDoc(myGroupPtrRef(uid), { groupId, sid, updatedAt: Date.now() }, { merge: true });
    }
    async function clearMyGroupPointer() {
        const uid = auth.currentUser?.uid;
        if (!uid) return;
        try { await deleteDoc(myGroupPtrRef(uid)); } catch {}
    }

    // --- user history helpers ---
    function userGroupSessionRef(uid: string, sid: string) {
        return doc(db, "users", uid, "group_sessions", sid);
    }
    async function syncGroupSummaryToUser(groupId: string, sid: string, finishedAt: number) {
        try {
            const sumSnap = await getDoc(doc(db, "groups", groupId, "sessions", sid));
            if (!sumSnap.exists()) return;
            const sum = sumSnap.data() as GroupSessionSummary;
            const hostId = (sum as any).hostId as string | undefined;
            const participants = Array.isArray((sum as any).participants) ? (sum as any).participants as string[] : [];
            const base = {
                groupId: groupId,
                hostId: hostId ?? null,
                participants: participants,
                sessionId: sid,
                startedAt: (sum as any).startedAt ?? null,
                finishedAt: finishedAt,
                focusTotalMs: (sum as any).focusTotalMs ?? 0,
                challengesDone: (sum as any).challengesDone ?? 0,
                pointsEarned: (sum as any).pointsEarned ?? 0,
                challengeSubpool: (sum as any).challengeSubpool ?? [],
            };
            const ref = userGroupSessionRef(auth.currentUser!.uid, sid);
            await setDoc(ref, base, { merge: true });

        } catch (e) {
            // 忽略历史写入失败，不阻断结束流程
            console.warn("syncGroupSummaryToUser failed", e);
        }
    }

    async function getGroupOwnerId(groupId: string): Promise<string | null> {
        try {
            const gsnap = await getDoc(doc(db, "groups", groupId));
            if (!gsnap.exists()) return null;
            const g = gsnap.data() as any;
            return (g.ownerId ?? null) as string | null;
        } catch {
            return null;
        }
    }

    async function ensureGroupSummary() {
        if (!groupId || !sid) throw new Error("missing groupId or sid");
        const hostId = hostIdRef.current as string;

        await setDoc(
            doc(db, "groups", groupId, "sessions", sid),
            {
                groupId,
                hostId,
                sessionId: sid,
                startedAt: Date.now(),
                // 用 increment(0) 确保字段存在但不重置累计值
                focusTotalMs: increment(0),
                challengesDone: increment(0),
                pointsEarned: increment(0),
            } as any,
            { merge: true }
        );
    }

    async function commitPhaseTx(s: TimerDoc) {
        if (!groupId || !sid) throw new Error("missing groupId or sid");

        const currentRef = doc(db, "groups", groupId, "sessions", "current");
        const summaryRef = doc(db, "groups", groupId, "sessions", sid);
        const commitRef = doc(db, "groups", groupId, "sessions", sid, "commits", s.phaseUid as string);

        await runTransaction(db, async (tx) => {
            const sessSnap = await tx.get(currentRef);
            const cur = sessSnap.data() as TimerDoc | undefined;
            if (!cur) throw new Error("missing group current");
            if (cur.closedAt) return;

            const commitSnap = await tx.get(commitRef);
            if (commitSnap.exists()) return;

            const now = Date.now();
            const elapsed = cur.runState === "running" && cur.recentStartAt ? Math.max(0, now - cur.recentStartAt) : 0;
            const newAccum = Math.min(cur.targetDurMs, (cur.accumulatedMs || 0) + elapsed);

            let pts = 0;
            if (cur.mode !== "focus") {
                const cid = (cur as any).challengeId as string | null | undefined;
                if (cid) {
                    const sumSnap = await tx.get(summaryRef);
                    const sumData = sumSnap.data() as any;
                    const raw = sumData?.challengeSubpool ?? [];
                    if (Array.isArray(raw)) {
                        if (raw.length > 0 && typeof raw[0] === "string") {
                            const found = DEFAULT_CHALLENGES.find((c) => c.challengeId === cid);
                            const p = Number(found?.points);
                            if (Number.isFinite(p)) pts = p;
                        } else {
                            const found = raw.find((c: any) => c?.challengeId === cid);
                            const p = Number(found?.points);
                            if (Number.isFinite(p)) pts = p;
                        }
                    }
                }
            }
            tx.update(currentRef,  {
                runState: "paused",
                recentStartAt: null,
                accumulatedMs: newAccum,
                closedAt: now,
            });

            if (cur.mode === "focus") {
                tx.set(
                    summaryRef,
                    { focusTotalMs: increment(newAccum) } as any,
                    { merge: true }
                );
            } else {
                tx.set(
                    summaryRef,
                    { challengesDone: increment(1), pointsEarned: increment(pts) } as any,
                    { merge: true }
                );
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
        if (!isHost) return;
        try {
            await ensureGroupSummary();
            await clearScheduledNotification();
            const tick = Date.now();
            const hostId = hostIdRef.current as string;
            await setDoc(doc(db, "groups", groupId, "sessions", "current"), {
                hostId: hostId,
                summaryId: sid,
                mode,
                runState: "running",
                recentStartAt: tick,
                targetDurMs: Math.max(1000, totalMs),
                accumulatedMs: 0,
                phaseUid: genId(),
                closedAt: null,
                challengeId: mode === "challenge" ? challengeId ?? null : null,
            } as GroupTimerDoc );
            await setMyGroupPointer(groupId, sid);

            try {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            } catch {}
        } catch (e: any) {
            alertError(e, "Failed to start phase");
        }
    }

    async function pausePhase() {
        if (!isHost || !session || session.runState !== "running") return;
        try {
            countdownClear();
            const t = Date.now();
            const add = session.recentStartAt ? Math.max(0, t - session.recentStartAt) : 0;
            const newAccum = session.accumulatedMs + add;
            await clearScheduledNotification();
            await updateDoc(doc(db, "groups", groupId, "sessions", "current"), {
                runState: "paused",
                recentStartAt: null,
                accumulatedMs: newAccum,
            });
            try {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch {}
        } catch (e: any) {
            alertError(e, "Failed to pause phase");
        }
    }

    async function resumePhase() {
        if (!isHost || !session || session.runState !== "paused") return;
        try {
            await clearScheduledNotification();
            const tick = Date.now();
            await updateDoc(doc(db, "groups", groupId, "sessions", "current"), {
                runState: "running",
                recentStartAt: tick,
            });
            try {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch {}
        } catch (e: any) {
            alertError(e, "Failed to resume phase");
        }
    }

    async function closePhaseAndCommit() {
        if (!isHost || !session) return;
        try {
            if (doneTimerRef.current) {
                clearTimeout(doneTimerRef.current);
                doneTimerRef.current = null;
            }
            countdownClear();
            await clearScheduledNotification();
            await safeCommitPhase(session);
        } catch (e: any) {
            alertError(e, "Failed to close phase");
        }
    }

    async function skipChallenge() {
        if (!isHost || !session) return;
        try {
            await clearScheduledNotification();
            await updateDoc(doc(db, "groups", groupId, "sessions", "current"), { mode: "idle" } as Partial<TimerDoc>);
        } catch (e: any) {
            alertError(e, "Failed to skip challenge");
        }
    }

    async function endSession() {
        if (!session) return;
        try {
            setEnding(true);
            await clearScheduledNotification();

            const finishedAt = Date.now();
            if (isHost) {
                try {
                    await updateDoc(doc(db, "groups", groupId, "sessions", sid), { finishedAt });
                } catch (e: any) { console.error(e, "Failed to end session"); }
                try {
                    await deleteDoc(doc(db, "groups", groupId, "sessions", "current"));
                } catch (e: any) { console.error(e, "Failed to delete current session"); }
            } else {
                // participants also update theirs
            }
            await syncGroupSummaryToUser(groupId, sid, finishedAt);
            await clearMyGroupPointer().catch(() => {});
            nav.replace("PersonalHome");

            if (!isFocused || !appActive) {
                try {
                    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                } catch {}
                try {
                    await showLocalNotificationNow("Session ended", "The group session has ended.");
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

    // ---------------- countdown ----------------
    const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => {
        return () => {
            if (doneTimerRef.current) {
                clearTimeout(doneTimerRef.current);
                doneTimerRef.current = null;
            }
        };
    }, [((session as any) || {}).phaseUid]);
    const { remainMs, clear: countdownClear } = usePreciseCountdown(
        {
            targetMs: session?.targetDurMs ?? optimisticRef.current?.totalMs ?? 0,
            accumMs: session?.accumulatedMs ?? 0,
            runState: (session?.runState as any) ?? (optimisticRef.current ? "running" : "paused"),
            recentStartAt: session?.recentStartAt ?? optimisticRef.current?.startAt ?? null,
        },
        {
            onDone: async () => {
                if (!session) return;
                // Delay 1s at 0s before committing
                if (doneTimerRef.current) {
                    clearTimeout(doneTimerRef.current);
                    doneTimerRef.current = null;
                }
                doneTimerRef.current = setTimeout(async () => {
                    try {
                        await clearScheduledNotification();
                        if (isHost) {
                            await safeCommitPhase(session);
                        }
                        if (!isFocused || !appActive) {
                            try {
                                await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                            } catch {}
                            try {
                                await showLocalNotificationNow(
                                    "Time’s up",
                                    session.mode === "focus" ? "Focus finished. Ready for a quick challenge?" : "Challenge finished. Start a new focus session?"
                                );
                            } catch {}
                        }
                    } catch (e) {}
                }, 1000);
            },
        }
    );

    // ---------------- derived states ----------------
    const stage = useMemo(() => {
        if (!session && optimisticRef.current) return "focus_running" as Stage;
        return computeStageByRemain(session, remainMs);
    }, [session, remainMs]);
    const hms = useMemo(() => formatHMS(remainMs), [remainMs]);

    // ---------------- challenge ----------------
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
            if (isHost && !challengeCandidate) {
                const picked = pickRandom(subpool);
                if (picked) setChallengeCandidate(picked);
            }
        } else {
            setChallengeCandidate(null);
        }
    }, [stage, isHost, subpool, challengeCandidate]);

    // ---------------- UI derived texts ----------------
    const title =
        stage === "focus_running" || stage === "focus_setup"
            ? "Focus Time"
            : "Challenge Time";

    const subtitle =
        stage === "challenge_setup"
            ? (isHost ? "Nice work! Ready for a quick challenge?" : "Host is setting the challenge duration…")
            : stage === "focus_setup"
                ? (isHost ? "Tune the timer to your pace!" : "Host is setting the focus duration…")
                : undefined;

    const tag =
        stage === "challenge_setup"
            ? "Time to take a break"
            : stage === "focus_setup"
                ? "Quiet the noise"
                : undefined;

    // -------------------- render helpers --------------------
    const [containerY, setContainerY] = useState(0);
    const [topBlockH, setTopBlockH] = useState(0);
    const [ctaY, setCtaY] = useState(0);
    const [contentH, setContentH] = useState(0);
    const visibleInfoH = Math.max(0, ctaY - containerY - topBlockH);
    const canScroll = contentH > visibleInfoH;

    const runningTitleBottomY = 180,
        challengeCardTop2CTA = 120;
    const [runningBox, setRunningBox] = useState<{ y: number; h: number }>({ y: 0, h: 0 });
    const runningChallengeCardTopY = useMemo(() => ctaY - challengeCardTop2CTA, [ctaY]);

    const renderCTAButtons = () => {
        const wrapCta = (children: React.ReactNode) => (
            <View
                style={styles.ctaStickyContainer}
                onLayout={(e) => {
                    setCtaY(e.nativeEvent.layout.y);
                }}
            >
                <View style={styles.ctaRow}>{children}</View>
            </View>
        );

        if (stage === "focus_running") {
            if (isHost) {
                return wrapCta(
                    <>
                        <View style={styles.btnCell}>
                            <AppButton label={focusPaused ? "Resume" : "Pause"} onPress={focusPaused ? resumePhase : pausePhase} />
                        </View>
                        <View style={styles.btnCell}>
                            <AppButton label="End Focus" onPress={closePhaseAndCommit} />
                        </View>
                        <View style={styles.btnCell}>
                            <AppButton label={ending ? "Ending Session..." : "End Session"} onPress={endSession} loading={ending} />
                        </View>
                    </>
                );
            }
            // participants
            return wrapCta(
                <>
                    <View style={styles.btnCell}>
                        <AppButton label={"Leave Session"} onPress={endSession} />
                    </View>
                </>
            );
        }
        if (stage === "challenge_running") {
            if (isHost) {
                return wrapCta(
                    <>
                        <View style={styles.btnCell}>
                            <AppButton label={challengePaused ? "Resume" : "Pause"} onPress={challengePaused ? resumePhase : pausePhase} />
                        </View>
                        <View style={styles.btnCell}>
                            <AppButton label="Skip Challenge" onPress={skipChallenge} />
                        </View>
                        <View style={styles.btnCell}>
                            <AppButton label="Challenge Finished" onPress={closePhaseAndCommit} />
                        </View>
                        <View style={styles.btnCell}>
                            <AppButton label={ending ? "Ending Session..." : "End Session"} onPress={endSession} loading={ending} />
                        </View>
                    </>
                );
            }
            return wrapCta(
                <>
                    <View style={styles.btnCell}>
                        <AppButton label={"Leave Session"} onPress={endSession} />
                    </View>
                </>
            );
        }
        if (stage === "focus_setup") {
            if (isHost) {
                return wrapCta(
                    <>
                        <View style={styles.btnCell}>
                            <AppButton
                                label={"Start Focus"}
                                loading={starting || !hostReady}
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
            return wrapCta(
                <>
                    <View style={styles.btnCell}>
                        <AppButton label={"Leave Session"} onPress={endSession} />
                    </View>
                </>
            );
        }
        if (stage === "challenge_setup") {
            if (isHost) {
                return wrapCta(
                    <>
                        <View style={styles.btnCell}>
                            <AppButton
                                label={"Start Challenge"} loading={!hostReady}
                                onPress={async () => {
                                    const totalMs = (challengeH * 3600 + challengeM * 60 + challengeS) * 1000;
                                    const cid = challengeCandidate ? challengeCandidate.challengeId : null;
                                    setChallengeCandidate(null);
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
            return wrapCta(
                <>
                    <View style={styles.btnCell}>
                        <AppButton label={"Leave Session"} onPress={endSession} />
                    </View>
                </>
            );
        }
        // session_setup 不再渲染任何个人初始化按钮
        return null;
    };

    const renderInfoCard = () => {
        const cardsWrap = (children: React.ReactNode) => (
            <ScrollView
                scrollEnabled={canScroll}
                bounces={canScroll}
                overScrollMode={canScroll ? "always" : "never"}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.setupScrollContent}
                onContentSizeChange={(_w, h) => setContentH(h)}
                nestedScrollEnabled
            >
                {children}
            </ScrollView>
        );

        if (stage === "challenge_setup") {
            const noPresetMsg = isHost
                ? "No preset challenges were selected for this session."
                : "Host is setting the challenge…";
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
                        expanded={
                            <>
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
                            </>
                        }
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
        // session_setup 不再渲染个人挑战选择器
        return null;
    };

    const renderDurationPickers = () => {
        if (stage === "challenge_setup") {
            return (
                <>
                    <Text style={styles.durationPickerTitle}>⏰Set Challenge Time</Text>
                    {isHost ? (
                        <DurationPicker
                            h={challengeH}
                            m={challengeM}
                            s={challengeS}
                            onChange={(h, m, s) => {
                                setChallengeH(h);
                                setChallengeM(m);
                                setChallengeS(s);
                            }}
                        />
                    ) : (
                        <Text style={styles.cardChallengeContent}>Host is setting the challenge duration…</Text>
                    )}
                </>
            );
        }
        if (stage === "focus_setup") {
            return (
                <>
                    <Text style={styles.durationPickerTitle}>⏰Set Focus Time</Text>
                    {isHost ? (
                        <DurationPicker
                            h={focusH}
                            m={focusM}
                            s={focusS}
                            onChange={(h, m, s) => {
                                setFocusH(h);
                                setFocusM(m);
                                setFocusS(s);
                            }}
                        />
                    ) : (
                        <Text style={styles.cardChallengeContent}>Host is setting the focus duration…</Text>
                    )}
                </>
            );
        }
    };

    // -------------------- render --------------------
    return (
        <View style={styles.screen}>
            {stage === "focus_setup" || stage === "challenge_setup" ? (
                <>
                    <View style={styles.header}>
                        <Text style={styles.headerTag}>{tag}</Text>
                        <Text style={styles.headerTitle}>{title}</Text>
                        <Text style={styles.headerSubtitle}>{subtitle}</Text>
                    </View>
                    <View style={[styles.pageItemContainer]} onLayout={(e) => setContainerY(e.nativeEvent.layout.y)}>
                        <View style={{ paddingHorizontal: 28 }} onLayout={(e) => setTopBlockH(e.nativeEvent.layout.height)}>
                            {renderDurationPickers()}
                            <View style={styles.divider} />
                        </View>
                        {renderInfoCard()}
                    </View>
                </>
            ) : (
                <View
                    style={styles.runningContainer}
                    pointerEvents="box-none"
                    onLayout={(e) =>
                        setRunningBox({
                            y: e.nativeEvent.layout.y,
                            h: e.nativeEvent.layout.height,
                        })
                    }
                >
                    <Text style={styles.runningTitle}>{title}</Text>
                    <View
                        style={[
                            styles.runningCircle,
                            { top: 180, bottom: runningBox.y + runningBox.h - runningChallengeCardTopY },
                        ]}
                    >
                        <CircularTimer totalMs={session?.targetDurMs ?? optimisticRef.current?.totalMs ?? 0} remainMs={remainMs} strokeWidth={18}>
                            <TimerText hms={hms} />
                        </CircularTimer>
                    </View>
                    {stage === "challenge_running" && challengeText && (
                        // TODO: press to pop an alert
                        <View style={[styles.runningChallengeWrap, { top: runningChallengeCardTopY }]}>
                            <View style={styles.card}>
                                <Text style={styles.cardHeader}>Challenge</Text>
                                <Text style={styles.runningChallengeText} numberOfLines={1}>
                                    {challengeText}
                                </Text>
                            </View>
                        </View>
                    )}
                </View>
            )}
            {renderCTAButtons()}
        </View>
    );
}
