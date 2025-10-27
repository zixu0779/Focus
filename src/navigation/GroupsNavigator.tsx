import React from "react";
import { createNativeStackNavigator, NativeStackNavigationProp } from "@react-navigation/native-stack";
import GroupList from "@/features/group";
import { GroupDoc, UserDoc, WithId } from "@/shared/types/models";
import GroupView from "@/features/group/GroupView";
import GroupUser from "@/features/group/GroupUser";
import { TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { RouteProp, useNavigation } from "@react-navigation/native";

export type GroupStackParamList = {
    GroupList: undefined;
    GroupView: { groupData: WithId<GroupDoc> };
    GroupUser: { userData: WithId<UserDoc> };
};

const GroupStack = createNativeStackNavigator<GroupStackParamList>();

export default function GroupsNavigator() {
    return (
        <GroupStack.Navigator initialRouteName="GroupList" 
        screenOptions={() => ({ 
            headerShown: true,
            title: "",
            headerTransparent: true
        })}>
            <GroupStack.Screen name="GroupList" component={GroupList} />
            <GroupStack.Screen name="GroupView" component={GroupView} options={({
                navigation,
                route,
            }: {
                navigation: NativeStackNavigationProp<GroupStackParamList, "GroupView">;
                route: RouteProp<GroupStackParamList, "GroupView">;
            }) => ({
                headerLeft: () => (
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        activeOpacity={0.8}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={{ marginBottom: 4, width: 36, height: 36, marginTop: 10 }}
                    >
                        <View
                            style={{
                                width: 36,
                                height: 36,
                                borderRadius: 10,
                                backgroundColor: "#735537",
                                alignItems: "center",
                                justifyContent: "center",
                                shadowColor: "#000",
                                shadowOpacity: 0.18,
                                shadowRadius: 8,
                                shadowOffset: { width: 0, height: 3 },
                                marginTop: -10,
                            }}
                        >
                            <Feather name="arrow-left" size={24} color="white" />
                        </View>
                    </TouchableOpacity>
                )})
            }/>
            <GroupStack.Screen name="GroupUser" component={GroupUser} options={({
                navigation,
                route,
            }: {
                navigation: NativeStackNavigationProp<GroupStackParamList, "GroupUser">;
                route: RouteProp<GroupStackParamList, "GroupUser">;
            }) => ({
                headerLeft: () => (
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        activeOpacity={0.8}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={{ marginBottom: 4, width: 36, height: 36, marginTop: 10 }}
                    >
                        <View
                            style={{
                                width: 36,
                                height: 36,
                                borderRadius: 10,
                                backgroundColor: "#735537",
                                alignItems: "center",
                                justifyContent: "center",
                                shadowColor: "#000",
                                shadowOpacity: 0.18,
                                shadowRadius: 8,
                                shadowOffset: { width: 0, height: 3 },
                                marginTop: -10,
                            }}
                        >
                            <Feather name="arrow-left" size={24} color="white" />
                        </View>
                    </TouchableOpacity>
                )})
            }/>
        </GroupStack.Navigator>
    );
}
