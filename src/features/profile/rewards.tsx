import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { BADGES, TITLES } from "./thresholds";
import { getUnlockedBadges, getUnlockedTitles } from "./unlock";

export default function RewardsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ total?: string }>();
  const total = Number(params.total ?? 0);

  // 
  const unlockedBadges = getUnlockedBadges(total);
  const unlockedTitles = getUnlockedTitles(total);

  // 
  const isUnlocked = (list: any[], id: string) => list.some((x) => x.id === id);

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* header */}
      <View style={styles.hero}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.kicker}>Little wins add up</Text>
        <Text style={styles.title}>Rewards</Text>
        <Text style={styles.subtitle}>
          Celebrate your progress with badges and titles!
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* 当前积分 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Current Points:</Text>
          <Text style={styles.cardValue}>{total} pts</Text>
        </View>

        {/* ====== Badges ====== */}
        <Text style={styles.sectionH}>Badges</Text>
        <View style={styles.listCard}>
          {BADGES.map((b, idx) => {
            const unlocked = isUnlocked(unlockedBadges, b.id);
            return (
              <View
                key={b.id}
                style={[styles.row, idx < BADGES.length - 1 && styles.rowDivider]}
              >
                <Image source={b.icon} style={styles.badgeIcon} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{b.name}</Text>
                </View>

                <Text
                  style={[
                    styles.pointsNeed,
                    { color: unlocked ? "#7B4B2A" : "#D14B4B" },
                  ]}
                >
                  {b.threshold} pts
                </Text>

                {unlocked ? (
                  <Text style={styles.tick}>✓</Text>
                ) : (
                  <Text style={styles.lock}>🔒</Text>
                )}
              </View>
            );
          })}
        </View>

        {/* ====== Titles ====== */}
        <Text style={[styles.sectionH, { marginTop: 18 }]}>Title</Text>
        <View style={styles.listCard}>
          {TITLES.map((t, idx) => {
            const unlocked = isUnlocked(unlockedTitles, t.id);
            return (
              <View
                key={t.id}
                style={[styles.row, idx < TITLES.length - 1 && styles.rowDivider]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{t.name}</Text>
                </View>

                <Text
                  style={[
                    styles.pointsNeed,
                    { color: unlocked ? "#7B4B2A" : "#D14B4B" },
                  ]}
                >
                  {t.threshold} pts
                </Text>

                {unlocked ? (
                  <Text style={styles.tick}>✓</Text>
                ) : (
                  <Text style={styles.lock}>🔒</Text>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF7EC" },

  hero: {
    backgroundColor: "#7B4B2A",
    paddingTop: 36,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  backIcon: { color: "#fff", fontSize: 18, fontWeight: "800" },
  kicker: { color: "#FBEADF", opacity: 0.9, fontSize: 14, marginBottom: 2 },
  title: { color: "#fff", fontSize: 32, fontWeight: "800" },
  subtitle: { color: "#FBEADF", marginTop: 6 },

  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginTop: -10,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
  },
  cardTitle: { fontWeight: "700", fontSize: 16 },
  cardValue: { fontSize: 20, fontWeight: "800", color: "#7B4B2A" },

  sectionH: { fontSize: 16, fontWeight: "700", color: "#3D3D3D", marginBottom: 10 },

  listCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#EEE",
  },
  badgeIcon: { width: 28, height: 28, borderRadius: 14, marginRight: 12 },
  rowTitle: { fontSize: 15, fontWeight: "600", color: "#1F1F1F" },
  pointsNeed: { marginRight: 10, fontWeight: "700" },
  tick: { color: "#7B4B2A", fontWeight: "800" },
  lock: { opacity: 0.4 },
});
