import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Button, AppState, AppStateStatus } from "react-native";
import { useRoute } from "@react-navigation/native";
import { db } from "@/services/firebase/db";
import { doc, onSnapshot, setDoc, updateDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import type { StudySession } from "@/types/models";
import { alertError } from "@/utils/alerts";
import { DEFAULT_BREAK_MIN, DEFAULT_FOCUS_MIN } from "@/constants";
import * as Haptics from "expo-haptics";
import {
    scheduleLocalNotificationAt,
    cancelScheduledNotification,
    showLocalNotificationNow,
} from "@/services/notifications";

const TICK_INTERVAL_MS = 1000;

export default function SessionScreen() {
    const { params } = useRoute<any>();
    const gid: string = params.gid;

    const [session, setSession] = useState<(StudySession & { serverNow?: Timestamp }) | null>(null);
    const [now, setNow] = useState(Date.now());
    const [driftMs, setDriftMs] = useState(0);
    const [starting, setStarting] = useState(false);
    const [breaking, setBreaking] = useState(false);

    const appStateRef = useRef<AppStateStatus>(AppState.currentState);
    const tickRef = useRef<number | null>(null);
    const alignTimeoutRef = useRef<number | null>(null);

    const scheduledIdRef = useRef<string | null>(null);
    const lastAlertPhaseEndsAtRef = useRef<number | null>(null);

    const startTick = () => {
        if (tickRef.current || alignTimeoutRef.current) return;

        // instant refresh on resume
        setNow(Date.now());

        // align the ticking to whole seconds to avoid drift and reduce perceived lag
        const delay = TICK_INTERVAL_MS - (Date.now() % TICK_INTERVAL_MS);
        alignTimeoutRef.current = setTimeout(() => {
            alignTimeoutRef.current = null;
            setNow(Date.now()); // fire once at the aligned boundary
            tickRef.current = setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS) as unknown as number;
        }, delay) as unknown as number;
    };

    const stopTick = () => {
        if (alignTimeoutRef.current) {
            clearTimeout(alignTimeoutRef.current);
            alignTimeoutRef.current = null;
        }
        if (tickRef.current) {
            clearInterval(tickRef.current);
            tickRef.current = null;
        }
    };

    // 1s ticking for countdown
    useEffect(() => {
        if (appStateRef.current === "active") startTick();

        const sub = AppState.addEventListener("change", (state) => {
            appStateRef.current = state;
            if (state === "active") startTick();
            else stopTick();
        });

        return () => {
            sub.remove();
            stopTick();
        };
    }, []);

    useEffect(() => {
        const ref = doc(db, "groups", gid, "sessions", "current");
        return onSnapshot(ref, async (snap) => {
            const data = (snap.data() as (StudySession & { serverNow?: Timestamp })) || null;
            setSession(data);

            const ts = data?.serverNow;
            setDriftMs(ts?.toMillis ? ts.toMillis() - Date.now() : 0);

            if (scheduledIdRef.current) {
                try { await cancelScheduledNotification(scheduledIdRef.current); } catch {}
                scheduledIdRef.current = null;
            }
            lastAlertPhaseEndsAtRef.current = null;

            if (data) {
                const logicalNow = Date.now() + (ts?.toMillis ? ts.toMillis() - Date.now() : 0);
                if (logicalNow < data.phaseEndsAt) {
                    const fireDate = new Date(data.phaseEndsAt);
                    try {
                        const id = await scheduleLocalNotificationAt(
                            fireDate,
                            data.status === "running" ? "Focus finished" : "Break finished",
                            data.status === "running" ? "Time to take a break." : "Time to start a new focus session."
                        );
                        scheduledIdRef.current = id;
                    } catch {}
                }
            }
        });
    }, [gid]);

    async function startFocus() {
        try {
            setStarting(true);
            const durationMin = DEFAULT_FOCUS_MIN ?? 25;
            const breakMin = DEFAULT_BREAK_MIN ?? 5;
            await setDoc(doc(db, "groups", gid, "sessions", "current"), {
                id: "current",
                groupId: gid,
                status: "running",
                startAt: Date.now(),
                durationMin,
                breakMin,
                phaseEndsAt: Date.now() + durationMin * 60 * 1000,
                serverNow: serverTimestamp(),
            } as StudySession & { serverNow?: Timestamp });
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } catch (e) {
            alertError(e, "Failed to start session");
        } finally {
            setStarting(false);
        }
    }

    async function startBreak() {
        if (!session) return;
        try {
            setBreaking(true);
            await updateDoc(doc(db, "groups", gid, "sessions", "current"), {
                status: "break",
                phaseEndsAt: Date.now() + session.breakMin * 60 * 1000,
                serverNow: serverTimestamp(),
            });
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch (e) {
            alertError(e, "Failed to switch to break");
        } finally {
            setBreaking(false);
        }
    }

    const logicalNow = now + driftMs;
    const { phaseEnded, mmss } = useMemo(() => {
        if (!session) return { phaseEnded: false, mmss: "00:00" };
        const diff = session.phaseEndsAt - logicalNow;
        const ended = diff <= 0;
        if (ended) return { phaseEnded: true, mmss: "00:00" };
        const totalSec = Math.floor(diff / 1000);
        const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
        const s = String(totalSec % 60).padStart(2, "0");
        return { phaseEnded: false, mmss: `${m}:${s}` };
    }, [session, logicalNow]);

    // Foreground: when time's up, haptic + immediate local notification (once)
    useEffect(() => {
        if (!session || !phaseEnded) return;
        if (lastAlertPhaseEndsAtRef.current === session.phaseEndsAt) return;
        lastAlertPhaseEndsAtRef.current = session.phaseEndsAt;

        (async () => {
            try {
                await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch {}
            try {
                await showLocalNotificationNow(
                    "Time’s up",
                    session.status === "running"
                        ? "Focus finished. Take a break?"
                        : "Break finished. Start a new focus session?"
                );
            } catch {}
        })();
    }, [phaseEnded, session]);

    return (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
            {!session && (
                <Button
                    title={starting ? "Starting..." : "Start 25 min focus session"}
                    onPress={startFocus}
                    disabled={starting}
                />
            )}

            {session && (
                <>
                    <Text style={{ fontSize: 18 }}>
                        {phaseEnded ? "Time’s up" : session.status === "running" ? "Focus time" : "Break time"}
                    </Text>
                    <Text style={{ fontSize: 48, fontWeight: "bold" }}>{mmss}</Text>

                    {phaseEnded ? (
                        session.status === "running" ? (
                            <Button title={breaking ? "Switching..." : "Take a break"} onPress={startBreak} disabled={breaking} />
                        ) : (
                            <Button title={starting ? "Starting..." : "Start new focus session"} onPress={startFocus} disabled={starting} />
                        )
                    ) : session.status === "running" ? (
                        <Button title={breaking ? "Switching..." : "Take a break"} onPress={startBreak} disabled={breaking} />
                    ) : (
                        <Button title={starting ? "Starting..." : "Start new focus session"} onPress={startFocus} disabled={starting} />
                    )}
                </>
            )}
        </View>
    );
}
