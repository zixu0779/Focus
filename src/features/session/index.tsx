import React, {useEffect, useMemo, useRef, useState} from "react";
import {AppState, AppStateStatus, Button, ScrollView, Text, TouchableOpacity, View} from "react-native";
import {db} from "@/shared/firebase";
import {
    collection,
    doc,
    getDoc,
    onSnapshot,
    query,
    serverTimestamp,
    setDoc,
    Timestamp,
    updateDoc,
    where,
} from "firebase/firestore";
import type {TimerDoc} from "@/shared/types/models";
import {alertError} from "@/shared/ui/alerts";
import {DEFAULT_BREAK_MIN, DEFAULT_FOCUS_MIN} from "@/shared/constants";
import * as Haptics from "expo-haptics";
import {
    cancelScheduledNotification,
    scheduleLocalNotificationAt,
    showLocalNotificationNow,
} from "@/shared/notifications";
import {auth} from "@/shared/firebase";
import Screen from "@/shared/components/Screen";

type Scope = "personal" | "group";

const TICK_INTERVAL_MS = 1000;

// Lightweight helper for presence
function computeOnline(lastActive?: number, explicit?: boolean): { label: string; online: boolean } {
    if (explicit === true) return { label: "Online", online: true };
    const now = Date.now();
    if (typeof lastActive === "number") {
        const diff = now - lastActive;
        if (diff <= 2 * 60 * 1000) return { label: "Online", online: true }; // within 2 mins
        return { label: "Offline", online: false };
    }
    return { label: "Unknown", online: false };
}

