import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Button } from "react-native";
import { anonSignIn, watchAuth } from "@/services/firebase/auth";
import { useNavigation } from "@react-navigation/native";

export default function LoginScreen() {
    const [name, setName] = useState("");

    const nav = useNavigation<any>();
    useEffect(() => {
        const unsub = watchAuth(u => { if (u) nav.reset({ index:0, routes:[{ name:"Group" }] }); });
        return () => unsub();
    }, []);
    return (
        <View style={{ padding: 16, gap: 12 }}>
            <Text style={{ fontSize: 20, fontWeight: "bold" }}>Group Study MVP</Text>
            <Text>Enter a nickname (optional), then click to sign in:：</Text>
            <TextInput value={name} onChangeText={setName} placeholder="Nickname"
                       style={{ borderWidth:1, padding:8, borderRadius:6 }}/>
            <Button title="Sign in anonymously" onPress={() => anonSignIn(name)} />
        </View>
    );
}
