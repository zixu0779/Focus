import React, {useCallback, useRef, useState} from "react";
import { View, Button } from "react-native";
import PersonalTimerScreen from "./personal";
import GroupTimerScreen from "./group";
import type {TimerDoc} from "@/shared/types/models";
import {cancelScheduledNotification, scheduleLocalNotificationAt} from "@/shared/notifications";
import Screen from "@/shared/components/Screen";

type Scope = "personal" | "group";

export function pad2(n: number) { return n < 10 ? `0${n}` : String(n); }


export default function TimerScreen() {
    const [scope, setScope] = useState<Scope>("personal");

    const scheduledIdRef = useRef<string | null>(null);

    const schedulePhaseEndNotification = useCallback((data: TimerDoc, logicalNow: number) => {
        if (logicalNow < data.phaseEndsAt) {
            const fireDate = new Date(data.phaseEndsAt);
            (async () => {
                try {
                    scheduledIdRef.current = await scheduleLocalNotificationAt(
                        fireDate,
                        data.status === "running" ? "Focus finished" : "Break finished",
                        data.status === "running" ? "Time to take a break." : "Time to start a new focus session."
                    );
                } catch {}
            })();
        }
    }, []);

    const clearScheduledNotification = useCallback(async () => {
        if (scheduledIdRef.current) {
            try { await cancelScheduledNotification(scheduledIdRef.current); } catch {}
            scheduledIdRef.current = null;
        }
    }, []);

    return (
        <Screen>
            <View style={{ flexDirection: "row", gap: 8, padding: 12 }}>
                <Button
                    title={scope === "personal" ? "Personal ✓" : "Personal"}
                    onPress={() => setScope("personal")}
                    disabled={scope === "personal"}
                />
                <Button
                    title={scope === "group" ? "Group ✓" : "Group"}
                    onPress={() => setScope("group")}
                    disabled={scope === "group"}
                />
            </View>

            <View style={{ flex: 1 }}>
                {scope === "personal" ? (
                    <PersonalTimerScreen
                        schedulePhaseEndNotification={schedulePhaseEndNotification}
                        clearScheduledNotification={clearScheduledNotification}
                    />
                ) : (
                    <GroupTimerScreen
                        schedulePhaseEndNotification={schedulePhaseEndNotification}
                        clearScheduledNotification={clearScheduledNotification}
                    />
                )}
            </View>
        </Screen>
    );
}

