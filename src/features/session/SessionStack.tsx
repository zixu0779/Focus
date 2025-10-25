import { createNativeStackNavigator } from "@react-navigation/native-stack";
import PersonalSession from "@/features/session";
import GroupSetupScreen from "@/features/session/group/GroupSetupScreen";
import GroupSessionScreen from "@/features/session/group/GroupSessionScreen";

export type SessionStackParamList = {
    PersonalHome: undefined;
    GroupSetup: {
        // get from Personal
        focusDurationSec: number;
        challengePoolId?: string | null;
    };
    GroupSession: {
        groupId: string;
        isHost: boolean;
    };
};

const Stack = createNativeStackNavigator<SessionStackParamList>();

export default function SessionStack() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="PersonalHome" component={PersonalSession} />
            <Stack.Screen name="GroupSetup" component={GroupSetupScreen} />
            <Stack.Screen name="GroupSession" component={GroupSessionScreen} />
        </Stack.Navigator>
    );
}
