import React, {useEffect, useMemo, useState} from "react";
import {View, Text, FlatList, ActivityIndicator, Pressable, StyleSheet} from "react-native";
import {GroupDoc, WithId} from "@/shared/types/models";
import {
  subscribeGroupLeaderboardWithUsers,
  subscribeMyGroups,
  type LeaderboardRowWithUser
} from "@/services";
import {alertError} from "@/shared/ui/alerts";
import { baseStyles } from "@/shared/styles/BaseStyle";
import { auth } from "@/shared/firebase";

export default function LeaderboardScreen() {
  const [groups, setGroups] = useState<Array<WithId<GroupDoc>>>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [gid, setGid] = useState<string | undefined>(undefined);

  const [rows, setRows] = useState<LeaderboardRowWithUser[]>([]);
  const [loading, setLoading] = useState(false);

  // Load my groups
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

  // Load leaderboard for active group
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

  // Prepare display rows
  const myUid = auth.currentUser?.uid;
  const items = useMemo(() => {
    const ordered = [...rows]
      .map(r => ({
        key: `${r.groupId}_${r.uid}`,
        uid: r.uid,
        display: (r.user?.nickName && String(r.user.nickName))
          || (r.user?.username ? `@${r.user.username}` : r.uid.slice(0, 6)),
        points: r.points ?? 0,
      }))
      .sort((a, b) => b.points - a.points);
    return ordered.map((it, idx) => ({ ...it, rank: idx + 1, isMe: it.uid === myUid }));
  }, [rows, myUid]);

  // --- UI ---
  return (
    <View style={baseStyles.screen}>
      {/* Header: identical container as Home */}
      <View style={baseStyles.header}>
        <Text style={baseStyles.headerTag}>Make it to the top</Text>
        {/* If you have headerTitle/subtitle in baseStyles (used on Home), use them for perfect match */}
        {("headerTitle" in baseStyles ? (
          <>
            {/* @ts-ignore - index signature for style map */}
            <Text style={(baseStyles as any).headerTitle}>Leaderboard</Text>
            {/* @ts-ignore */}
            <Text style={(baseStyles as any).headerSubtitle}>
              Pick a group and check the board.
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.heroTitle}>Leaderboard</Text>
            <Text style={styles.heroSubtitle}>Pick a group and check the board.</Text>
          </>
        ))}
      </View>

      {/* Body matches Home spacing; background inherits from baseStyles.screen */}
      <View style={styles.pageBody}>
        {/* Group pills */}
        <View style={styles.pillsRow}>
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
                  style={[styles.pill, active ? styles.pillActive : styles.pillInactive]}
                >
                  <Text numberOfLines={1} style={[styles.pillLabel, active && styles.pillLabelActive]}>
                    {g.name ?? g.id}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>

        {/* Leaderboard card */}
        {!gid ? (
          <View style={styles.centerFill}><Text>Select a group to view members.</Text></View>
        ) : loading ? (
          <View style={styles.centerFill}><ActivityIndicator /></View>
        ) : items.length === 0 ? (
          <View style={styles.centerPad}><Text>No members found in this group.</Text></View>
        ) : (
          <View style={styles.card}>
            <FlatList
              data={items}
              keyExtractor={(it) => it.key}
              ItemSeparatorComponent={() => <View style={styles.rowDivider} />}
              renderItem={({ item }) => (
                <View style={[styles.row, item.isMe && styles.meRow]}>
                  <View style={styles.rankCell}>{renderRankBadge(item.rank)}</View>
                  <View style={styles.avatar} />
                  <Text style={styles.name} numberOfLines={1}>{item.display}</Text>
                  <Text style={styles.points}>
                    <Text style={styles.pointsNumber}>{item.points}</Text>{" "}
                    <Text style={styles.pointsUnit}>pts</Text>
                  </Text>
                </View>
              )}
            />
          </View>
        )}
      </View>
    </View>
  );
}

/** ---- helpers ---- */
function renderRankBadge(rank: number) {
  const top = rank <= 3;
  const bg = rank === 1 ? "#F7D65A" : rank === 2 ? "#DADCE0" : rank === 3 ? "#E7B085" : "transparent";
  const txt = "#3B2E1B";
  return (
    <View style={[styles.rankBadge, top && { backgroundColor: bg }]}>
      <Text style={[styles.rankText, { color: txt }]}>{rank}</Text>
    </View>
  );
}

/** ---- styles ---- */
const styles = StyleSheet.create({
  // Fallback title/subtitle if you don’t have them in baseStyles:
  heroTitle: { color: "white", fontSize: 44, fontWeight: "800", letterSpacing: 0.5 },
  heroSubtitle: { color: "white", fontSize: 16, opacity: 0.85, marginTop: 10 },

  // Body spacing mirrors Home's container (no extra margins around header)
  pageBody: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28 },

  pillsRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  pillInactive: { backgroundColor: "transparent", borderColor: "#D8D6D0" },
  pillActive: { backgroundColor: "#EFE8DC", borderColor: "#6B4F33" },
  pillLabel: { fontSize: 14, color: "#6B6B6B" },
  pillLabelActive: { fontWeight: "700", color: "#3B2E1B" },

  card: {
    backgroundColor: "white",
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 3,
  },

  row: { flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: 6 },
  meRow: { backgroundColor: "#FFF8EC", borderRadius: 12 },
  rowDivider: { height: 1, backgroundColor: "#E9E4DC", marginHorizontal: 6 },

  rankCell: { width: 36, alignItems: "center", justifyContent: "center" },
  rankBadge: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  rankText: { fontSize: 16, fontWeight: "800" },

  avatar: { width: 32, height: 32, borderRadius: 16, marginRight: 10, backgroundColor: "#E3E3E3" },
  name: { flex: 1, fontSize: 16, fontWeight: "700", color: "#2F2F2F" },

  points: { marginLeft: 10, minWidth: 76, alignItems: "flex-end" as const },
  pointsNumber: { fontSize: 18, fontWeight: "800", color: "#D64B31" },
  pointsUnit: { fontSize: 16, color: "#D64B31", fontWeight: "700" },

  centerFill: { flex: 1, alignItems: "center", justifyContent: "center" },
  centerPad: { paddingTop: 24, alignItems: "center" },
});
