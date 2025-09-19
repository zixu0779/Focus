import React, {useEffect, useMemo, useRef, useState} from "react";
import {View, Text, FlatList, ActivityIndicator, Pressable} from "react-native";
import { useRoute } from "@react-navigation/native";
import { auth, db } from "@/shared/firebase";
import Screen from "@/shared/components/Screen";
import {GroupDoc, MembershipDoc, UserDoc, WithId} from "@/shared/types/models";
import {subscribeGroupLeaderboardWithUsers,
    subscribeMyGroups,
    type LeaderboardRowWithUser
} from "@/services";
import {alertError} from "@/shared/ui/alerts";

export default function LeaderboardScreen() {
    const [groups, setGroups] = useState<Array<WithId<GroupDoc>>>([]);
    const [groupsLoading, setGroupsLoading] = useState(true);
    const [gid, setGid] = useState<string | undefined>(undefined);

    const [rows, setRows] = useState<LeaderboardRowWithUser[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setGroupsLoading(true);
        const unsub = subscribeMyGroups(
            (list) => {
                setGroups(list);
                setGroupsLoading(false);
                if (!gid && list.length > 0) setGid(list[0].id);
            },
            (e) => {
                alertError(e, "Failed to Load Groups");
                setGroupsLoading(false);
            }
        );
        return unsub;
    }, []);

    useEffect(() => {
        if (!gid) return;
        setLoading(true);
        const unsub = subscribeGroupLeaderboardWithUsers(
            gid,
            (list) => {
                setRows(list);
                setLoading(false);
            },
            (e) => {
                alertError(e, "Failed to Load Leaderboard");
                setLoading(false);
            },
            100
        );
        return unsub;
    }, [gid]);

    const enriched = useMemo(() => {
        const items = rows.map((r, idx) => {
            const display =
                (r.user?.nickName && String(r.user.nickName)) ||
                (r.user?.username ? `@${r.user.username}` : r.uid.slice(0, 6));
            const points = r.points ?? 0;
            return { key: `${r.groupId}_${r.uid}`, rank: idx + 1, display, points };
        });
        items.sort((a, b) => a.display.localeCompare(b.display));
        return items.map((it, idx) => ({ ...it, rank: idx + 1 }));
    }, [rows]);

    return (
        <Screen>
            <Text style={{ fontSize: 18, fontWeight: "700" }}>Group Leaderboard</Text>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, marginBottom: 8 }}>
                {groupsLoading ? (
                    <ActivityIndicator />
                ) : groups.length === 0 ? (
                    <Text>You haven't joined any groups yet.</Text>
                ) : (
                    groups.map((g) => {
                        const active = gid === g.id;
                        return (
                            <Pressable
                                key={g.id}
                                onPress={() => setGid(g.id)}
                                style={{
                                    paddingHorizontal: 12,
                                    paddingVertical: 6,
                                    borderWidth: 1,
                                    borderRadius: 999,
                                    backgroundColor: active ? "#eee" : "transparent",
                                    borderColor: active ? "#333" : "#ccc",
                                }}
                            >
                                <Text numberOfLines={1} style={{ fontWeight: active ? "700" : "400" }}>
                                    {g.name ?? g.id}
                                </Text>
                            </Pressable>
                        );
                    })
                )}
            </View>

            {!gid ? (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                    <Text>Select a group to view members.</Text>
                </View>
            ) : loading ? (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                    <ActivityIndicator />
                </View>
            ) : enriched.length === 0 ? (
                <View style={{ paddingTop: 24, alignItems: "center" }}>
                    <Text>No members found in this group.</Text>
                </View>
            ) : (
                <FlatList
                    data={enriched}
                    keyExtractor={(it) => it.key}
                    ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
                    renderItem={({ item }) => (
                        <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8 }}>
                            <Text style={{ width: 36 }}>{item.rank}.</Text>
                            <View style={{ width: 28, height: 28, borderRadius: 14, marginRight: 8, backgroundColor: "#ddd" }} />
                            <Text style={{ flex: 1 }} numberOfLines={1}>{item.display}</Text>
                            <Text>{item.points} pts</Text>
                        </View>
                    )}
                />
            )}
        </Screen>
    );
}
