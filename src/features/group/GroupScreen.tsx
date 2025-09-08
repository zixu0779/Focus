import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Button, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { auth } from "@/services/firebase/auth";
import { db } from "@/services/firebase/db";
import { addDoc, arrayUnion, collection, doc, getDoc, onSnapshot, updateDoc } from "firebase/firestore";
import type { Group } from "@/types/models";

export default function GroupScreen() {
    const nav = useNavigation<any>();
    const u = auth.currentUser!;
    const [group, setGroup] = useState<Group | null>(null);
    const [groupName, setGroupName] = useState("");
    const [code, setCode] = useState("");

    useEffect(() => {
        const userRef = doc(db, "users", u.uid);
        return onSnapshot(userRef, async (snap) => {
            const data = snap.data() as any;
            if (data?.groupId) {
                const gRef = doc(db, "groups", data.groupId);
                const gSnap = await getDoc(gRef);
                setGroup({ id: gRef.id, ...(gSnap.data() as any) });
            } else setGroup(null);
        });
    }, []);

    async function createGroup() {
        if (!groupName.trim()) return;
        const gRef = await addDoc(collection(db, "groups"), {
            name: groupName, ownerId: u.uid, members: [u.uid], createdAt: Date.now()
        });
        await updateDoc(doc(db, "users", u.uid), { groupId: gRef.id });
    }
    async function joinGroup() {
        const gRef = doc(db, "groups", code.trim());
        const gSnap = await getDoc(gRef);
        if (!gSnap.exists()) return Alert.alert("Group not found");
        await updateDoc(gRef, { members: arrayUnion(u.uid) });
        await updateDoc(doc(db, "users", u.uid), { groupId: gRef.id });
    }

    if (group) {
        return (
            <View style={{ padding: 16, gap: 12 }}>
                <Text>Joined group: {group.name}</Text>
                <Button title="Go to Study Session" onPress={() => nav.navigate("Session", { gid: group.id })} />
                <Button title="Challenges" onPress={() => nav.navigate("Challenges", { gid: group.id })} />
                <Button title="Leaderboard" onPress={() => nav.navigate("Leaderboard", { gid: group.id })} />
                <Text style={{ marginTop: 16 }}>Group ID (share with others to join):</Text>
                <Text selectable>{group.id}</Text>
            </View>
        );
    }
    return (
        <View style={{ padding: 16, gap: 12 }}>
            <Text style={{ fontWeight:"bold", fontSize:18 }}>Create a new Group</Text>
            <TextInput placeholder="Group name" value={groupName} onChangeText={setGroupName}
                       style={{ borderWidth:1, padding:8, borderRadius:6 }}/>
            <Button title="Create" onPress={createGroup} />
            <Text style={{ fontWeight:"bold", fontSize:18, marginTop:24 }}>Join a Group (enter ID)</Text>
            <TextInput placeholder="Group ID" value={code} onChangeText={setCode}
                       style={{ borderWidth:1, padding:8, borderRadius:6 }}/>
            <Button title="Join" onPress={joinGroup} />
        </View>
    );
}
