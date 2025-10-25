import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import RootNavigator from "@/navigation/RootNavigator";
import {StatusBar} from "react-native";
import {SafeAreaProvider} from "react-native-safe-area-context";
import NoticeProvider from "@/shared/components/FloatingNotice";

export default function App() {
    return (
        <SafeAreaProvider>
            <StatusBar translucent={false} barStyle="dark-content" />
            <NoticeProvider>
                <NavigationContainer>
                    <RootNavigator />
                </NavigationContainer>
            </NoticeProvider>
        </SafeAreaProvider>

    );
}
