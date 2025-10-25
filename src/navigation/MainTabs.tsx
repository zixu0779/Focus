import React from "react";
import {BottomTabNavigationOptions, createBottomTabNavigator} from "@react-navigation/bottom-tabs";
import { Image } from "react-native";
import Home from "@/features/home";
import Group from "@/navigation/GroupsNavigator";
import Leaderboard from "@/features/leaderboard";
import Profile from "@/features/profile";
import Session from "@/features/session";
import Feather from '@expo/vector-icons/Feather';
import { colors, fontWeights } from "@/shared/styles/themes";

type MainTabParamList = {
    Home: undefined;
    Group: undefined;
    Leaderboard: undefined;
    Session: undefined;
    Profile: undefined;
};

const Tabs = createBottomTabNavigator<MainTabParamList>();

const tabScreenOptions: BottomTabNavigationOptions = {
    headerShown: false,
    tabBarStyle: {
        height: 80, alignItems: "center", paddingTop: 8,
        borderRadius: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
    },
    tabBarActiveTintColor: colors.focused,
    tabBarInactiveTintColor: "black",
    tabBarLabelStyle: { fontSize: 12, lineHeight: 18, fontWeight: fontWeights.semibold },
};

const withIcon = (name: keyof typeof Feather.glyphMap):
    BottomTabNavigationOptions => ({
    tabBarIcon: ({ color }) => (
        <Feather name={name} size={32} color={color} style={{ marginBottom: -4}} />
    ),
});

export default function MainTabs() {
    return (
        <Tabs.Navigator screenOptions={tabScreenOptions}>
            <Tabs.Screen name="Home" component={Home} options={withIcon("home")}/>
            <Tabs.Screen name="Group" component={Group} options={withIcon("users")}/>
            <Tabs.Screen name="Session" component={Session} options={withIcon("clock")}/>
            <Tabs.Screen name="Leaderboard" component={Leaderboard} options={withIcon("bar-chart-2")}/>
            <Tabs.Screen name="Profile" component={Profile} options={withIcon("user")}/>
        </Tabs.Navigator>
    );
}
