// ProfileNavigator.tsx（修复后）
import * as React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Profile from "@/features/profile";
import Rewards from "@/features/profile/rewards";

export type ProfileStackParamList = {
  Profile: undefined;
  Rewards: { total: number };
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export default function ProfileNavigator() {
  return (
    <Stack.Navigator initialRouteName="Profile" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Profile" component={Profile} />
      <Stack.Screen name="Rewards" component={Rewards} />
    </Stack.Navigator>
  );
}
