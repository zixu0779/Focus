import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  AppState,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { auth, sendVerificationEmail } from "@/shared/firebase";
import { useAuth } from "@/app/providers/AuthProvider";
import SafeScreen from "@/shared/components/SafeScreen";
import { alertInfo, alertError } from "@/shared/utils/alerts";

export default function VerifyEmailScreen() {
  const { refreshAuth } = useAuth();
  const email = auth.currentUser?.email ?? "(unknown)";
  const [busy, setBusy] = useState(false);

  const checkNow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await refreshAuth();
      if (!auth.currentUser?.emailVerified) {
        alertInfo("Not verified yet", "Open the link in your email, then try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") checkNow();
    });
    return () => sub.remove();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <SafeScreen style={styles.screen}>
        <View style={styles.card}>
          <Text style={styles.title}>Verify Email</Text>

          <Text style={styles.subtitle}>
            We sent a verification link to:
          </Text>
          <Text style={styles.email}>{email}</Text>

          <Pressable
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && { transform: [{ scale: 0.99 }] },
              busy && { opacity: 0.7 },
            ]}
            onPress={checkNow}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="I've verified"
          >
            {busy ? (
              <ActivityIndicator />
            ) : (
              <Text style={styles.primaryBtnText}>I’ve verified</Text>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.secondaryBtn,
              pressed && { transform: [{ scale: 0.99 }] },
              busy && { opacity: 0.7 },
            ]}
            onPress={async () => {
              try {
                setBusy(true);
                await sendVerificationEmail(auth.currentUser!);
                alertInfo("Sent", `A new verification link was sent to ${email}.`);
              } catch (e: any) {
                alertError(e, "Send failed");
              } finally {
                setBusy(false);
              }
            }}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Resend verification email"
          >
            <Text style={styles.secondaryBtnText}>Resend verification email</Text>
          </Pressable>

          <Text style={styles.hint}>
            Tip: If you don’t see it, check your spam folder or try again in a minute.
          </Text>
        </View>
      </SafeScreen>
    </View>
  );
}

const COLORS = {
  bg: "#F7EFE3",
  card: "#FBF6EC",
  textDark: "#653F22",
  brown: "#6B4B2A",
  border: "#E7E2D8",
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
    marginBottom: 10,
  },
  subtitle: {
    textAlign: "center",
    color: "#6B7280",
    marginTop: 6,
  },
  email: {
    textAlign: "center",
    color: COLORS.textDark,
    fontWeight: "700",
    marginTop: 4,
    marginBottom: 18,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.brown,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    color: "white",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  secondaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    shadowColor: COLORS.shadow,
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  secondaryBtnText: {
    color: "#374151",
    fontSize: 15,
    fontWeight: "600",
  },
  hint: {
    textAlign: "center",
    color: "#6B7280",
    marginTop: 14,
    fontSize: 13,
  },
});
