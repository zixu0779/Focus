import * as React from "react";
import {createNativeStackNavigator, NativeStackNavigationProp} from "@react-navigation/native-stack";
import Profile from "@/features/profile";
import Rewards from "@/features/profile/rewards";
import GroupUser from "@/features/group/GroupUser";
import {UserDoc, WithId} from "@/shared/types/models";
import Feather from "@expo/vector-icons/Feather";
import {TouchableOpacity, View} from "react-native";
import {RouteProp} from "@react-navigation/native";

export type ProfileStackParamList = {
  Profile: undefined;
  Rewards: { total: number };
  GroupUser: { userData: WithId<UserDoc> };
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileNavigator() {
  return (
    <Stack.Navigator initialRouteName="Profile" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Profile" component={Profile} />
      <Stack.Screen name="Rewards" component={Rewards} />
        <Stack.Screen
            name="GroupUser"
            component={GroupUser}
            options={({
                          navigation,
                          route,
                      }: {
                navigation: NativeStackNavigationProp<ProfileStackParamList, "GroupUser">;
                route: RouteProp<ProfileStackParamList, "GroupUser">;
            }) => ({
                headerShown: true,
                title: "",
                headerTransparent: true,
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
                ),
            })}
        />
    </Stack.Navigator>
  );
}
