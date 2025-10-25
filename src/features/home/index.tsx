import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { baseStyles } from "@/shared/styles/BaseStyle";
import { auth, db } from "@/shared/firebase";
import { doc, getDoc } from "firebase/firestore";

export default function HomePage() {
  const [username, setUsername] = useState<string>("");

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
        } else {
          console.log("No such user document!");
        }
      } catch (err) {
        console.error("Error fetching username:", err);
      }
    };

    fetchUsername();
  }, []);

  return (
    <View style={baseStyles.screen}>
      {/* ---------- Header ---------- */}
      <View style={baseStyles.header}>
        <Text style={baseStyles.headerTag}>Welcome back,</Text>
        <Text style={baseStyles.headerTitle}>
          {username ? username : "User"}
        </Text>
        <Text style={baseStyles.headerSubtitle}>
          Ready to finish the challenge session?
        </Text>
      </View>

      {/* ---------- Main Content ---------- */}
      <View style={styles.container}>
        {/* Combined Card: Upcoming Session + Session Tracker */}
        <View style={styles.card}>
          {/* Upcoming Session */}
          <View>
            <Text style={styles.cardTitle}>Upcoming Session</Text>
            <Text style={styles.time}>🌙 18:00 - 19:00</Text>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Sessions Tracker */}
          <View>
            <Text style={styles.cardTitle}>Sessions Tracker</Text>
            <View style={styles.trackerRow}>
              <Text style={styles.trackerIcon}>🗓️</Text>
              <Text style={styles.trackerText}>16</Text>
              <Text style={styles.trackerSubText}>this month</Text>
            </View>
          </View>
        </View>

        {/* Group Statistics Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Group Statistics</Text>
          <View style={styles.statsRow}>
            <View style={styles.statsItem}>
              <Text style={styles.statsLabel}>Total Study Time:</Text>
              <Text style={styles.statsValue}>28 hours</Text>
            </View>
            <View style={styles.statsItem}>
              <Text style={styles.statsLabel}>Total Sessions:</Text>
              <Text style={styles.statsValue}>7</Text>
            </View>
          </View>
        </View>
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

  time: {
    fontSize: 22,
    color: "#222",
    fontWeight: "500",
  },

  trackerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  trackerIcon: { fontSize: 22, marginRight: 10 },
  trackerText: { fontSize: 22, fontWeight: "700", color: "#222" },
  trackerSubText: { marginLeft: 8, color: "#777", fontSize: 14 },

  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  statsItem: { alignItems: "flex-start" },
  statsLabel: { fontSize: 14, color: "#555" },
  statsValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#222",
    marginTop: 2,
  },
});
