import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Welcome from "@/features/auth/welcome";
import Login from "@/features/auth/login";
import Register from "@/features/auth/register";
import VerifyEmail from "@/features/auth/verify-email";

type AuthStackParamList = {
    Welcome: undefined;
    Login: undefined;
    Register: undefined;
    VerifyEmail: undefined;
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthNavigator() {
    return (
        <AuthStack.Navigator initialRouteName="Welcome" screenOptions={{ headerShown: false }}>
            <AuthStack.Screen name="Welcome" component={Welcome} />
            <AuthStack.Screen name="Login" component={Login} />
            <AuthStack.Screen name="Register" component={Register} />
            <AuthStack.Screen name="VerifyEmail" component={VerifyEmail} />
        </AuthStack.Navigator>
    );
}
