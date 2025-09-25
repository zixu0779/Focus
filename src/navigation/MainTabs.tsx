import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Image } from "react-native";
import Home from "@/features/home";
import Group from "@/navigation/GroupsNavigator";
import Leaderboard from "@/features/leaderboard";
import Profile from "@/features/profile";
import Session from "@/features/session";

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
        <Tabs.Navigator screenOptions={{ headerShown: false, tabBarStyle: { height: 100, paddingTop: 10 }}}>
            <Tabs.Screen
                name="Home"
                component={Home}
                options={{
                tabBarIcon: ({ focused }) => (
                    <Image
                        source={require("../../assets/icon/Home.png")}
                        style={{ width: 30, height: 30, tintColor: focused ? "#8b5e34" : "black" }}
                        resizeMode="contain"
                    />
                ),
                }}
            />
            <Tabs.Screen
                name="Group"
                component={Group}
                options={{
                tabBarIcon: ({ focused }) => (
                    <Image
                        source={require("../../assets/icon/Users.png")}
                        style={{ width: 30, height: 30, tintColor: focused ? "#8b5e34" : "black" }}
                        resizeMode="contain"
                    />
                ),
                }}
            />
            <Tabs.Screen
                name="Leaderboard"
                component={Leaderboard}
                options={{
                tabBarIcon: ({ focused }) => (
                    <Image
                        source={require("../../assets/icon/Barchart-2.png")}
                        style={{ width: 30, height: 30, tintColor: focused ? "#8b5e34" : "black" }}
                        resizeMode="contain"
                    />
                ),
                }}
            />

            <Tabs.Screen
                name="Session"
                component={Session}
                options={{
                    tabBarIcon: ({ focused }) => (
                        <Image
                            source={require("../../assets/icon/Clock.png")}
                            style={{ width: 30, height: 30, tintColor: focused ? "#8b5e34" : "black" }}
                            resizeMode="contain"
                        />
                    ),
                }}
            />

            <Tabs.Screen
                name="Profile"
                component={Profile}
                options={{
                tabBarIcon: ({ focused }) => (
                    <Image
                    source={require("../../assets/icon/User.png")}
                    style={{ width: 30, height: 30, tintColor: focused ? "#8b5e34" : "gray" }}
                    resizeMode="contain"
                    />
                ),
                }}
            />

        </Tabs.Navigator>
    );
}
