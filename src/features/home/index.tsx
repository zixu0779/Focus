import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  Easing,
} from "react-native";
import * as Haptics from "expo-haptics";
import { baseStyles } from "@/shared/styles/BaseStyle";
import { auth, db } from "@/shared/firebase";
import {
  doc,
  getDoc,
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { subscribeMyGroups } from "@/services";
import { GroupDoc, WithId } from "@/shared/types/models";
import { useNavigation } from "@react-navigation/native";

export default function HomePage() {
  const [username, setUsername] = useState<string>("");

  // group aggregates
  const [loadingStats, setLoadingStats] = useState(true);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [totalChallenges, setTotalChallenges] = useState(0);

  // monthly sessions tracker
  const [monthlySessions, setMonthlySessions] = useState<number>(0);
  const [loadingMonthly, setLoadingMonthly] = useState<boolean>(true);

  // total points (lifetime)
  const [totalPoints, setTotalPoints] = useState<number>(0);
  const [loadingPoints, setLoadingPoints] = useState<boolean>(true);

  const nav = useNavigation<any>();

  // animations
  const groupCardScale = useRef(new Animated.Value(1)).current;
  const pointsCardScale = useRef(new Animated.Value(1)).current;

  // ------- Fetch username -------
  useEffect(() => {
    const fetchUsername = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const data = userSnap.data();
          if (data.username) setUsername(data.username);
        }
      } catch (err) {
        console.error("Error fetching username:", err);
      }
    };
    fetchUsername();
  }, []);

  // ------- Subscribe to groups & aggregate stats -------
  useEffect(() => {
    setLoadingStats(true);
    const unsub = subscribeMyGroups(
      (groups: Array<WithId<GroupDoc>>) => {
        let minutesSum = 0;
        let challengesSum = 0;
        for (const g of groups) {
          minutesSum += Number(g.timeStudied ?? 0);
          challengesSum += Number(g.totalChallenges ?? 0);
        }
        setTotalMinutes(minutesSum);
        setTotalChallenges(challengesSum);
        setLoadingStats(false);
      },
      (e: any) => {
        console.error("Failed to load groups:", e);
        setTotalMinutes(0);
        setTotalChallenges(0);
        setLoadingStats(false);
      }
    );
    return unsub;
  }, []);

  // ------- Subscribe to this month's finished sessions count -------
  useEffect(() => {
    const u = auth.currentUser;
    if (!u) return;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();

    setLoadingMonthly(true);
    const sessionsCol = collection(db, "users", u.uid, "sessions");

    const qMonthly = query(
      sessionsCol,
      where("finishedAt", ">=", startOfMonth),
      where("finishedAt", "<", startOfNextMonth)
    );

    const unsub = onSnapshot(
      qMonthly,
      (snap) => {
        setMonthlySessions(snap.size);
        setLoadingMonthly(false);
      },
      (err) => {
        console.warn("Failed to load monthly sessions:", err);
        setMonthlySessions(0);
        setLoadingMonthly(false);
      }
    );

    return unsub;
  }, [auth.currentUser?.uid]);

  // ------- Subscribe to total points (lifetime) -------
  useEffect(() => {
    const u = auth.currentUser;
    if (!u) return;

    setLoadingPoints(true);
    const sessionsCol = collection(db, "users", u.uid, "sessions");

    const qSummaries = query(sessionsCol, where("startedAt", ">", 0));

    const unsub = onSnapshot(
      qSummaries,
      (snap) => {
        let sum = 0;
        snap.forEach((d) => {
          const data = d.data() as any;
          const pts = Number(data?.pointsEarned ?? 0);
          if (Number.isFinite(pts)) sum += pts;
        });
        setTotalPoints(sum);
        setLoadingPoints(false);
      },
      (err) => {
        console.warn("Failed to load total points:", err);
        setTotalPoints(0);
        setLoadingPoints(false);
      }
    );

    return unsub;
  }, [auth.currentUser?.uid]);

  const minutesToTimeString = (minutes: number) => {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hrs <= 0) return `${mins}m`;
    if (mins === 0) return `${hrs}h`;
    return `${hrs}h ${mins}m`;
  };

  const animateThen = (val: Animated.Value, to: number, duration: number) =>
    Animated.timing(val, {
      toValue: to,
      duration,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });

  const handlePressGroupCard = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Animated.sequence([
      animateThen(groupCardScale, 0.96, 80),
      animateThen(groupCardScale, 1, 120),
    ]).start(({ finished }) => {
      if (finished) nav.navigate("Group");
    });
  };

  const handlePressPointsCard = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Animated.sequence([
      animateThen(pointsCardScale, 0.96, 80),
      animateThen(pointsCardScale, 1, 120),
    ]).start(({ finished }) => {
      if (finished) nav.navigate("Profile"); // <-- your Profile screen name
    });
  };

  return (
    <View style={baseStyles.screen}>
      {/* ---------- Header ---------- */}
      <View style={baseStyles.header}>
        <Text style={baseStyles.headerTag}>Welcome back,</Text>
        <Text style={baseStyles.headerTitle}>{username ? username : "User"}</Text>
        <Text style={baseStyles.headerSubtitle}>
          Ready to finish the challenge session?
        </Text>
      </View>

      {/* ---------- Main Content ---------- */}
      <View style={styles.container}>
        {/* ---------- Card 1: Your Points + Sessions Tracker (CLICKABLE) ---------- */}
        <TouchableOpacity activeOpacity={0.9} onPress={handlePressPointsCard}>
          <Animated.View style={[styles.card, { transform: [{ scale: pointsCardScale }] }]}>
            {/* Your Points */}
            <View>
              <Text style={styles.cardTitle}>Your Points</Text>
              {loadingPoints ? (
                <Text style={styles.pointsValue}>…</Text>
              ) : (
                <Text style={styles.pointsValue}>{totalPoints}</Text>
              )}
              <Text style={styles.pointsSub}>lifetime</Text>
            </View>

            {/* Divider */}
            <View style={styles.divider} />

            {/* Sessions Tracker */}
            <View>
              <Text style={styles.cardTitle}>Sessions Tracker</Text>
              <View style={styles.trackerRow}>
                <Text style={styles.trackerIcon}>🗓️</Text>
                {loadingMonthly ? (
                  <Text style={styles.trackerText}>…</Text>
                ) : (
                  <>
                    <Text style={styles.trackerText}>{monthlySessions}</Text>
                    <Text style={styles.trackerSubText}> this month</Text>
                  </>
                )}
              </View>
            </View>
          </Animated.View>
        </TouchableOpacity>

        {/* ---------- Card 2: Group Statistics ---------- */}
        <TouchableOpacity activeOpacity={0.9} onPress={handlePressGroupCard}>
          <Animated.View
            style={[styles.card, { transform: [{ scale: groupCardScale }] }]}
          >
            <Text style={styles.cardTitle}>Group Statistics</Text>
            {loadingStats ? (
              <View style={{ marginTop: 8 }}>
                <ActivityIndicator />
              </View>
            ) : (
              <View style={styles.statsRow}>
                <View style={styles.statsItem}>
                  <Text style={styles.statsLabel}>Total Study Time</Text>
                  <Text style={styles.statsValue}>
                    {minutesToTimeString(totalMinutes)}
                  </Text>
                </View>
                <View style={styles.statsItem}>
                  <Text style={styles.statsLabel}>Total Challenges</Text>
                  <Text style={styles.statsValue}>{totalChallenges}</Text>
                </View>
              </View>
            )}
          </Animated.View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ---------- Styles ----------
const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 60,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 20,
    paddingVertical: 22,
    paddingHorizontal: 24,
    marginBottom: 28,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    elevation: 3,
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E5E5",
    marginVertical: 16,
  },
  cardTitle: {
    fontSize: 15,
    color: "#444",
    fontWeight: "600",
    marginBottom: 8,
  },
  pointsValue: {
    fontSize: 26,
    fontWeight: "800",
    color: "#222",
    marginTop: 2,
  },
  pointsSub: {
    fontSize: 12,
    color: "#777",
  },
  trackerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  trackerIcon: { fontSize: 22, marginRight: 10 },
  trackerText: { fontSize: 22, fontWeight: "700", color: "#222" },
  trackerSubText: {
    fontSize: 14,
    color: "#777",
    marginLeft: 6,
    alignSelf: "flex-end",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    gap: 16,
  },
  statsItem: { alignItems: "flex-start", flex: 1 },
  statsLabel: { fontSize: 14, color: "#555" },
  statsValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#222",
    marginTop: 2,
  },
});