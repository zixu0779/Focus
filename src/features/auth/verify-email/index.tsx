import React, {useEffect, useState} from "react";
import {View, Text, Button, Alert, AppState} from "react-native";
import {auth, sendVerificationEmail} from "@/shared/firebase";
import {useAuth} from "@/app/providers/AuthProvider";
import Screen from "@/shared/components/Screen";
import { alertInfo, alertError } from "@/shared/ui/alerts";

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
        // check when app returns to foreground
        const sub = AppState.addEventListener("change", (s) => {
            if (s === "active") checkNow();
        });

        return () => sub.remove();
    }, []);

    return (
        <Screen style={{ gap: 12, flex: 1, justifyContent: "center" }}>
            <Text style={{ fontSize: 20, fontWeight: "bold" }}>Verify your email</Text>
            <Text>We sent a verification link to: {email}</Text>

            <Button title={busy ? "Checking..." : "I’ve verified"} onPress={checkNow} disabled={busy} />
            <Button
                title="Resend verification email"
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
            />
        </Screen>
    );
}
