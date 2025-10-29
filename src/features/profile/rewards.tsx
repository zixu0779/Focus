import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,} from "react-native";
import { BADGES, TITLES } from "@/shared/constants/thresholds";
import { getUnlockedBadges, getUnlockedTitles } from "@/features/profile/unlock";

import { useNavigation, useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { ProfileStackParamList } from "@/navigation/ProfileNavigator";

import { baseStyles } from "@/shared/styles/BaseStyle";
import HeaderBackButton from "@/shared/components/HeaderBackButton";

type R = RouteProp<ProfileStackParamList, "Rewards">;

export default function RewardsScreen() {
    const navigation = useNavigation();
    const { params } = useRoute<R>();
    const total = params.total;

    // 
    const unlockedBadges = getUnlockedBadges(total);
    const unlockedTitles = getUnlockedTitles(total);

    // 
    const isUnlocked = (list: any[], id: string) => list.some((x) => x.id === id);

    return (
        <View style={styles.screen}>

        {/* header */}
        <View style={[baseStyles.header, {paddingTop: 40}]}>
            <HeaderBackButton targetRoute={"Profile"} />
            <Text style={baseStyles.headerTag}>Little wins add up</Text>
            <Text style={baseStyles.headerTitle}>Rewards</Text>
            <Text style={baseStyles.headerSubtitle}>
            Celebrate your progress with badges and titles!
            </Text>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20 }}>
            {/* Points */}
            <View style={[baseStyles.card, {marginBottom: 18}]}>
            <Text style={styles.cardTitle}>Current Points:</Text>
            <Text style={styles.cardValue}>{total} pts</Text>
            </View>

            {/* ====== Badges ====== */}
            <Text style={styles.sectionH}>Badges</Text>
            <View style={[baseStyles.card, {paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0}]}>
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
            <View style={[baseStyles.card, {paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0}]}>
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
