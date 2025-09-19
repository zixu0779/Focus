import React from "react";
import { View, ActivityIndicator, Text } from "react-native";

export default function Splash({ text = "Loading..." }: { text?: string }) {
    return (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
            <ActivityIndicator size="large" />
            <Text>{text}</Text>
        </View>
    );
}
