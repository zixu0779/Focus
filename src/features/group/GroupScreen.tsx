import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Button, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { auth } from "@/services/firebase/auth";
import { db } from "@/services/firebase/db";
import { addDoc, arrayUnion, collection, doc, getDoc, onSnapshot, updateDoc } from "firebase/firestore";
import type { Group } from "@/types/models";
import {alertError, alertInfo} from "@/utils/alerts";
import {validateGroupId, validateGroupName} from "@/utils/validators";

export default function GroupScreen() {
    const nav = useNavigation<any>();
    const u = auth.currentUser!;
    const [group, setGroup] = useState<Group | null>(null);
    const [groupName, setGroupName] = useState("");
    const [code, setCode] = useState("");
    const [creating, setCreating] = useState(false);
    const [joining, setJoining] = useState(false);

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
        const err = validateGroupName(groupName);
        if (err) return Alert.alert("Invalid input", err);

        try {
            setCreating(true);
            const gRef = await addDoc(collection(db, "groups"), {
                name: groupName.trim(),
                ownerId: u.uid,
                members: [u.uid],
                createdAt: Date.now(),
            });
            await updateDoc(doc(db, "users", u.uid), { groupId: gRef.id });
            alertInfo("Success", "Group created.");
        } catch (e) {
            alertError(e, "Create group failed");
        } finally {
            setCreating(false);
        }
    }

    async function joinGroup() {
        const err = validateGroupId(code);
        if (err) return Alert.alert("Invalid input", err);

        try {
            setJoining(true);
            // Soft Restriction: block joining if already in a group
            if (group) return Alert.alert("Already in a group", "Leave your current group before joining another.");

            const gRef = doc(db, "groups", code.trim());
            const gSnap = await getDoc(gRef);
            if (!gSnap.exists()) return Alert.alert("Not found", "Group does not exist.");

            await updateDoc(gRef, { members: arrayUnion(u.uid) });
            await updateDoc(doc(db, "users", u.uid), { groupId: gRef.id });
            alertInfo("Success", "Joined the group.");
        } catch (e) {
            alertError(e, "Join group failed");
        } finally {
            setJoining(false);
        }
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
            <Button title={creating ? "Creating..." : "Create"} onPress={createGroup} disabled={creating} />
            <Text style={{ fontWeight:"bold", fontSize:18, marginTop:24 }}>Join a Group (enter ID)</Text>
            <TextInput placeholder="Group ID" value={code} onChangeText={setCode}
                       style={{ borderWidth:1, padding:8, borderRadius:6 }}/>
            <Button title={joining ? "Joining..." : "Join"} onPress={joinGroup} disabled={joining} />
        </View>
    );
}
