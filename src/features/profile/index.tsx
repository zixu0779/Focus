import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Button } from "react-native";
import { auth, db } from "@/shared/firebase";
import { baseStyles } from "@/shared/styles/BaseStyle";
import { doc, getDoc, getDocs, collection, query, where } from "firebase/firestore";
// import { Picker } from "@react-native-picker/picker";


export default function Profile() {
  const [title1, setTitle1] = React.useState("Title1");
  const [title2, setTitle2] = React.useState("Title2");

  const [username, setUsername] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [totalPoints, setTotalPoints] = useState<number>(0);
  const [allSessionIds, setAllSessionIds] = useState<string[]>([]);

  // Get users username and email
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
        } else {
          console.log("No such user document!");
        }
      } catch (err) {
        console.error("Error fetching username:", err);
      }
    };
    fetchUsername();
  }, []);

  //
  useEffect(() => {
    const fetchSessionsAndPoints = async () => {
      try {
        const collections = ["sessions", "group_sessions"];
        let total = 0;
        const ids: string[] = [];

        for (const colName of collections) {
          const ref = collection(db, colName);
          const snap = await getDocs(ref);

          snap.forEach((doc) => {
            const data = doc.data();
            const id = data.sessionId ?? doc.id; // 优先取字段里的 sessionId
            ids.push(id);
            total += Number(data.pointsEarned ?? 0);
          });
        }

        setAllSessionIds(ids);
        setTotalPoints(total);
        console.log("✅ 所有 SessionId:", ids);
        console.log("✅ 总积分:", total);
      } catch (err) {
        console.error("Error fetching sessions:", err);
      }
    }; fetchSessionsAndPoints();
  }, []);




  return (
    <ScrollView style={baseStyles.screen}>
      {/* Welcome */}

      <View style={[baseStyles.header, { flexDirection: "row", alignItems: "center", justifyContent: "space-between" }]}>
        <View>          
          <Text style={baseStyles.headerTag}>Hello,</Text>
          <Text style={baseStyles.headerTitle}>{username ? username : "User"} ^0^</Text>
          <Text style={styles.subTitle}>Title1 Title2</Text> 
        </View>


        <Image source={require("../../../assets/icon/User.png")} style={styles.avatarBig}/>
      </View>
      

      {/* personal information */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Personal Information</Text>
        <Text style={styles.info}>Email : {email}</Text>
        <Text style={styles.info}>🎯 Total Points: {totalPoints}</Text>
      </View>

      {/* Avatar  */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Avatar</Text>
        <View style={styles.avatarRow}>
          {/* <Image source={require("../../assets/icon/User.png")} style={styles.avatarSmall} />
          <Image source={require("../../assets/icon/User.png")} style={styles.avatarSmall} />
          <Image source={require("../../assets/icon/User.png")} style={styles.avatarSmall} />
          <Image source={require("../../assets/icon/User.png")} style={styles.avatarSmall} /> */}
        </View>
      </View>

      {/* Title choose */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Title</Text>
        {/* <Picker
          selectedValue={title1}
          onValueChange={(itemValue) => setTitle1(itemValue)}
          style={styles.picker}
        >
          <Picker.Item label="Title1" value="Title1" />
          <Picker.Item label="Option A" value="OptionA" />
        </Picker>

        <Picker
          selectedValue={title2}
          onValueChange={(itemValue) => setTitle2(itemValue)}
          style={styles.picker}
        >
          <Picker.Item label="Title2" value="Title2" />
          <Picker.Item label="Option B" value="OptionB" />
        </Picker> */}
      </View>

      {/* log out */}
      <TouchableOpacity style={styles.logoutBtn} onPress={() => auth.signOut()}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 60,
  },

  header: {
    backgroundColor: "#8b5e34",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  hello: { color: "#fff", fontSize: 16 },
  username: { color: "#fff", fontSize: 24, fontWeight: "bold" },
  subTitle: { color: "#fff", fontSize: 14, marginTop: 4 },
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
  cardTitle: { fontWeight: "bold", marginBottom: 8, fontSize: 16 },
  info: { fontSize: 14, marginBottom: 4 },
  avatarRow: { flexDirection: "row", justifyContent: "space-between" },
  avatarSmall: { width: 50, height: 50, borderRadius: 25 },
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
});
