import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Image } from "react-native";
import Home from "@/features/home";
import Group from "@/features/group";
import Leaderboard from "@/features/leaderboard";
import Challenges from "@/features/challenges";
import Profile from "@/features/profile";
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
        <Tabs.Navigator screenOptions={{ headerShown: false, tabBarStyle: { height: 100, paddingTop: 10 }}}>
            {/* <Tabs.Screen name="Group" component={Group} /> */}
            {/* <Tabs.Screen name="Leaderboard" component={Leaderboard} /> */}
            {/* <Tabs.Screen name="Challenges" component={Challenges} /> */}
            <Tabs.Screen name="Session" component={Session} />

            {/* <Tabs.Screen
                name="Home"
                component={Home}
                options={{
                tabBarIcon: ({ focused }) => (
                    <Image
                        source={require("../../assets/icon/Home.png")}
                        style={{ width: 30, height: 30, tintColor: focused ? "brown" : "black" }}
                        resizeMode="contain"
                    />
                ),
                }}
            />  */}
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
                name="Challenges"
                component={Challenges}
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
