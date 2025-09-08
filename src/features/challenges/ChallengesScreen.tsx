import React, { useEffect, useState } from "react";
import { View, Text, Button, Alert } from "react-native";
import { auth } from "@/services/firebase/auth";
import { db } from "@/services/firebase/db";
import { doc, increment, updateDoc } from "firebase/firestore";

const POOL = [
    "Stand up for 10 seconds",
    "Take 10 deep breaths",
    "Drink a sip of water",
    "Do 5 stretches"
];

export default function ChallengesScreen() {
    const [challenge, setChallenge] = useState<string>("");
    useEffect(()=>{ pick(); }, []);
    function pick(){ setChallenge(POOL[Math.floor(Math.random()*POOL.length)]); }
    async function complete(){
        const u = auth.currentUser!;
        await updateDoc(doc(db, "users", u.uid), { points: increment(10) });
        Alert.alert("Done! +10 points"); pick();
    }
    return (
        <View style={{ padding: 16, gap: 12 }}>
            <Text style={{ fontSize:18, fontWeight:"bold" }}>Today's Challenge</Text>
            <Text>{challenge}</Text>
            <Button title="Mark as completed (+10 points)" onPress={complete}/>
            <Text>(Sensor validation added in the next stage)</Text>
        </View>
    );
}
