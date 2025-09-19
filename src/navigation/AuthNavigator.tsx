import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Login from "@/features/auth/login";
import Register from "@/features/auth/register";
import VerifyEmail from "@/features/auth/verify-email";

type AuthStackParamList = {
    Login: undefined;
    Register: undefined;
    VerifyEmail: undefined;
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthNavigator() {
    return (
        <AuthStack.Navigator initialRouteName="Login" screenOptions={{ headerShown: false }}>
            <AuthStack.Screen name="Login" component={Login} />
            <AuthStack.Screen name="Register" component={Register} />
            <AuthStack.Screen name="VerifyEmail" component={VerifyEmail} />
        </AuthStack.Navigator>
    );
}
