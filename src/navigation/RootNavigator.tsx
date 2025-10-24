import React, {useEffect, useRef, useState} from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthProvider, useAuth } from "@/app/providers/AuthProvider";
import AuthNavigator from "./AuthNavigator";
import MainTabs from "./MainTabs";
import Splash from "@/shared/components/Splash";
import { ensureUserDocLight } from "@/services";
import { GroupDoc, WithId } from "@/shared/types/models";
import GroupView from "@/features/group/GroupView";

 export type RootStackParamList = {
    Splash: undefined;
    Auth: undefined;
    Main: undefined;
    GroupView: { groupData: WithId<GroupDoc> };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function GateStack() {
    const { phase, loading } = useAuth();
    const [preparing, setPreparing] = useState(false);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            if (phase === "signedIn") {
                setPreparing(true);
                try {
                    await ensureUserDocLight();
                } catch (e) {

                } finally {
                    if (!cancelled) setPreparing(false);
                }
            } else {
                setPreparing(false);
            }
        })();
        return () => { cancelled = true; };
    }, [phase]);

    const route =
        (loading || preparing) ? "Splash" : phase === "signedIn" ? "Main" : "Auth";

    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            {route === "Splash" && (
                <Stack.Screen name="Splash" component={Splash} />
            )}
            {route === "Auth" && (
                <Stack.Screen name="Auth" component={AuthNavigator} />
            )}
            {route === "Main" && (
                <Stack.Screen name="Main" component={MainTabs} />
            )}
            <Stack.Screen name="GroupView" component={GroupView} />
        </Stack.Navigator>
    );
}

export default function RootNavigator() {
    return (
        <AuthProvider>
            <GateStack />
        </AuthProvider>
    );
}
