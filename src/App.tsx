import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { watchAuth } from "@/services/firebase/auth";
import { NavigationRoot } from "@/navigation";

export default function App() {
    const [ready, setReady] = useState(false);
    useEffect(() => { const u = watchAuth(()=>setReady(true)); return () => u(); }, []);
    if (!ready) {
        return <View style={{ flex:1, alignItems:"center", justifyContent:"center" }}>
            <ActivityIndicator />
        </View>;
    }
    return <NavigationRoot />;
}
