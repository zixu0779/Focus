import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import GroupList from "@/features/group";
import ViewGroup from "@/features/group/GroupView";

type GroupStackParamList = {
    GroupList: undefined;
    ViewGroup: undefined;
};

const GroupStack = createNativeStackNavigator<GroupStackParamList>();

export default function AuthNavigator() {
    return (
        <GroupStack.Navigator initialRouteName="GroupList" 
        screenOptions={{ 
            headerShown: true,
            headerBackButtonDisplayMode: "minimal",
            title: "",
            headerTintColor: "white",
            headerTransparent: true,
        }}>
            <GroupStack.Screen name="GroupList" component={GroupList} />
            <GroupStack.Screen name="ViewGroup" component={ViewGroup} />
        </GroupStack.Navigator>
    );
}
