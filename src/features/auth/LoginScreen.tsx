import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Button } from "react-native";
import { anonSignIn, watchAuth } from "@/services/firebase/auth";
import { useNavigation } from "@react-navigation/native";
import {alertError} from "@/utils/alerts";

export default function LoginScreen() {
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(false);
    const nav = useNavigation<any>();

    useEffect(() => {
        const unsub = watchAuth(u => {
            if (u)
                nav.reset({
                    index:0, routes:[{ name:"Group" }]
                });
        });
        return () => unsub();
    }, []);

    async function onSignIn() {
        try {
            setLoading(true);
            await anonSignIn(name.trim());
        } catch (e) {
            alertError(e, "Sign-in failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <View style={{ padding: 16, gap: 12 }}>
            <Text style={{ fontSize: 20, fontWeight: "bold" }}>Group Study MVP</Text>
            <Text>Enter a nickname (optional), then click to sign in:：</Text>
            <TextInput value={name} onChangeText={setName} placeholder="Nickname"
                       autoCapitalize="none" style={{ borderWidth:1, padding:8, borderRadius:6 }}/>
            <Button title={loading ? "Signing in..." : "Sign in anonymously"} onPress={onSignIn} disabled={loading} />
        </View>
    );
}
