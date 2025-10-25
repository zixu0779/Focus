import React from "react";
import { View, ViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SafeScreen({ style, children, ...rest }: ViewProps) {
    return (
        <SafeAreaView style={{ flex: 1 }}>
            <View style={[{ flex: 1, padding: 16 }, style]} {...rest}>
                {children}
            </View>
        </SafeAreaView>
    );
}
