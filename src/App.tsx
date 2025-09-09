import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { watchAuth } from "@/services/firebase/auth";
import { NavigationRoot } from "@/navigation";
import { setupNotificationsAsync } from "@/services/notifications";

export default function App() {
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const unsub = watchAuth(()=>setReady(true));
        setupNotificationsAsync().catch(console.warn);
        return () => unsub();
    }, []);

    if (!ready) {
        return <View style={{ flex:1, alignItems:"center", justifyContent:"center" }}>
            <ActivityIndicator />
        </View>;
    }
    return <NavigationRoot />;
}
