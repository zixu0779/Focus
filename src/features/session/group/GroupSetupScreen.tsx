import React, {useEffect, useMemo, useRef, useState} from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    Animated,
    Pressable,
    findNodeHandle,
    useWindowDimensions
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { useNavigation, useRoute } from "@react-navigation/native";
import {
    joinLobby,
    leaveLobby,
    observeLobby,
    getOrCreateActiveInvite,
    observeInvite, markInviteExpired, refreshInvite, resolveGroupByInviteCode, removeAllLobbyMembers, checkLobbyInviting
}
    from "@/services/sessionInvite";
import {AppDropdownList} from "@/shared/components/AppDropdownList";
import {GroupDoc, GroupSessionSummary, WithId} from "@/shared/types/models";
import {subscribeMyGroups} from "@/services";
import {sessionStyles as styles} from "@/shared/styles/SessionStyle";
import {colors, fontWeights} from "@/shared/styles/themes";
import {auth, db} from "@/shared/firebase";
import {deleteDoc, getDoc, onSnapshot, setDoc} from "firebase/firestore";
import {
    groupCurrentSessionDocRef, groupSessionDocRef,
    groupSessionPresetDocRef,
    lobbyDocRef,
    userLobbyGroupDocRef
} from "@/features/session/sessionDocHelpers";
import AppInlineButton from "@/shared/components/AppInlineButton";
import AppButton, {usePressBounce} from "@/shared/components/AppButton";
import {genId} from "@/features/session";
import HeaderBackButton from "@/shared/components/HeaderBackButton";
import {useNotice} from "@/shared/components/FloatingNotice";
import Feather from "@expo/vector-icons/Feather";
import {MaterialIcons} from "@expo/vector-icons";
import {useBottomTabBarHeight} from "@react-navigation/bottom-tabs";
import {useSafeAreaInsets} from "react-native-safe-area-context";

