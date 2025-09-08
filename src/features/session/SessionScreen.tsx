import React, { useEffect, useMemo, useState } from "react";
import { View, Text, Button } from "react-native";
import { useRoute } from "@react-navigation/native";
import { db } from "@/services/firebase/db";
import { doc, onSnapshot, setDoc, updateDoc } from "firebase/firestore";
import type { StudySession } from "@/types/models";

export default function SessionScreen() {
    const { params } = useRoute<any>();
    const gid: string = params.gid;
    const [session, setSession] = useState<StudySession | null>(null);
    const [now, setNow] = useState(Date.now());

    useEffect(() => { const t = setInterval(()=>setNow(Date.now()), 300); return ()=>clearInterval(t); }, []);
    useEffect(() => {
        const ref = doc(db, "groups", gid, "sessions", "current");
        return onSnapshot(ref, (snap) => { setSession((snap.data() as any) || null); });
    }, [gid]);

    async function startFocus() {
        const durationMin = 25, breakMin = 5;
        await setDoc(doc(db, "groups", gid, "sessions", "current"), {
            id: "current", groupId: gid, status: "running",
            startAt: Date.now(), durationMin, breakMin,
            phaseEndsAt: Date.now() + 3*1000//durationMin*60*1000
        } as StudySession);
    }
    async function startBreak() {
        if (!session) return;
        await updateDoc(doc(db, "groups", gid, "sessions", "current"), {
            status: "break", phaseEndsAt: Date.now() + session.breakMin*60*1000
        });
    }

    const mmss = useMemo(() => {
        if (!session) return "00:00";
        const diff = Math.max(0, session.phaseEndsAt - now);
        const s = Math.floor(diff/1000), m = String(Math.floor(s/60)).padStart(2,"0"), ss = String(s%60).padStart(2,"0");
        return `${m}:${ss}`;
    }, [session, now]);

    return (
        <View style={{ flex:1, alignItems:"center", justifyContent:"center", gap: 12 }}>
            {!session && <Button title="Start 25 min focus session" onPress={startFocus} />}
            {session && (
                <>
                    <Text style={{ fontSize: 18 }}>
                        {session.status === "running" ? "Focus time" : "Break time"}
                    </Text>
                    <Text style={{ fontSize: 48, fontWeight: "bold" }}>{mmss}</Text>
                    {session.status === "running"
                        ? <Button title="Take a break" onPress={startBreak} />
                        : <Button title="Start new focus session" onPress={startFocus} />}
                </>
            )}
        </View>
    );
}
