import React, { useEffect, useState } from "react";
import { View, Text, FlatList } from "react-native";
import { useRoute } from "@react-navigation/native";
import { collection, onSnapshot, query, where, orderBy, limit } from "firebase/firestore";
import { db } from "@/services/firebase/db";

export default function LeaderboardScreen() {
    const { params } = useRoute<any>();
    const gid = params.gid;
    const [rows, setRows] = useState<any[]>([]);

    useEffect(() => {
        const q = query(
            collection(db, "users"),
            where("groupId", "==", gid),
            orderBy("points", "desc"),
            limit(50)
        );
        return onSnapshot(q, (snap) => setRows(snap.docs.map((d) => d.data())));
    }, [gid]);

    if (!rows.length) {
        return (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                <Text>No members yet.</Text>
            </View>
        );
    }

    return (
        <View style={{ padding: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 8 }}>Group Leaderboard</Text>
            <FlatList
                data={rows}
                keyExtractor={(it) => it.uid}
                renderItem={({ item, index }) => (
                    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 }}>
                        <Text>{index + 1}. {item.username}</Text>
                        <Text>{item.points} pts</Text>
                    </View>
                )}
            />
        </View>
    );
}
