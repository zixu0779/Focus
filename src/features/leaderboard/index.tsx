import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, FlatList, ActivityIndicator, Pressable, StyleSheet, Image } from "react-native";
import { GroupDoc, WithId } from "@/shared/types/models";
import {
  subscribeGroupLeaderboardWithUsers,
  subscribeMyGroups,
  type LeaderboardRowWithUser
} from "@/services";
import { alertError } from "@/shared/utils/alerts";
import { baseStyles } from "@/shared/styles/BaseStyle";
import { auth, db } from "@/shared/firebase";
import {
  doc,
  onSnapshot,
  collection,
  query,
  where,
} from "firebase/firestore";
import { BADGES } from "@/shared/constants/thresholds";

export default function LeaderboardScreen() {
  const [groups, setGroups] = useState<Array<WithId<GroupDoc>>>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [gid, setGid] = useState<string | undefined>(undefined);

  const [rows, setRows] = useState<LeaderboardRowWithUser[]>([]);
  const [loading, setLoading] = useState(false);

  // --- live badge sync per user ---
  const [badgesByUid, setBadgesByUid] = useState<Record<string, string | undefined>>({});
  const userUnsubsRef = useRef<Map<string, () => void>>(new Map()); // uid -> unsubscribe (user doc)

  // --- live points (personal + group) per user ---
  const [pointsByUid, setPointsByUid] = useState<Record<string, number | undefined>>({});
  const pointsUnsubsRef = useRef<Map<string, () => void>>(new Map()); // uid -> unsubscribe (both collections)

  // quick lookup map for badge id -> icon
  const badgeIconMap = useMemo(() => {
    const m = new Map<string, any>();
    for (const b of BADGES) m.set(b.id, b.icon);
    return m;
  }, []);
  const defaultAvatar = BADGES[0]?.icon;

  // cleanup helpers
  const cleanupUserListeners = () => {
    userUnsubsRef.current.forEach((u) => { try { u(); } catch {} });
    userUnsubsRef.current.clear();
  };
  const cleanupPointsListeners = () => {
    pointsUnsubsRef.current.forEach((u) => { try { u(); } catch {} });
    pointsUnsubsRef.current.clear();
  };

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

    // clear all listeners when switching group
    cleanupUserListeners();
    cleanupPointsListeners();
    setBadgesByUid({});
    setPointsByUid({});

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
    return () => {
      unsub?.();
      cleanupUserListeners();
      cleanupPointsListeners();
    };
  }, [gid]);

  // Subscribe to each member's user doc (badge) and session/group points
  useEffect(() => {
    const needed = new Set(rows.map((r) => r.uid));

    // --- clean up listeners for users no longer present
    userUnsubsRef.current.forEach((unsub, uid) => {
      if (!needed.has(uid)) {
        try { unsub(); } catch {}
        userUnsubsRef.current.delete(uid);
      }
    });
    pointsUnsubsRef.current.forEach((unsub, uid) => {
      if (!needed.has(uid)) {
        try { unsub(); } catch {}
        pointsUnsubsRef.current.delete(uid);
      }
    });

    // --- add listeners for new users
    needed.forEach((uid) => {
      // user doc (badge)
      if (!userUnsubsRef.current.has(uid)) {
        const ref = doc(db, "users", uid);
        const unsub = onSnapshot(
          ref,
          (snap) => {
            const d = snap.data() as any | undefined;
            const badgeId = d?.badge as string | undefined;
            setBadgesByUid((prev) => (prev[uid] === badgeId ? prev : { ...prev, [uid]: badgeId }));
          },
          () => {
            setBadgesByUid((prev) => (prev[uid] ? prev : { ...prev, [uid]: undefined }));
          }
        );
        userUnsubsRef.current.set(uid, unsub);
      }

      // points (personal + group)
      if (!pointsUnsubsRef.current.has(uid)) {
        const sessionsCol = collection(db, "users", uid, "sessions");
        const groupSessionsCol = collection(db, "users", uid, "group_sessions");

        const unsubPersonal = onSnapshot(
          query(sessionsCol, where("startedAt", ">", 0)),
          (snap) => {
            let pSum = 0;
            snap.forEach((d) => {
              const pts = Number((d.data() as any)?.pointsEarned ?? 0);
              if (Number.isFinite(pts)) pSum += pts;
            });
            setPointsByUid((prev) => {
              const old = prev[uid] ?? 0;
              const groupPart = (prev as any)[`__g_${uid}`] ?? 0;
              const next = pSum + groupPart;
              if (old === next) return prev;
              return { ...prev, [uid]: next, [`__p_${uid}`]: pSum, [`__g_${uid}`]: groupPart };
            });
          },
          () => {
            setPointsByUid((prev) => {
              const groupPart = (prev as any)[`__g_${uid}`] ?? 0;
              const next = groupPart;
              return { ...prev, [uid]: next, [`__p_${uid}`]: 0, [`__g_${uid}`]: groupPart };
            });
          }
        );

        const unsubGroup = onSnapshot(
          query(groupSessionsCol, where("finishedAt", ">", 0)),
          (snap) => {
            let gSum = 0;
            snap.forEach((d) => {
              const pts = Number((d.data() as any)?.pointsEarned ?? 0);
              if (Number.isFinite(pts)) gSum += pts;
            });
            setPointsByUid((prev) => {
              const old = prev[uid] ?? 0;
              const personalPart = (prev as any)[`__p_${uid}`] ?? 0;
              const next = personalPart + gSum;
              if (old === next) return prev;
              return { ...prev, [uid]: next, [`__p_${uid}`]: personalPart, [`__g_${uid}`]: gSum };
            });
          },
          () => {
            setPointsByUid((prev) => {
              const personalPart = (prev as any)[`__p_${uid}`] ?? 0;
              const next = personalPart;
              return { ...prev, [uid]: next, [`__p_${uid}`]: personalPart, [`__g_${uid}`]: 0 };
            });
          }
        );

        // combine both unsubs
        const combinedUnsub = () => {
          try { unsubPersonal(); } catch {}
          try { unsubGroup(); } catch {}
        };
        pointsUnsubsRef.current.set(uid, combinedUnsub);
      }
    });

    // cleanup on unmount handled by outer effect
  }, [rows]);

  // Prepare display rows
  const myUid = auth.currentUser?.uid;
  const items = useMemo(() => {
    const ordered = [...rows]
      .map((r) => {
        const display =
          (r.user?.nickName && String(r.user.nickName)) ||
          (r.user?.username ? `@${r.user.username}` : r.uid.slice(0, 6));

        // live badge
        const liveBadgeId = badgesByUid[r.uid];
        const badgeId = liveBadgeId ?? ((r.user as any)?.badge as string | undefined);
        const avatarSource = (badgeId && badgeIconMap.get(badgeId)) || defaultAvatar;

        // live points (personal + group)
        const totalPts = pointsByUid[r.uid]; // undefined while loading

        return {
          key: `${r.groupId}_${r.uid}`,
          uid: r.uid,
          display,
          points: totalPts,
          avatarSource,
        };
      })
      .sort((a, b) => (b.points ?? 0) - (a.points ?? 0));

    return ordered.map((it, idx) => ({ ...it, rank: idx + 1, isMe: it.uid === myUid }));
  }, [rows, myUid, badgesByUid, pointsByUid, badgeIconMap, defaultAvatar]);

  // --- UI ---
  return (
    <View style={baseStyles.screen}>
      {/* Header */}
      <View style={baseStyles.header}>
        <Text style={baseStyles.headerTag}>Make it to the top</Text>
        {("headerTitle" in baseStyles ? (
          <>
            {/* @ts-ignore */}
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
                  {/* Avatar = user's selected badge (live) */}
                  <Image source={item.avatarSource} style={styles.avatar} />
                  <Text style={styles.name} numberOfLines={1}>{item.display}</Text>
                  <Text style={styles.points}>
                    <Text style={styles.pointsNumber}>
                      {typeof item.points === "number" ? item.points : "…"}
                    </Text>{" "}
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
  heroTitle: { color: "white", fontSize: 44, fontWeight: "800", letterSpacing: 0.5 },
  heroSubtitle: { color: "white", fontSize: 16, opacity: 0.85, marginTop: 10 },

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

  // Avatar = badge image
  avatar: { width: 32, height: 32, borderRadius: 16, marginRight: 10 },

  name: { flex: 1, fontSize: 16, fontWeight: "700", color: "#2F2F2F" },

  points: { marginLeft: 10, minWidth: 76, alignItems: "flex-end" as const },
  pointsNumber: { fontSize: 18, fontWeight: "800", color: "#D64B31" },
  pointsUnit: { fontSize: 16, color: "#D64B31", fontWeight: "700" },

  centerFill: { flex: 1, alignItems: "center", justifyContent: "center" },
  centerPad: { paddingTop: 24, alignItems: "center" },
});