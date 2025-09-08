import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "@/features/auth/LoginScreen";
import GroupScreen from "@/features/group/GroupScreen";
import SessionScreen from "@/features/session/SessionScreen";
import ChallengesScreen from "@/features/challenges/ChallengesScreen";
import LeaderboardScreen from "@/features/leaderboard/LeaderboardScreen";

export type RootStackParamList = {
    Login: undefined;
    Group: undefined;
    Session: { gid: string };
    Challenges: { gid: string };
    Leaderboard: { gid: string };
};
const Stack = createNativeStackNavigator<RootStackParamList>();

export const NavigationRoot = () => (
    <NavigationContainer>
        <Stack.Navigator initialRouteName="Login">
            <Stack.Screen name="Login" component={LoginScreen} options={{ title: "Login" }}/>
            <Stack.Screen name="Group" component={GroupScreen} options={{ title: "My Group" }}/>
            <Stack.Screen name="Session" component={SessionScreen} options={{ title: "Study Session" }}/>
            <Stack.Screen name="Challenges" component={ChallengesScreen} options={{ title: "Challenges" }}/>
            <Stack.Screen name="Leaderboard" component={LeaderboardScreen} options={{ title: "Leaderboard" }}/>
        </Stack.Navigator>
    </NavigationContainer>
);
