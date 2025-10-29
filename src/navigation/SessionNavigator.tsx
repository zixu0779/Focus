import { createNativeStackNavigator } from "@react-navigation/native-stack";
import PersonalSession from "@/features/session";
import GroupSetupScreen from "@/features/session/group/GroupSetupScreen";
import GroupSessionScreen from "@/features/session/group/GroupSessionScreen";
import SessionReviewScreen from "@/features/session/SessionReviewScreen";

export type SessionStackParamList = {
    SessionHome: undefined;
    GroupSetup: {
        // get from Personal
        focusDurationSec: number;
        challengePoolId?: string | null;
    };
    GroupSession: {
        groupId: string;
        isHost: boolean;
    };
    SessionReview:
        | { kind: "group"; groupId: string; sid: string }
        | { kind: "personal"; sid: string; uid?: string };
};

const Stack = createNativeStackNavigator<SessionStackParamList>();

export default function SessionNavigator() {
    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="SessionHome" component={PersonalSession} />
            <Stack.Screen name="GroupSetup" component={GroupSetupScreen} />
            <Stack.Screen name="GroupSession" component={GroupSessionScreen} />
            <Stack.Screen name="SessionReview" component={SessionReviewScreen} />
        </Stack.Navigator>
    );
}
