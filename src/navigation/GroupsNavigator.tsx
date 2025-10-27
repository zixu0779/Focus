import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import GroupList from "@/features/group";
import { GroupDoc, UserDoc, WithId } from "@/shared/types/models";
import GroupView from "@/features/group/GroupView";
import GroupUser from "@/features/group/GroupUser";
import HeaderBackButton from "@/shared/components/HeaderBackButton";

export type GroupStackParamList = {
    GroupList: undefined;
    GroupView: { groupData: WithId<GroupDoc> };
    GroupUser: { userData: WithId<UserDoc> };
};

const GroupStack = createNativeStackNavigator<GroupStackParamList>();

export default function GroupsNavigator() {
    return (
        <GroupStack.Navigator initialRouteName="GroupList" 
        screenOptions={({ navigation }) => ({ 
            headerShown: true,
            headerBackButtonDisplayMode: "minimal",
            title: "",
            headerTintColor: "white",
            headerTransparent: true,
        })}>
            <GroupStack.Screen name="GroupList" component={GroupList} />
            <GroupStack.Screen name="GroupView" component={GroupView} />
            <GroupStack.Screen name="GroupUser" component={GroupUser} />
        </GroupStack.Navigator>
    );
}
