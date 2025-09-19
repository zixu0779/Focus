import React, { useEffect, useState } from "react";
import {ActivityIndicator, Alert, Button, FlatList, Modal, Pressable, Text, TextInput, View} from "react-native";
import Screen from "@/shared/components/Screen";
import { auth } from "@/shared/firebase";
import { createGroup, joinGroup, leaveGroup, subscribeMyGroups } from "@/services";
import { alertInfo, alertError } from "@/shared/ui/alerts";
import {GroupDoc, WithId} from "@/shared/types/models";

export default function GroupScreen() {
    const uid = auth.currentUser?.uid ?? null;

    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<Array<WithId<GroupDoc>>>([]);

    const [showCreate, setShowCreate] = useState(false);
    const [createName, setCreateName] = useState("");

    const [showJoin, setShowJoin] = useState(false);
    const [joinCode, setJoinCode] = useState("");  // TODO: real join code & paste

    useEffect(() => {
        if (!uid) { setItems([]); setLoading(false); return; }
        setLoading(true);
        const unsub = subscribeMyGroups(
            (rows) => { setItems(rows); setLoading(false); },
            (e) => {
                alertError(e, "Failed to Load Groups");
                setLoading(false);
            }
        );
        return unsub;
    }, [uid]);

    const onCreate = async () => {
        try {
            if (!createName.trim())
                return alertInfo("Invalid Input", "Group name cannot be empty.");
            setShowCreate(false);
            const gid = await createGroup(createName.trim());
            setCreateName("");
            alertInfo("Group Created", `Join code：\n${gid}`);
        } catch (e: any) {
            console.error(e);
            alertError("Failed to Create Group");
        }
    };

    const onJoin = async () => {
        try {
            if (!joinCode.trim())
                return alertInfo("Invalid Input", "Join code cannot be empty.");
            setShowJoin(false);
            await joinGroup(joinCode.trim());
            setJoinCode("");
            alertInfo("Joined Success", `You have joined the group ${joinCode.trim()}`);
        } catch (e: any) {
            alertError("Failed to Join Group");
        }
    };

    return (
        <Screen>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <Text style={{ fontSize: 22, fontWeight: "700" }}>My Groups</Text>
                <View style={{ flexDirection: "row", gap: 12 }}>
                    <Button title="Create" onPress={() => setShowCreate(true)} />
                    <Button title="Join" onPress={() => setShowJoin(true)} />
                    <Button title="Logout(test)" onPress={() => auth.signOut()} />
                </View>
            </View>
            {!uid ? (
                <Text>Please sign in.</Text>
            ) : loading ? (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                    <ActivityIndicator />
                </View>
            ) : items.length === 0 ? (
                <Text>You haven’t joined any groups yet. Create or join one to get started.</Text>
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={(it) => it.id}
                    ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                    renderItem={({ item }) => {
                        return (
                            <View style={{ padding: 14, borderWidth: 1, borderRadius: 12 }}>
                                <Text style={{ fontSize: 16, fontWeight: "600" }}>{item.name}</Text>
                                <Text style={{ marginTop: 4, opacity: 0.7 }}>
                                    Members: {item.memberCount ?? "-"} | Join code: {item.id}
                                </Text>
                                <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
                                    <Button title="Open" onPress={() =>
                                        Alert.alert("TODO", `Open group: ${item.name}`)} />
                                    <Button title="Leave" onPress={() =>
                                        leaveGroup(item.id)} />
                                </View>
                            </View>
                        );
                    }}
                />
            )}

            {/* Create group */}
            <Modal visible={showCreate} transparent animationType="fade" onRequestClose={() => setShowCreate(false)}>
                <View style={{ flex: 1, backgroundColor: "#00000066", alignItems: "center", justifyContent: "center" }}>
                    <View style={{ backgroundColor: "white", padding: 16, width: "86%", borderRadius: 12 }}>
                        <Text style={{ fontSize: 18, fontWeight: "700" }}>Create Group</Text>
                        <TextInput
                            placeholder="Group name"
                            value={createName}
                            onChangeText={setCreateName}
                            style={{ marginTop: 12, borderWidth: 1, borderRadius: 8, padding: 10 }}
                        />
                        <View style={{ flexDirection: "row", gap: 12, marginTop: 16, justifyContent: "flex-end" }}>
                            <Button title="Cancel" onPress={() => setShowCreate(false)} />
                            <Button title="Create" onPress={onCreate} />
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Join group */}
            <Modal visible={showJoin} transparent animationType="fade" onRequestClose={() => setShowJoin(false)}>
                <View style={{ flex: 1, backgroundColor: "#00000066", alignItems: "center", justifyContent: "center" }}>
                    <View style={{ backgroundColor: "white", padding: 16, width: "86%", borderRadius: 12 }}>
                        <Text style={{ fontSize: 18, fontWeight: "700" }}>Join Group</Text>
                        <TextInput
                            placeholder="Join code (gid)"
                            value={joinCode}
                            onChangeText={setJoinCode}
                            autoCapitalize="none"
                            style={{ marginTop: 12, borderWidth: 1, borderRadius: 8, padding: 10 }}
                        />
                        <View style={{ flexDirection: "row", gap: 12, marginTop: 16, justifyContent: "flex-end" }}>
                            <Button title="Cancel" onPress={() => setShowJoin(false)} />
                            <Button title="Join" onPress={onJoin} />
                        </View>
                    </View>
                </View>
            </Modal>
        </Screen>
    );
}
