import React, {useEffect, useMemo, useRef, useState} from "react";
import {AppState, AppStateStatus, Button, ScrollView, Text, TouchableOpacity, View} from "react-native";
import {db, auth} from "@/shared/firebase";
import {doc, getDoc, onSnapshot, serverTimestamp, setDoc, Timestamp, updateDoc} from "firebase/firestore";
import type {TimerDoc} from "@/shared/types/models";
import {alertError} from "@/shared/ui/alerts";
import * as Haptics from "expo-haptics";
import Screen from "@/shared/components/Screen";
import type { Unsubscribe } from "firebase/auth";
import {subscribeMyMemberships} from "@/services";

const TICK_INTERVAL_MS = 1000;

// 可按需调整
const DEFAULT_FOCUS_MIN = 25;
const DEFAULT_BREAK_MIN = 5;

type Props = {
    schedulePhaseEndNotification: (data: TimerDoc, logicalNow: number) => void;
    clearScheduledNotification: () => Promise<void> | void;
};

export default function GroupTimerScreen({ schedulePhaseEndNotification, clearScheduledNotification }: Props) {
    // groups & selection
    const [groups, setGroups] = useState<Array<{ id: string; name: string }>>([]);
    const [selectedGid, setSelectedGid] = useState<string | null>(null);

    // session state
    const [session, setSession] = useState<(TimerDoc & { serverNow?: Timestamp }) | null>(null);
    const [now, setNow] = useState(Date.now());
    const [driftMs, setDriftMs] = useState(0);
    const [starting, setStarting] = useState(false);
    const [breaking, setBreaking] = useState(false);

    // app state & aligned ticker
    const appStateRef = useRef<AppStateStatus>(AppState.currentState);
    const tickAlignedRef = useRef<number | null>(null);
    const alignTimeoutRef = useRef<number | null>(null);

    // ===== Group scope ticker (aligned by wall clock second) =====
    useEffect(() => {
        if (appStateRef.current === "active") startAlignedTick();
        const sub = AppState.addEventListener("change", (state) => {
            appStateRef.current = state;
            if (state === "active") startAlignedTick();
            else stopAlignedTick();
        });
        return () => {
            sub.remove();
            stopAlignedTick();
        };
    }, []);

    function startAlignedTick() {
        if (tickAlignedRef.current || alignTimeoutRef.current) return;
        setNow(Date.now());
        const delay = TICK_INTERVAL_MS - (Date.now() % TICK_INTERVAL_MS);
        alignTimeoutRef.current = setTimeout(() => {
            alignTimeoutRef.current = null;
            setNow(Date.now());
            tickAlignedRef.current = setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS) as unknown as number;
        }, delay) as unknown as number;
    }
    function stopAlignedTick() {
        if (alignTimeoutRef.current) { clearTimeout(alignTimeoutRef.current); alignTimeoutRef.current = null; }
        if (tickAlignedRef.current) { clearInterval(tickAlignedRef.current); tickAlignedRef.current = null; }
    }

    // ===== Load user's groups via memberships =====
    useEffect(() => {
        const u = auth.currentUser;
        if (!u) return;

        let unsub: Unsubscribe | null = null;
        unsub = subscribeMyMemberships(
            u.uid,
            async (rows) => {
                const gids = Array.from(new Set(rows.map((r: any) => r.groupId)));
                const out: Array<{ id: string; name: string }> = [];
                for (const gid of gids) {
                    try {
                        const gs = await getDoc(doc(db, "groups", gid));
                        out.push({ id: gid, name: (gs.exists() ? ((gs.data() as any).name ?? gid) : gid) });
                    } catch {
                        out.push({ id: gid, name: gid });
                    }
                }
                setGroups(out);
                if (!selectedGid && out.length > 0) setSelectedGid(out[0].id);
            },
            (e) => alertError(e, "Failed to Load Groups")
        ) as unknown as Unsubscribe;

        return () => { unsub && unsub(); };
    }, []);

    // ===== Subscribe to selected group's timer =====
    useEffect(() => {
        (async () => { try { await clearScheduledNotification(); } catch {} })();

        if (!selectedGid) { setSession(null); setDriftMs(0); return; }
        const ref = doc(db, "groups", selectedGid, "timers", "current");
        return onSnapshot(ref, async (snap) => {
            const data = (snap.data() as (TimerDoc & { serverNow?: Timestamp })) || null;
            setSession(data);
            const ts = data?.serverNow;
            const serverMs = ts?.toMillis ? ts.toMillis() : 0;
            const logicalNow = serverMs || Date.now();
            setDriftMs(serverMs ? serverMs - Date.now() : 0);
            if (data) schedulePhaseEndNotification(data, logicalNow);
        });
    }, [selectedGid, clearScheduledNotification, schedulePhaseEndNotification]);

    // ===== Actions =====
    async function startFocus() {
        if (!selectedGid) return;
        try {
            setStarting(true);
            const u = auth.currentUser!;
            const durationMin = DEFAULT_FOCUS_MIN;
            const phaseEndsAt = Date.now() + durationMin * 60_000;
            await setDoc(doc(db, "groups", selectedGid, "timers", "current"), {
                status: "running",
                startAt: Date.now(),
                durationMin,
                phaseEndsAt,
                scope: "group",
                groupId: selectedGid,
                serverNow: serverTimestamp(),
            } as TimerDoc & { serverNow?: Timestamp });
            try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
        } catch (e: any) {
            alertError(e, "Failed to start group session");
        } finally {
            setStarting(false);
        }
    }

    async function startBreak() {
        if (!selectedGid || !session) return;
        try {
            setBreaking(true);
            const durationMin = DEFAULT_BREAK_MIN;
            const phaseEndsAt = Date.now() + durationMin * 60_000;
            await updateDoc(doc(db, "groups", selectedGid, "timers", "current"), {
                status: "break",
                durationMin,
                phaseEndsAt,
                serverNow: serverTimestamp(),
            } as Partial<TimerDoc> & { serverNow?: Timestamp });
            try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
        } catch (e: any) {
            alertError(e, "Failed to switch to break");
        } finally {
            setBreaking(false);
        }
    }

    // ===== Derived view state =====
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

    function GroupPicker() {
        return (
            <View style={{ width: "90%", maxWidth: 480, gap: 8 }}>
                <Text style={{ fontSize: 16, fontWeight: "600" }}>Select a group</Text>
                <View style={{ maxHeight: 180, borderWidth: 1, borderRadius: 8, overflow: "hidden" }}>
                    <ScrollView>
                        {groups.length === 0 ? (
                            <View style={{ padding: 12 }}>
                                <Text>No groups joined yet.</Text>
                            </View>
                        ) : (
                            groups.map((g) => (
                                <TouchableOpacity
                                    key={g.id}
                                    onPress={() => setSelectedGid(g.id)}
                                    style={{
                                        padding: 12,
                                        backgroundColor: selectedGid === g.id ? "#e5e7eb" : "white",
                                        borderBottomWidth: 1,
                                        borderColor: "#eee",
                                    }}
                                >
                                    <Text style={{ fontWeight: "600" }}>{g.name}</Text>
                                    <Text style={{ color: "#6b7280", fontSize: 12 }}>{g.id}</Text>
                                </TouchableOpacity>
                            ))
                        )}
                    </ScrollView>
                </View>
            </View>
        );
    }

    const controlsDisabled = !selectedGid;

    return (
        <Screen style={{ alignItems: "center", justifyContent: "center", gap: 12 }}>
            <GroupPicker />

            {!session && (
                <Button
                    title={starting ? "Starting..." : `Start ${DEFAULT_FOCUS_MIN} min focus session`}
                    onPress={startFocus}
                    disabled={starting || controlsDisabled}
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
                            <Button
                                title={breaking ? "Switching..." : `Take a ${DEFAULT_BREAK_MIN} min break`}
                                onPress={startBreak}
                                disabled={breaking || controlsDisabled}
                            />
                        ) : (
                            <Button
                                title={starting ? "Starting..." : `Start new ${DEFAULT_FOCUS_MIN} min focus session`}
                                onPress={startFocus}
                                disabled={starting || controlsDisabled}
                            />
                        )
                    ) : session.status === "running" ? (
                        <Button
                            title={breaking ? "Switching..." : `Take a ${DEFAULT_BREAK_MIN} min break`}
                            onPress={startBreak}
                            disabled={breaking || controlsDisabled}
                        />
                    ) : (
                        <Button
                            title={starting ? "Starting..." : `Start new ${DEFAULT_FOCUS_MIN} min focus session`}
                            onPress={startFocus}
                            disabled={starting || controlsDisabled}
                        />
                    )}
                </>
            )}
        </Screen>
    );
}
