import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity } from "react-native";
import { auth, db } from "@/shared/firebase";
import { baseStyles } from "@/shared/styles/BaseStyle";
import { doc, getDoc, getDocs, collection } from "firebase/firestore";
import { Picker } from "@react-native-picker/picker";
import { useRouter, Link } from "expo-router";
// import { useNavigation } from '@react-navigation/native';

import { BADGES, TITLES } from "./thresholds";
import { getUnlockedBadges, getUnlockedTitles } from "./unlock";

import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { ProfileStackParamList } from "@/navigation/ProfileNavigator";

type Nav = NativeStackNavigationProp<ProfileStackParamList, "Profile">;


export default function Profile() {
  const [username, setUsername] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [totalPoints, setTotalPoints] = useState<number>(0);
  const [allSessionIds, setAllSessionIds] = useState<string[]>([]);
  const [selectedTitle, setSelectedTitle] = useState<string>("");
  const [selectedBadge, setSelectedBadge] = useState<string>("");

  const navigation = useNavigation<Nav>();

  // User information
  useEffect(() => {
    const fetchUsername = async () => {
      const user = auth.currentUser;
      if (!user) return;

      try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const data = userSnap.data();
          if (data.username && data.email) {
            setUsername(data.username);
            setEmail(user.email ?? data.email ?? "");
          }
        }
      } catch (err) {
        console.error("Error fetching username:", err);
      }
    };
    fetchUsername();
  }, []);

  // Total score
  useEffect(() => {
    const fetchSessionsAndPoints = async () => {
      try {
        const collections = ["sessions", "group_sessions"];
        let total = 0;
        const ids: string[] = [];

        for (const colName of collections) {
          const ref = collection(db, "users", auth.currentUser!.uid, colName);
          const snap = await getDocs(ref);

          snap.forEach((doc) => {
            const data = doc.data();
            const id = data.sessionId ?? doc.id;
            ids.push(id);
            total += Number(data.pointsEarned ?? 0);
          });
        }

        setAllSessionIds(ids);
        setTotalPoints(total);
        console.log("✅ all SessionId:", ids);
        console.log("✅ total score:", total);
      } catch (err) {
        console.error("Error fetching sessions:", err);
      }
    };
    fetchSessionsAndPoints();
  }, []);

  // 
  const unlockedBadges = getUnlockedBadges(totalPoints);
  const unlockedTitles = getUnlockedTitles(totalPoints);

  // 
  useEffect(() => {
    if (!selectedTitle && unlockedTitles.length > 0) {
      setSelectedTitle(unlockedTitles[0].name);
    }
  }, [unlockedTitles, selectedTitle]);

  const defaultAvatar = require("../../../assets/badge/lion1.png");
  const selectedBadgeIcon =
    BADGES.find((b) => b.id === selectedBadge)?.icon || defaultAvatar;

  const router = useRouter();
  // const navigation = useNavigation();

  // 
  return (
    <ScrollView style={baseStyles.screen}>
      {/* Header */}
      <View
        style={[
          baseStyles.header,
          { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
        ]}
      >
        <View>
          <Text style={baseStyles.headerTag}>Hello,</Text>
          <Text style={baseStyles.headerTitle}>{username || "User"} ^0^</Text>
          <Text style={styles.subTitle}>
            {TITLES.find((t) => t.id === selectedTitle)?.name || "No Title"}
          </Text>
        </View>

        <Image source={selectedBadgeIcon} style={styles.avatarBig} />

      </View>

      {/* Personal Info */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Personal Information</Text>
        <Text style={styles.info}>Email : {email}</Text>
        <Text style={styles.info}>🎯 Total Points: {totalPoints}</Text>
      </View>

      {/* Rewards */}
      <View style={styles.card}>

        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={styles.cardTitle}>Rewards</Text>
          <TouchableOpacity onPress={() => navigation.navigate("Rewards", { total: totalPoints })}>
            <Text style={styles.linkText}>See All ›</Text>
          </TouchableOpacity>
        </View>

        {/* Badges */}
        <Text style={styles.sectionTitle}>Badges</Text>
        <View style={styles.badgeRow}>
          {BADGES.map((b) => {
            const unlocked = unlockedBadges.some((ub) => ub.id === b.id);
            const isSelected = selectedBadge === b.id;
            return (
              <TouchableOpacity
                key={b.id}
                disabled={!unlocked}
                onPress={() => unlocked && setSelectedBadge(b.id)}
                style={[
                  styles.badgeWrapper,
                  isSelected && styles.badgeSelected,   // 
                  !unlocked && { opacity: 0.3 },
                ]}
              >
                <Image source={b.icon} style={styles.badgeIcon} />
              </TouchableOpacity>
            );
          })}
        </View>


        {/* Titles */}
        <Text style={styles.sectionTitle}>Title</Text>
        <View style={styles.titlesContainer}>
          {TITLES.map((t) => {
            const unlocked = unlockedTitles.some((ut) => ut.id === t.id);
            const isSelected = selectedTitle === t.id;

            return (
              <TouchableOpacity
                key={t.id}
                disabled={!unlocked} // 
                onPress={() => setSelectedTitle(t.id)}
                style={[
                  styles.titleBadge,
                  isSelected && unlocked && styles.titleBadgeSelected, 
                  !unlocked && styles.titleBadgeLocked, // 
                ]}
              >
                <Text
                  style={[
                    styles.titleText,
                    !unlocked && styles.titleTextLocked, // 
                  ]}
                >
                  {t.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Log out */}
      <TouchableOpacity style={styles.logoutBtn} onPress={() => auth.signOut()}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// ===== Styles =====
const styles = StyleSheet.create({
  subTitle: { color: "#fff", fontSize: 20, marginTop: 12, marginBottom: 0 },
  avatarBig: { width: 80, height: 80, borderRadius: 40 },
  card: {
    backgroundColor: "#fff",
    margin: 12,
    padding: 12,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },

  cardTitle: { fontWeight: "bold", marginBottom: 8, fontSize: 28 },
  info: { fontSize: 16, marginBottom: 4 ,margin: 4},

  badgeBox: { alignItems: "center", margin: 4 },
  badgeText: { fontSize: 12, marginTop: 4 },

  picker: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    marginVertical: 6,
    backgroundColor: "#f9fafb",
  },
  
  logoutBtn: {
    backgroundColor: "#8b5e34",
    margin: 20,
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  logoutText: { color: "#fff", fontSize: 16, fontWeight: "bold" },

  /* badge */
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    marginTop: 8,
  },

  badgeWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    margin: 6,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent", 
  },

  badgeSelected: {
    borderColor: "#8b5e34", 
  },

  badgeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginVertical: 10,
  },
  titlesContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  titleBadge: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    marginRight: 8,
    marginBottom: 8,
  },
  titleBadgeSelected: {
    borderColor: "#7B4B2A", // 
    borderWidth: 2,
  },
  titleBadgeLocked: {
    backgroundColor: "#f1f1f1", //
  },
  titleText: {
    fontSize: 14,
    fontWeight: "500",
  },
  titleTextLocked: {
    color: "#999",
  },

  linkText: {
  color: "#7B4B2A", 
  fontWeight: "600",
  fontSize: 14,
  },

});
