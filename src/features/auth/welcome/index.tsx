import React from "react";
import { View, Text, Image, Pressable, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import SafeScreen from "@/shared/components/SafeScreen";

export default function WelcomeScreen() {
  const nav = useNavigation<any>();

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <SafeScreen style={styles.screen}>
        {/* App logo / mascot */}
        <Image
          source={require("../../../../assets/login-logo.png")}
          style={styles.logo}
          resizeMode="cover"
        />

        {/* Wordmark + tagline */}
        <Text style={styles.appName}>
          F O C <Text style={{ color: "#F59E0B" }}>U S</Text>
        </Text>
        <Text style={styles.tagline}>"Focus on us, grow together"</Text>

        <View style={{ height: 32 }} />

        {/* Primary CTA */}
        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && { transform: [{ scale: 0.99 }] }]}
          onPress={() => nav.navigate("Register")}
        >
          <Text style={styles.primaryBtnText}>Get Started Studying</Text>
        </Pressable>

        {/* Secondary CTA */}
        <Pressable
          style={({ pressed }) => [styles.secondaryBtn, pressed && { transform: [{ scale: 0.99 }] }]}
          onPress={() => nav.navigate("Login")}
        >
          <Text style={styles.secondaryBtnText}>I already have an account</Text>
        </Pressable>
      </SafeScreen>
    </View>
  );
}

const COLORS = {
  bg: "#F7EFE3",
  brown: "#6B4A2A",
  textDark: "#653F22",
  border: "#E7E2D8",
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 200,
    height: 200,
    borderRadius: 32,
    marginBottom: 16,
  },
  appName: {
    fontSize: 36,
    fontWeight: "400",
    color: COLORS.textDark,
    letterSpacing: 10,
  },
  tagline: {
    marginTop: 10,
    color: "#6B7280",
    fontStyle: "italic",
  },
  primaryBtn: {
    height: 52,
    alignSelf: "stretch",
    borderRadius: 14,
    backgroundColor: COLORS.brown,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
  },
  primaryBtnText: {
    color: "white",
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryBtn: {
    height: 52,
    alignSelf: "stretch",
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  secondaryBtnText: {
    color: COLORS.textDark,
    fontSize: 15,
    fontWeight: "700",
  },
});
