import React, { useState } from "react";
import { View, Text, TextInput, Button } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { alertError, alertInfo } from "@/shared/ui/alerts";
import { signUpWithEmail } from "@/shared/firebase";
import Screen from "@/shared/components/Screen";
import { validateUsername } from "@/shared/utils/validators";
import { claimUsername, normalizeUsername, updateNickName } from "@/services";
import { User, deleteUser } from "firebase/auth";

export default function SignUpScreen() {
    const nav = useNavigation<any>();
    const [username, setUsername] = useState("");
    const [nickName, setNickName] = useState("");
    const [email, setEmail] = useState("");
    const [pwd, setPwd] = useState("");
    const [loading, setLoading] = useState(false);

    // TODO: stronger validation rules
    function validate() {
        try {
            validateUsername(username);
        } catch (e: any) {
            return alertError(e, "Invalid Username");
        }
        const n = nickName.trim();
        const e = email.trim();
        if (n && n.length < 2)
            return alertInfo("Invalid nickName", "nickName must be at least 2 characters.");
                if (!e || !/^\S+@\S+\.\S+$/.test(e))
            return alertInfo("Invalid Email", "Email format is incorrect.");
        if (!pwd || pwd.length < 6)
            return alertInfo("Invalid Password", "Password must be at least 6 characters.");
        if (!/[A-Za-z]/.test(pwd) || !/[0-9]/.test(pwd))
            return alertInfo("Invalid Password", "Password should include letters and numbers.");
        return null;
    }

    async function onCreateAccount() {
        validate();

        const slug = normalizeUsername(username);
        setLoading(true);
        let createdUser: User | null = null;

        try {
            createdUser = await signUpWithEmail(email.trim(), pwd);
            await claimUsername(slug);
            if (nickName.trim()) {
                await updateNickName(nickName.trim());
            }

            alertInfo("Account Created", "We emailed you a verification link. Please open it.");
            nav.navigate("VerifyEmail");
        } catch (e: any) {
            if (createdUser) {
                try { await deleteUser(createdUser); } catch {}
            }

            const code = e?.code as string | undefined;
            if (code === "auth/email-already-in-use") {
                return alertInfo("Email Already in Use", "Try signing in or use another email.");
            }
            if (code === "auth/invalid-email") {
                return alertInfo("Invalid Email", "Please enter a valid email address.");
            }
            if (code === "auth/weak-password") {
                return alertInfo("Weak Password", "Password should be at least 6 characters.");
            }
            if (code === "username_reserved" || code === "invalid_format") {
                return alertInfo("Invalid Username", e.message || " Please choose another username.");
            }
            alertError(e, "Sign up failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <Screen style={{ gap: 12 }}>
            <Text style={{ fontSize: 20, fontWeight: "bold" }}>Create your account</Text>


            <TextInput
                placeholder="Username (required, a-z 0-9 . _ -)"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                style={{ borderWidth: 1, padding: 8, borderRadius: 6 }}
            />
            <TextInput
                placeholder="Nickname (optional)"
                value={nickName}
                onChangeText={setNickName}
                autoCapitalize="none"
                style={{ borderWidth: 1, padding: 8, borderRadius: 6 }}
            />
            <TextInput
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                style={{ borderWidth: 1, padding: 8, borderRadius: 6 }}
            />
            <TextInput
                placeholder="Password (min 6 chars)"
                value={pwd}
                onChangeText={setPwd}
                secureTextEntry
                style={{ borderWidth: 1, padding: 8, borderRadius: 6 }}
            />

            <Button title={loading ? "Creating..." : "Create account"} onPress={onCreateAccount} disabled={loading} />

            <View style={{ flexDirection: "row", marginTop: 12 }}>
                <Text>Already have an account? </Text>
                <Text onPress={() => nav.replace("Login")} style={{ color: "#2563eb", fontWeight: "600" }}>
                    Back to login
                </Text>
            </View>
        </Screen>
    );
}
