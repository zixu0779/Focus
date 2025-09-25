import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Image } from "react-native";
import Home from "@/features/home";
import Group from "@/navigation/GroupsNavigator";
import Leaderboard from "@/features/leaderboard";
import Profile from "@/features/profile";
import Session from "@/features/session";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/shared/styles/themes";

type MainTabParamList = {
    Home: undefined;
    Group: undefined;
    Leaderboard: undefined;
    Session: undefined;
    Profile: undefined;
};

const Tabs = createBottomTabNavigator<MainTabParamList>();

export default function MainTabs() {
    return (
        <Tabs.Navigator screenOptions={{ 
            headerShown: false, tabBarActiveTintColor: colors.focused, tabBarStyle: { 
                height: 60, 
                paddingTop: 5, 
                alignItems: "center", 
                borderTopLeftRadius: 12, 
                borderTopRightRadius: 12, 
                shadowColor: "#000", 
                shadowOpacity: 0.1, 
                shadowOffset: { width: 0, height: -1 }, 
                shadowRadius: 3, 
                elevation: 3}
        }}>
            <Tabs.Screen
                name="Home"
                component={Home}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <Ionicons name="home-outline" size={30} color={ focused ? colors.focused : "black" } />
                    ),
                }}
            />
            
            <Tabs.Screen
                name="Group"
                component={Group}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <Ionicons name="people-outline" size={30} color={ focused ? colors.focused : "black" } />
                    ),
                }}
            />
            
            <Tabs.Screen
                name="Session"
                component={Session}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <Ionicons name="timer-outline" size={30} color={ focused ? colors.focused : "black" } />
                    ),
                }}
            />
            
            <Tabs.Screen
                name="Leaderboard"
                component={Leaderboard}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <Ionicons name="stats-chart-outline" size={30} color={ focused ? colors.focused : "black" } />
                    ),
                }}
            />
            
            <Tabs.Screen
                name="Profile"
                component={Profile}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <Ionicons name="person-circle-outline" size={30} color={ focused ? colors.focused : "black" } />
                    ),
                }}
            />

        </Tabs.Navigator>
    );
}
