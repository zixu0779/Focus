import React, { useEffect, useState } from "react";
import { View, Text, Button, Alert } from "react-native";
import { auth } from "@/shared/firebase";
import { db } from "@/shared/firebase";
import { doc, increment, updateDoc } from "firebase/firestore";
import {alertError, alertInfo} from "@/shared/ui/alerts";
import Screen from "@/shared/components/Screen";

const POOL = [
    "Stand up for 10 seconds",
    "Take 10 deep breaths",
    "Drink a sip of water",
    "Do 5 stretches",
];

export default function ChallengesScreen() {
    const [challenge, setChallenge] = useState<string>("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        pick();
    }, []);

    function pick() {
        setChallenge(POOL[Math.floor(Math.random() * POOL.length)]);
    }

    async function complete() {
        try {
            setLoading(true);
            const u = auth.currentUser!;
            await updateDoc(doc(db, "users", u.uid), { points: increment(10) });
            alertInfo("Great job!", "You earned +10 points.");
            pick();
        } catch (e: any) {
            alertError(e, "Failed to submit");
        } finally {
            setLoading(false);
        }
    }

    return (
        <Screen style={{ gap: 12 }}>
            <Text style={{ fontSize: 18, fontWeight: "bold" }}>Today's Challenge</Text>
            <Text>{challenge}</Text>
            <Button title={loading ? "Submitting..." : "Mark as completed (+10 points)"} onPress={complete} disabled={loading} />
            <Text>(Sensor validation will be added in the next stage)</Text>
        </Screen>
    );
}
