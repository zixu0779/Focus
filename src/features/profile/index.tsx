import React from "react";
import {View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Button} from "react-native";
import {auth} from "@/shared/firebase";
// import { Picker } from "@react-native-picker/picker";

export default function Profile() {
  const [title1, setTitle1] = React.useState("Title1");
  const [title2, setTitle2] = React.useState("Title2");

  return (
    <ScrollView style={styles.container}>
      {/* Welcome */}
      <View style={styles.header}>
        <View>
          <Text style={styles.hello}>Hello,</Text>
          <Text style={styles.username}>Denis ^0^</Text>
          <Text style={styles.subTitle}>Title1 Title2</Text>
        </View>
        <Image
          source={require("../../../assets/icon/User.png")}
          style={styles.avatarBig}
        />
      </View>

      {/* personal information */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Personal Information</Text>
        <Text style={styles.info}>Email : example@uni.sydney.edu.au</Text>
        <Text style={styles.info}>id: @siyuan0425</Text>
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
  container: { flex: 1, backgroundColor: "#fefce8" },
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
  avatarBig: { width: 60, height: 60, borderRadius: 30 },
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
