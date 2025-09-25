import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Image,
  StyleSheet,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { signInWithEmail } from "@/shared/firebase";
import { alertError, alertInfo } from "@/shared/ui/alerts";
import Screen from "@/shared/components/Screen";

export default function LoginScreen() {
  const nav = useNavigation<any>();
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = email.trim();
    if (!e || !/^\S+@\S+\.\S+$/.test(e)) return "Please enter a valid email.";
    if (!pwd || pwd.length < 6) return "Password must be at least 6 characters.";
    return null;
  }

  async function onSignIn() {
    const err = validate();
    if (err) return alertError(err, "Invalid Input");
    try {
      setLoading(true);
      const user = await signInWithEmail(email.trim(), pwd);
      if (!user.emailVerified) {
        alertInfo(
          "Email Verification Required",
          `Please verify before sign-in. Check your inbox at ${user.email || email}. If it expired, tap "Resend".`
        );
        nav.navigate("VerifyEmail");
      }
    } catch (e: any) {
      alertError(e, "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F7EFE3" }}>
      <Screen style={styles.screen}>
        <View style={styles.card}>
          <Text style={styles.title}>Login</Text>

          <View style={styles.fieldGroup}>
            <TextInput
              placeholder="Email Address"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholderTextColor="#9CA3AF"
              style={styles.input}
            />
            <TextInput
              placeholder="Password"
              value={pwd}
              onChangeText={setPwd}
              secureTextEntry
              placeholderTextColor="#9CA3AF"
              style={[styles.input, { marginTop: 12 }]}
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && { transform: [{ scale: 0.99 }] },
              loading && { opacity: 0.7 },
            ]}
            onPress={onSignIn}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Login"
          >
            {loading ? (
              <ActivityIndicator />
            ) : (
              <Text style={styles.primaryBtnText}>Login</Text>
            )}
          </Pressable>

          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.orText}>OR</Text>
            <View style={styles.divider} />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.googleBtn,
              pressed && { transform: [{ scale: 0.99 }] },
            ]}
            onPress={() => {
              // TODO: wire up Google sign-in
            }}
            accessibilityRole="button"
            accessibilityLabel="Continue with Google"
          >
            <Image
              source={{
                uri:
                  "https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg",
              }}
              style={styles.googleIcon}
            />
            <Text style={styles.googleText}>Continue With Google</Text>
          </Pressable>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Don’t have an account? </Text>
            <Pressable onPress={() => nav.navigate("Register")}>
              <Text style={styles.footerLink}>Create account</Text>
            </Pressable>
          </View>
        </View>
      </Screen>
    </View>
  );
}

const COLORS = {
  bg: "#F7EFE3",
  card: "#FBF6EC",
  textDark: "#653F22",
  brown: "#6B4B2A",
  inputBg: "#FFFFFF",
  inputBorder: "#E7E2D8",
  shadow: "rgba(0,0,0,0.08)",
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    paddingVertical: 28,
    paddingHorizontal: 22,
    shadowColor: COLORS.shadow,
    shadowOpacity: 1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    alignItems: "stretch",
  },
  title: {
    fontSize: 44,
    fontWeight: "800",
    color: COLORS.textDark,
    textAlign: "center",
    marginBottom: 18,
  },
  fieldGroup: {
    marginTop: 6,
    marginBottom: 14,
  },
  input: {
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    shadowColor: COLORS.shadow,
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.brown,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  primaryBtnText: {
    color: "white",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 18,
  },
  divider: {
    flex: 1,
    height: 1.5,
    backgroundColor: "#D6CFC4",
  },
  orText: {
    marginHorizontal: 16,
    fontWeight: "800",
    color: COLORS.textDark,
    letterSpacing: 1,
  },
  googleBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    shadowColor: COLORS.shadow,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  googleIcon: {
    width: 22,
    height: 22,
    marginRight: 10,
  },
  googleText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 18,
  },
  footerText: {
    color: "#6B7280",
  },
  footerLink: {
    color: "#2563EB",
    fontWeight: "700",
  },
});
