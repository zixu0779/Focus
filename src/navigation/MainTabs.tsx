import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Group from "@/features/group";
import Leaderboard from "@/features/leaderboard";
import Challenges from "@/features/challenges";
import Session from "@/features/session";

type MainTabParamList = {
    Group: undefined;
    Leaderboard: undefined;
    Challenges: undefined;
    Session: undefined;
};

const Tabs = createBottomTabNavigator<MainTabParamList>();

export default function MainTabs() {
    return (
        <Tabs.Navigator screenOptions={{ headerShown: false }}>
            <Tabs.Screen name="Group" component={Group} />
            <Tabs.Screen name="Leaderboard" component={Leaderboard} />
            <Tabs.Screen name="Challenges" component={Challenges} />
            <Tabs.Screen name="Session" component={Session} />
        </Tabs.Navigator>
    );
}