export default function GroupSetupScreen() {
    const nav = useNavigation<any>();
    const route = useRoute<any>();
    const { focusH, focusM, focusS, challengePoolId } = route.params;
    const { show } = useNotice();
    const [effectiveFocusSec, setEffectiveFocusSec] = useState(
        (focusH || 0) * 3600 + (focusM || 0) * 60 + (focusS || 0)
    );
    const [effectiveChallengeCount, setEffectiveChallengeCount] = useState<number>(challengePoolId.size);
    const humanTime = useMemo(() => {
        const h = Math.floor(effectiveFocusSec / 3600);
        const m = Math.floor((effectiveFocusSec % 3600) / 60);
        const s = effectiveFocusSec % 60;
        let time =  `${h > 0 ? `${h}h ` : ""}${m > 0 ? `${m}m ` : ""}${s > 0 ? `${s}s` : ""}`.trim();
        if (!time) time = "0s";
        return time;
    }, [effectiveFocusSec]);

    const [groupId, setGroupId] = useState<string | null>(null);

    // Invite state
    const [inviteCode, setInviteCode] = useState<string>("");
    const [expiresAt, setExpiresAt] = useState<number | null>(null);
    const [active, setActive] = useState<boolean>(false);
    // Countdown
    const [remainMs, setRemainMs] = useState<number>(0);
    const expiredRef = useRef(false);  // prevent multiple refreshes

    // join state
    const [joinedGid, setJoinedGid] = useState<string | null>(null);
    const [joinInput, setJoinInput] = useState("");
    const [joining, setJoining] = useState(false);
    const [joinError, setJoinError] = useState<string | null>(null);
    // Lobby participants
    const [participants, setParticipants] = useState<Array<{ uid: string; name?: string; joinedAt?: any }> | null>(null);
    const meUid = auth.currentUser?.uid ?? null;

    // exclusion logic
    const disableJoin = !!groupId;
    const disableGroupSelect = !!joinedGid;

    // Measure List height
    const { height: screenH } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const tabBarH = (() => { try { return useBottomTabBarHeight(); } catch { return 0; } })();

    const [triggerBottom, setTriggerBottom] = useState<number | null>(null);
    const [maxListH, setMaxListH] = useState<number>(280);
    const triggerRef = useRef<View>(null);

    useEffect(() => {
        if (triggerBottom == null) return;
        const GAP = 8;
        const bottomSafe = insets.bottom ?? 0;
        const bottomBars = (tabBarH ?? 0) + bottomSafe + 30;

        const avail = Math.max(0, screenH - bottomBars - triggerBottom - GAP);
        const MIN = 120;
        const MAX = 400;
        const clamped = Math.max(MIN, Math.min(avail, MAX));
        setMaxListH(clamped);
    }, [triggerBottom, screenH, insets.bottom, tabBarH]);

    // subscribe my groups - group select
    const [groups, setGroups] = useState<Array<WithId<GroupDoc>>>([]);
    useEffect(() => {
        const unsub = subscribeMyGroups((rows) =>
            setGroups(rows));
        return unsub;
    }, []);

    // generate invite code and observe changes
    useEffect(() => {
        if (!groupId) return;
        let unsub: (() => void) | null = null;
        let cancelled = false;
        (async () => {
            const g = groups.find(g => g.id === groupId);
            const amOwner = !!meUid && g?.ownerId === meUid;
            if (!amOwner) {
                // only owner can generate invite
                setInviteCode("");
                setExpiresAt(null);
                setActive(false);
                return;
            }
            await getOrCreateActiveInvite(groupId);
            if (cancelled) return;
            // subscribe to invite changes
            unsub = observeInvite(groupId, (inv) => {
                if (!inv) {
                    setInviteCode("");
                    setExpiresAt(null);
                    setActive(false);
                    return;
                }
                setInviteCode(inv.code);
                setExpiresAt(inv.expiresAt);
                setActive(inv.active);
                expiredRef.current = !inv.active;
            });
        })();
        return () => {
            cancelled = true;
            unsub && unsub();
        };
    }, [groupId, groups, meUid]);

    // Countdown timer
    useEffect(() => {
        if (!expiresAt || !active) {setRemainMs(0); return; }
        const id = setInterval(() => {
            const left = Math.max(0, expiresAt - Date.now());
            setRemainMs(left);
            // mark expired
            if (left === 0 && !expiredRef.current) {
                expiredRef.current = true;
                if (active && groupId) markInviteExpired(groupId!, inviteCode);
            }
        }, 500);
        return () => clearInterval(id);
    }, [expiresAt, active, groupId]);

    // subscribe Lobby list
    useEffect(() => {
        const gidForLobby = joinedGid ?? groupId;
        if (!gidForLobby) { setParticipants(null); return; }
        const unsub = observeLobby(gidForLobby, (list) =>
            setParticipants(list));
        return unsub;
    }, [groupId, joinedGid]);

    // subscribe my lobby
    useEffect(() => {
        if (!joinedGid || !meUid) { return; }
        const myLobbyRef = lobbyDocRef(joinedGid, meUid);
        const unsub = onSnapshot(myLobbyRef, (snap) => {
            if (!snap.exists()) {
                setJoinedGid(null);
        }});
        return unsub;
    }, [joinedGid, meUid]);

    useEffect(() => {
        // Recover lobby state on mount, if is host, set groupId, else set joinedGid
        let cancelled = false;
        (async () => {
            const stateDocRef = userLobbyGroupDocRef(meUid!);
            const snap = await getDoc(stateDocRef);
            if (!snap.exists()) return;
            const data = snap.data() as any;
            const gid: string | undefined = data?.groupId;
            const isHost: boolean | undefined = data?.isHost;
            if (!gid) return;
            if (cancelled) return;
            if (isHost) {
                setGroupId(gid);
            } else {
                setJoinedGid(gid);
            }
        })();
        return () => { cancelled = true; };
    }, []);

    // navigate to session if started
    const navigatedRef = useRef(false);
    useEffect(() => {
        if (!joinedGid) return;

        try {
            const ref = groupCurrentSessionDocRef(joinedGid);
            const unsub = onSnapshot(ref, async (snap) => {
                const cur = snap.data() as any | undefined;
                if (!cur) return;

                const sid: string | undefined = cur.summaryId;
                if (!sid) return;

                if (!navigatedRef.current) {
                    navigatedRef.current = true;
                    nav.replace("GroupSession", {
                        groupId: joinedGid!,
                        sid: sid,
                        totalMs: ((focusH * 3600) + (focusM * 60) + focusS) * 1000,
                    });
                    await leaveLobby({ groupId: joinedGid!, uid: meUid });
                    setJoinedGid(null);
                }
            });
            return () => unsub();

        } catch (e) {
            console.error("Error subscribing current session:", e);
        }
    }, [joinedGid, nav]);

    // subscribe preset changes (focus time and challenge pool)
    useEffect(() => {
        const gid = joinedGid ?? groupId;
        if (!gid) {
            setEffectiveFocusSec((focusH || 0) * 3600 + (focusM || 0) * 60 + (focusS || 0));
            setEffectiveChallengeCount(challengePoolId.size);
            return;
        }
        const ref = groupSessionPresetDocRef(gid);
        const unsub = onSnapshot(ref, (snap) => {
            if (!snap.exists()) {
                setEffectiveFocusSec((focusH || 0) * 3600 + (focusM || 0) * 60 + (focusS || 0));
                setEffectiveChallengeCount(challengePoolId.size);
                return;
            }
            const d = snap.data() as any;
            const sec = typeof d.focusSec === "number" ? d.focusSec : 0;
            const pool = Array.isArray(d.challengePool) ? d.challengePool : [];
            setEffectiveFocusSec(sec);
            setEffectiveChallengeCount(pool.length);
        }, (e) => {
            console.error("Error subscribing preset:", e);
        });
        return () => unsub();
    }, [joinedGid, groupId, focusH, focusM, focusS, challengePoolId]);



    const onRefresh = async () => {
        if (!groupId) return;
        const next = await refreshInvite(groupId);
        setInviteCode(next.code);
        setExpiresAt(next.expiresAt);
        setActive(true);
        expiredRef.current = false;
    };

    const onCopy = async () => {
        if (!inviteCode || !active) return;
        await Clipboard.setStringAsync(inviteCode);
    };

    const endInvite = async () => {
        if (!groupId) return;
        try {
            // remove all participants' state
            for (const p of participants || []) {
                const pStateRef = userLobbyGroupDocRef(p.uid);
                await deleteDoc(pStateRef);
            }
            await markInviteExpired(groupId, inviteCode);
            await removeAllLobbyMembers(groupId);
            setGroupId(null);
            setActive(false);
            setRemainMs(0);
            setParticipants(null);
        } catch (e) {
            console.error("Error ending invite:", e);
        }
    };

    const onSelect = async (gid: string) => {
        if (focusH * 3600 + focusM * 60 + focusS <= 0) {
            show("Cannot start a group session with 0 focus time");
            return;
        }
        // check if current user is owner of the group
        const g = groups.find(g => g.id === gid);
        const amOwner = !!meUid && g?.ownerId === meUid;
        if (!amOwner) {
            // not owner, set groupId to null and alert
            setGroupId(null);
            show("Only group owner can start a group session");
            return;
        }
        setGroupId(gid);
        try {
            await joinLobby({ groupId: gid, uid: meUid });
        } catch (e) {
            console.error("Error joining lobby as host:", e);
        }
        const stateDocRef = userLobbyGroupDocRef(meUid!);
        await setDoc(stateDocRef, {
            groupId: gid, updatedAt: Date.now(), isHost: true,
        }, { merge: true });

        await setDoc(groupSessionPresetDocRef(gid), {
            ownerId: meUid,
            focusSec: (focusH || 0) * 3600 + (focusM || 0) * 60 + (focusS || 0),
            challengePool: Array.from(challengePoolId),
            updatedAt: Date.now(),
        }, { merge: true });
    }

    async function handleJoin() {
        setJoinError(null);
        const code = joinInput.trim().toUpperCase();
        if (!code) { setJoinError("Please input invite code."); return; }

        setJoining(true);
        try {
            const gid = await resolveGroupByInviteCode(code);
            if (!gid) { setJoinError("Invalid or expired invite code."); return; }

            const myGids = new Set(groups.map(g => g.id));
            if (!myGids.has(gid)) { setJoinError("You are not in this group!"); return; }

            const ok = await checkLobbyInviting(gid);
            if (!ok) { setJoinError("Invalid or expired invite code."); return; }

            try {
                await joinLobby({ groupId: gid, uid: meUid });
            } catch (e) {
                setJoinError("Failed to join the lobby. Please try again.");
                return;
            }

            setJoinedGid(gid);
            setJoinInput("");

            const stateDocRef = userLobbyGroupDocRef(meUid!);
            await setDoc(stateDocRef, {
                groupId: gid, updatedAt: Date.now(), isHost: false,
            }, { merge: true });

        } finally {
            setJoining(false);
        }
    }

    async function leave() {
        if (!joinedGid) return;
        try {
            await leaveLobby({ groupId: joinedGid, uid: meUid });
        } finally {
            setJoinedGid(null); // unlock Group Select
        }
        const stateDocRef = userLobbyGroupDocRef(meUid!);
        await deleteDoc(stateDocRef);
    }

    // get groups from subscribeMyGroups, but only those I am owner of
    const items = useMemo(() => {
        return groups
            .filter(g => !!meUid && g.ownerId === meUid)
            .map(g => ({ id: g.id, label: g.name || g.id }));
    }, [groups, meUid]);

    const mm = Math.floor(remainMs / 60000);
    const ss = Math.floor((remainMs % 60000) / 1000);
    const countdown = expiresAt ? `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : "--:--";

    function InviteInlineRow({
                                 code, active, countdown, onCopy, onRefresh
                             }: {
        code: string; active: boolean; countdown: string;
        onCopy: () => void; onRefresh: () => void;
    }) {
        return (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <Text style={{ fontSize: 14, color: active ? "black" : "grey" }}>Invite Code:</Text>
                    <Text style={{
                        fontSize: 18, fontWeight: "700", letterSpacing: 2,
                        color: active ? "black" : "grey",
                    }}>
                        {code || "######"}
                    </Text>
                    {active && (
                        <>
                            <TouchableOpacity onPress={active ? onCopy : undefined} disabled={!active} hitSlop={8}>
                                <Feather name="copy" size={22} color={active ? "black" : "grey"} />
                            </TouchableOpacity>
                        </>
                    )}
                    {!active && (
                        <TouchableOpacity onPress={onRefresh} hitSlop={8}>
                            <MaterialIcons name="refresh" size={22} color="black" />
                        </TouchableOpacity>
                    )}
                </View>
                <Text style={{ fontVariant: ["tabular-nums"], color: active ? "#111827" : "#9CA3AF" }}>
                    {countdown ?? "--:--"}
                </Text>
            </View>
        );
    }

    function formatJoinedTime(ts?: any) {
        try {
            const ms = typeof ts?.toMillis === "function" ? ts.toMillis() : (typeof ts === "number" ? ts : 0);
            if (!ms) return "";
            const d = new Date(ms);
            const hh = String(d.getHours()).padStart(2, "0");
            const mm = String(d.getMinutes()).padStart(2, "0");
            const ss = String(d.getSeconds()).padStart(2, "0");
            return `${hh}:${mm}:${ss}`;
        } catch { return ""; }
    }

    const { scale, onPressIn, onPressOut } = usePressBounce();
    return (
        <View style={styles.screen}>
            <View style={[styles.header, {paddingTop: 40}]}>
                <HeaderBackButton targetRoute={"SessionHome"}/>
                <Text style={styles.headerTag}>{"Gather your team"}</Text>
                <Text style={styles.headerTitle}>{"Group Session"}</Text>
                <Text style={styles.headerSubtitle}>{"Who’s in? Choose a group and invite."}</Text>
            </View>

            <View style={[styles.pageItemContainer, {paddingHorizontal: 28, paddingTop: 20, gap: 20}]}>
                {/* 1) Show focus duration and challenge pool*/}
                <Pressable onPressIn={onPressIn} onPressOut={onPressOut}
                           onPress={() => {nav.goBack()}}>
                    <Animated.View style={[styles.card, { transform: [{ scale }], paddingBottom: 10, paddingTop: 10 }]}>
                        <View style={styles.cardInfoRow}>
                            <Text style={styles.cardInfoTitle}>Focus Time: </Text>
                            <Text style={styles.cardInfoText}>{humanTime}</Text>
                        </View>
                        <View style={styles.cardInfoRow}>
                            <Text style={styles.cardInfoTitle}>Selected Challenges: </Text>
                            <Text style={styles.cardInfoText}>{effectiveChallengeCount}</Text>
                        </View>
                    </Animated.View>
                </Pressable>
                <View style={[styles.divider, {marginVertical: 0}]}/>

                {/* 2) Select group and gen invite code*/}
                {!disableGroupSelect && (
                    <View ref={triggerRef} onLayout={() => {
                        requestAnimationFrame(() => {
                            const node = findNodeHandle(triggerRef.current);
                            if (!node) return;
                            triggerRef.current?.measureInWindow?.((x, y, w, h) => {
                                setTriggerBottom(y + h);
                            });
                        });}}>
                        <AppDropdownList
                            items={items}
                            selectedValue={groupId}
                            onChange={onSelect}
                            placeholder="Select a group..."
                            listHeader="My Groups"
                            emptyListPlaceholder="Not the owner of any group"
                            maxListHeight={maxListH}
                            panelSlot={groupId ? (
                                <InviteInlineRow
                                    code={inviteCode}
                                    active={active}
                                    countdown={countdown}
                                    onCopy={onCopy}
                                    onRefresh={onRefresh}
                                />
                            ) : null}
                            panelSlotVisible={!!groupId}
                        />
                    </View>
                )}

                {/* OR: only appear when both 2 and 3 showup */}
                {!disableGroupSelect && !disableJoin && (
                    <View style={{ alignItems: "center", marginVertical: -10 }}>
                        <Text style={{ color: "#6B7280", fontSize: 16 }}>— OR —</Text>
                    </View>
                )}

                {/* 3) Join */}
                {!disableJoin && (
                    <View style={[styles.card, { paddingBottom: 10, paddingTop: 10 }]}>
                        {!joinedGid ? (
                            <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 4 }}>
                                <TextInput
                                    placeholder="Enter invite code"
                                    value={joinInput}
                                    onChangeText={(t) => { setJoinInput(t.toUpperCase()); setJoinError(null); }}
                                    style={{ flex: 1, fontSize: 18, fontWeight: fontWeights.semibold }}
                                />
                                <AppInlineButton
                                    onPress={handleJoin}
                                    disabled={joining}
                                    style={[
                                        styles.inlineButton,
                                        { marginLeft: 12 },
                                        (joining) && styles.disabled,
                                    ]}
                                    label={joining ? "Joining..." : "Join"}
                                />
                            </View>
                        ) : (
                            <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 8 }}>
                                <Text style={[{ flex: 1, fontSize: 18, fontWeight: fontWeights.semibold }]} numberOfLines={1}>
                                    {(groups.find(g => g.id === joinedGid)?.name) || joinedGid}
                                </Text>
                            </View>
                        )}
                        {!!joinError && <Text >{joinError}</Text>}
                    </View>
                )}

                {/* 4) Lobby */}
                {participants !== null && (
                    <View style={[styles.card, { paddingBottom: 10, paddingTop: 10 }]}>
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8, paddingTop: 6 }}>
                            <Text style={{ fontSize: 18, fontWeight: fontWeights.semibold }}>Accepted ({participants.length})</Text>
                            <AppInlineButton label={"Leave"} style={[styles.inlineButton]} onPress={async () => {
                                const gidToLeave = joinedGid ?? groupId;
                                if (!gidToLeave) return;
                                // use endInvite or leave based on ownership
                                const g = groups.find(g => g.id === gidToLeave);
                                const amOwner = !!meUid && g?.ownerId === meUid;
                                if (amOwner) {
                                    await endInvite();
                                } else {
                                    await leave();
                                }

                            }}/>
                        </View>
                        {participants.length === 0 ? (
                            <Text style={{color: "#6B7280"}}>No members joined yet.</Text>
                        ) : (
                            <FlatList
                                data={participants}
                                keyExtractor={(m) => m.uid}
                                ItemSeparatorComponent={() => <View style={{height: 1, backgroundColor: "#F3F4F6"}}/>}
                                renderItem={({item}) => (
                                    <View style={{
                                        paddingVertical: 12,
                                        flexDirection: "row",
                                        alignItems: "center",
                                        justifyContent: "space-between"
                                    }}>
                                        <View style={{flexDirection: "row", alignItems: "center", gap: 10}}>
                                            <View style={{
                                                width: 32, height: 32, borderRadius: 16, backgroundColor: "#E5E7EB",
                                                alignItems: "center", justifyContent: "center"
                                            }}>
                                                <Text style={{
                                                    fontSize: 12,
                                                    color: "#6B7280"
                                                }}>{item.name?.[0]?.toUpperCase() ?? item.uid[0]?.toUpperCase()}</Text>
                                            </View>
                                            <View>
                                                <Text style={{
                                                    fontSize: 16,
                                                    fontWeight: item.uid === meUid ? "700" : "500",
                                                    color: "#111827"
                                                }}>
                                                    {item.name || item.uid}
                                                    {item.uid === meUid ? " (me)" : ""}
                                                    {/*  owner mark  */}
                                                </Text>
                                                {!!item.joinedAt && (
                                                    <Text style={{fontSize: 12, color: "#6B7280", marginTop: 2}}>
                                                        {formatJoinedTime(item.joinedAt)}
                                                    </Text>
                                                )}
                                            </View>
                                        </View>
                                        {/* Reserved for future actions, e.g., kick participants */}
                                    </View>
                                )}
                            />
                        )}
                    </View>
                )}

                {/* 5) CTA only owner */}
                {(groups.find(g => g.id === groupId)?.ownerId === meUid) && (
                    <View style={[]}>
                        <View style={styles.btnCell}>
                            <AppButton
                                label={"Start Session"}
                                onPress={async () => {
                                    const sid = genId();
                                    try {
                                        await setDoc(groupSessionDocRef(groupId!, sid), {
                                            sessionId: sid,
                                            startedAt: Date.now(),
                                            focusTotalMs: 0,
                                            challengesDone: 0,
                                            pointsEarned: 0,
                                            challengeSubpool: Array.from(challengePoolId),
                                            groupId: groupId,
                                            hostId: meUid,
                                            participants: participants?.map(p => p.uid) || [],
                                        } as GroupSessionSummary);
                                        nav.replace("GroupSession", {
                                            groupId: groupId!,
                                            sid: sid,
                                            totalMs: ((focusH * 3600) + (focusM * 60) + focusS) * 1000,
                                        });
                                        await markInviteExpired(groupId!, inviteCode);
                                        await leaveLobby({ groupId: groupId!, uid: meUid });
                                        setGroupId(null);
                                        setActive(false);
                                        setRemainMs(0);
                                    } catch (e) {
                                        console.error("Error creating session summary:", e);
                                    }
                                }}
                            />
                        </View>
                    </View>
                )}
            </View>
        </View>
    );
}
