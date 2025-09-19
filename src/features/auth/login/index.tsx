import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Button, Alert, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { signInWithEmail } from "@/shared/firebase";
import { alertError, alertInfo } from "@/shared/ui/alerts";
import Screen from "@/shared/components/Screen";
import {normalizeUsername} from "@/services";

export default function LoginScreen() {
    const nav = useNavigation<any>();
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [pwd, setPwd] = useState("");
    const [loading, setLoading] = useState(false);

    function validate() {
        // const slug = normalizeUsername(username);
        // if (!/^[a-z0-9._-]{3,20}$/.test(slug))
        //     return "Please enter a valid username.";
        const e = email.trim();
        if (!e || !/^\S+@\S+\.\S+$/.test(e))
            return "Please enter a valid email.";
        if (!pwd || pwd.length < 6)
            return "Password must be at least 6 characters.";
        return null;
    }

    async function onSignIn() {
        const err = validate();
        if (err)
            return alertError(err, "Invalid Input");
        try {
            setLoading(true);
            const user = await signInWithEmail(email.trim(), pwd);
            if (!user.emailVerified) {
                alertInfo("Email Verification Required", "Please verify before sign-in. " +
                    `Check your inbox at ${user.email || email}. If it expired, tap "Resend".`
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
        <Screen style={{ gap: 12 }}>
            <Text style={{ fontSize: 20, fontWeight: "bold" }}>Welcome back</Text>
            <Text>Sign in with your email and password.</Text>

            <TextInput
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                style={{ borderWidth: 1, padding: 8, borderRadius: 6 }}
            />
            <TextInput
                placeholder="Password"
                value={pwd}
                onChangeText={setPwd}
                secureTextEntry
                style={{ borderWidth: 1, padding: 8, borderRadius: 6 }}
            />

            <Button title={loading ? "Signing in..." : "Sign in"} onPress={onSignIn} disabled={loading} />

            <View style={{ flexDirection: "row", marginTop: 12 }}>
                <Text>Don't have an account? </Text>
                <Pressable onPress={() => nav.navigate("Register")}>
                    <Text style={{ color: "#2563eb", fontWeight: "600" }}>Create account</Text>
                </Pressable>
            </View>
        </Screen>
    );
}