export default function TimerScreen() {
    const [scope, setScope] = useState<Scope>("personal");

    // Group selection state
    const [groups, setGroups] = useState<Array<{ id: string; name: string }>>([]);
    const [selectedGid, setSelectedGid] = useState<string | null>(null);

    // Shared session state used by both scopes (personal/group)
    const [session, setSession] = useState<(TimerDoc & { serverNow?: Timestamp }) | null>(null);

    // time state for countdown
    const [now, setNow] = useState(Date.now());
    const [driftMs, setDriftMs] = useState(0); // only used in group scope

    const [starting, setStarting] = useState(false);
    const [breaking, setBreaking] = useState(false);

    // app state & ticking
    const appStateRef = useRef<AppStateStatus>(AppState.currentState);
    const tickAlignedRef = useRef<number | null>(null);
    const alignTimeoutRef = useRef<number | null>(null);
    const tickSimpleRef = useRef<number | null>(null);

    // notifications
    const scheduledIdRef = useRef<string | null>(null);
    const lastAlertPhaseEndsAtRef = useRef<number | null>(null);

    // Members list for selected group
    const [members, setMembers] = useState<Array<{ uid: string; name?: string; onlineLabel: string }>>([]);

    // ----- Personal scope ----- //
    useEffect(() => {
        if (scope !== "personal") return;
        // stop any group ticking if switching from group
        stopAlignedTick();

        if (tickSimpleRef.current) return;
        tickSimpleRef.current = setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS) as unknown as number;

        return () => {
            if (tickSimpleRef.current) {
                clearInterval(tickSimpleRef.current);
                tickSimpleRef.current = null;
            }
        };
    }, [scope]);

    // ----- Group scope ----- //
    useEffect(() => {
        if (scope !== "group") return;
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
    }, [scope]);

    function startAlignedTick() {
        if (tickAlignedRef.current || alignTimeoutRef.current) return;

        // instant refresh on resume
        setNow(Date.now());

        // align the ticking to whole seconds to avoid drift and reduce perceived lag
        const delay = TICK_INTERVAL_MS - (Date.now() % TICK_INTERVAL_MS);
        alignTimeoutRef.current = setTimeout(() => {
            alignTimeoutRef.current = null;
            setNow(Date.now()); // fire once at the aligned boundary
            tickAlignedRef.current = setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS) as unknown as number;
        }, delay) as unknown as number;
    }

    function stopAlignedTick() {
        if (alignTimeoutRef.current) {
            clearTimeout(alignTimeoutRef.current);
            alignTimeoutRef.current = null;
        }
        if (tickAlignedRef.current) {
            clearInterval(tickAlignedRef.current);
            tickAlignedRef.current = null;
        }
    }

    // ----- Load user's groups when entering group scope ----- //
    useEffect(() => {
        if (scope !== "group") return;
        const u = auth.currentUser;
        if (!u) return;

        const q = query(collection(db, "groups"), where("members", "array-contains", u.uid));
        const unsub = onSnapshot(q, (snap) => {
            const arr: Array<{ id: string; name: string }> = [];
            snap.forEach((d) => {
                const data = d.data() as any;
                arr.push({ id: d.id, name: data?.name || d.id });
            });
            setGroups(arr);
        });
        return () => unsub();
    }, [scope]);

    useEffect(() => {
        // clear scheduled notifications whenever the source changes
        (async () => {
            if (scheduledIdRef.current) {
                try {
                    await cancelScheduledNotification(scheduledIdRef.current);
                } catch {}
                scheduledIdRef.current = null;
            }
            lastAlertPhaseEndsAtRef.current = null;
        })();

        // personal: users/{uid}/timers/current
        if (scope === "personal") {
            const u = auth.currentUser!;
            const ref = doc(db, "users", u.uid, "timers", "current");
            return onSnapshot(ref, async (snap) => {
                const data = (snap.data() as (TimerDoc & { serverNow?: Timestamp })) || null;
                setSession(data);
                setDriftMs(0);

                if (data) {
                    const logicalNow = Date.now();
                    if (logicalNow < data.phaseEndsAt) {
                        const fireDate = new Date(data.phaseEndsAt);
                        try {
                            scheduledIdRef.current = await scheduleLocalNotificationAt(
                                fireDate,
                                data.status === "running" ? "Focus finished" : "Break finished",
                                data.status === "running" ? "Time to take a break." : "Time to start a new focus session."
                            );
                        } catch {}
                    }
                }
            });
        }

        // group: groups/{gid}/sessions/current
        if (scope === "group" && selectedGid) {
            const ref = doc(db, "groups", selectedGid, "timers", "current");
            return onSnapshot(ref, async (snap) => {
                const data = (snap.data() as (TimerDoc & { serverNow?: Timestamp })) || null;
                setSession(data);

                const ts = data?.serverNow;
                setDriftMs(ts?.toMillis ? ts.toMillis() - Date.now() : 0);

                if (data) {
                    const logicalNow = Date.now() + (ts?.toMillis ? ts.toMillis() - Date.now() : 0);
                    if (logicalNow < data.phaseEndsAt) {
                        const fireDate = new Date(data.phaseEndsAt);
                        try {
                            scheduledIdRef.current = await scheduleLocalNotificationAt(
                                fireDate,
                                data.status === "running" ? "Focus finished" : "Break finished",
                                data.status === "running" ? "Time to take a break." : "Time to start a new focus session."
                            );
                        } catch {}
                    }
                }
            });
        }

        // if group scope but no gid: show empty state
        setSession(null);
        setDriftMs(0);
    }, [scope, selectedGid]);

    // ----- Load group members when a group is selected ----- //
    useEffect(() => {
        if (scope !== "group" || !selectedGid) {
            setMembers([]);
            return;
        }
        const groupRef = doc(db, "groups", selectedGid);
        const unsub = onSnapshot(groupRef, async (snap) => {
            const data = snap.data() as any;
            const memberIds: string[] = data?.members || [];
            // Fetch user docs to get display name & presence
            const items = await Promise.all(
                memberIds.map(async (uid: string) => {
                    try {
                        const uref = doc(db, "users", uid);
                        const usnap = await getDoc(uref);
                        const udata = usnap.data() as any;
                        const presence = computeOnline(udata?.lastActive, udata?.online);
                        return { uid, name: udata?.username || uid.slice(0, 6), onlineLabel: presence.label };
                    } catch {
                        return { uid, name: uid.slice(0, 6), onlineLabel: "Unknown" };
                    }
                })
            );
            setMembers(items);
        });
        return () => unsub();
    }, [scope, selectedGid]);

    async function startFocus() {
        try {
            setStarting(true);
            const durationMin = DEFAULT_FOCUS_MIN ?? 25;
            const breakMin = DEFAULT_BREAK_MIN ?? 5;

            if (scope === "personal") {
                const u = auth.currentUser!;
                await setDoc(doc(db, "users", u.uid, "timers", "current"), {
                    id: "current",
                    status: "running",
                    startAt: Date.now(),
                    durationMin,
                    breakMin,
                    phaseEndsAt: Date.now() + durationMin * 60 * 1000,
                    scope: "personal",
                    userId: u.uid,
                } as TimerDoc & { serverNow?: Timestamp });
            } else {
                if (!selectedGid) throw new Error("No group selected");
                await setDoc(doc(db, "groups", selectedGid, "timers", "current"), {
                    id: "current",
                    status: "running",
                    startAt: Date.now(),
                    durationMin,
                    breakMin,
                    phaseEndsAt: Date.now() + durationMin * 60 * 1000,
                    serverNow: serverTimestamp(),
                    scope: "group",
                    groupId: selectedGid,
                } as TimerDoc & { serverNow?: Timestamp });
            }

            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } catch (e: any) {
            alertError(e, "Failed to start session");
        } finally {
            setStarting(false);
        }
    }

    async function startBreak() {
        if (!session) return;
        try {
            setBreaking(true);

            if (scope === "personal") {
                const u = auth.currentUser!;
                await updateDoc(doc(db, "users", u.uid, "timers", "current"), {
                    status: "break",
                    phaseEndsAt: Date.now() + session.breakMin * 60 * 1000,
                    serverNow: serverTimestamp(),
                });
            } else {
                if (!selectedGid) throw new Error("No group selected");
                await updateDoc(doc(db, "groups", selectedGid, "timers", "current"), {
                    status: "break",
                    phaseEndsAt: Date.now() + session.breakMin * 60 * 1000,
                    serverNow: serverTimestamp(),
                });
            }

            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } catch (e: any) {
            alertError(e, "Failed to switch to break");
        } finally {
            setBreaking(false);
        }
    }

    const logicalNow = now + (scope === "group" ? driftMs : 0);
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

    function ScopeSwitcher() {
        return (
                <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
                    <Button
                        title={scope === "personal" ? "Personal ✓" : "Personal"}
                        onPress={() => {
                            setScope("personal");
                            setSession(null);
                        }}
                        disabled={scope === "personal"}
                    />
                    <Button
                        title={scope === "group" ? "Group ✓" : "Group"}
                        onPress={() => {
                            setScope("group");
                            setSession(null);
                        }}
                        disabled={scope === "group"}
                    />
                </View>
        );
    }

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

    function MembersList() {
        if (!selectedGid) return null;
        return (
                <View style={{ width: "90%", maxWidth: 480, gap: 8, marginTop: 12 }}>
                    <Text style={{ fontSize: 16, fontWeight: "600" }}>Members</Text>
                    <View style={{ maxHeight: 180, borderWidth: 1, borderRadius: 8, overflow: "hidden" }}>
                        <ScrollView>
                            {members.length === 0 ? (
                                <View style={{ padding: 12 }}>
                                    <Text>No members.</Text>
                                </View>
                            ) : (
                                members.map((m) => (
                                    <View
                                        key={m.uid}
                                        style={{ padding: 12, borderBottomWidth: 1, borderColor: "#eee", flexDirection: "row", justifyContent: "space-between" }}
                                    >
                                        <Text>{m.name || m.uid.slice(0, 6)}</Text>
                                        <Text style={{ color: m.onlineLabel === "Online" ? "green" : "#6b7280" }}>{m.onlineLabel}</Text>
                                    </View>
                                ))
                            )}
                        </ScrollView>
                    </View>
                </View>
        );
    }

    const controlsDisabled = scope === "group" && !selectedGid;

    return (
        <Screen style={{ alignItems: "center", justifyContent: "center", gap: 12 }}>
            <ScopeSwitcher />

            {scope === "group" && <GroupPicker />}

            {!session && (
                <Button
                    title={starting ? "Starting..." : "Start 25 min focus session"}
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
                            <Button title={breaking ? "Switching..." : "Take a break"} onPress={startBreak} disabled={breaking || controlsDisabled} />
                        ) : (
                            <Button title={starting ? "Starting..." : "Start new focus session"} onPress={startFocus} disabled={starting || controlsDisabled} />
                        )
                    ) : session.status === "running" ? (
                        <Button title={breaking ? "Switching..." : "Take a break"} onPress={startBreak} disabled={breaking || controlsDisabled} />
                    ) : (
                        <Button title={starting ? "Starting..." : "Start new focus session"} onPress={startFocus} disabled={starting || controlsDisabled} />
                    )}
                </>
            )}

            {scope === "group" && <MembersList />}
        </Screen>
    );
}
