import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Button, FlatList, Modal, Pressable, Text, TextInput, View, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import Screen from "@/shared/components/Screen";
import { auth } from "@/shared/firebase";
import { createGroup, joinGroup, leaveGroup, subscribeMyGroups } from "@/services";
import { alertInfo, alertError } from "@/shared/ui/alerts";
import {GroupDoc, WithId} from "@/shared/types/models";
import { useNavigation } from "@react-navigation/native";
import { styles } from "@/shared/styles/GroupListStyle";
import * as Clipboard from 'expo-clipboard';

export default function GroupScreen() {
    const uid = auth.currentUser?.uid ?? null;

    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<Array<WithId<GroupDoc>>>([]);

    const [showCreate, setShowCreate] = useState(false);
    const [createName, setCreateName] = useState("");

    const [showJoin, setShowJoin] = useState(false);
    const [joinCode, setJoinCode] = useState("");  // TODO: real join code & paste
    
    const nav = useNavigation<any>();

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
    
    const copyGroupId = async (gid: string) => {
        try {
            await Clipboard.setStringAsync(gid);
            alertInfo("Copied group ID", "");
        } catch (e: any) {
            alertError(e, "Failed to copy");
        }
    };
    
    type GroupItem = {
        name: string;
        memberCount?: number;
        id: string;
    }
    
    // Render group for FlatList
    const renderGroup = ({item}: {item: GroupItem}) => (
        <TouchableOpacity style={styles.groupCard} onPress={() => nav.navigate("ViewGroup")}>
            <View style={styles.textRow}>
                <Text style={styles.groupName}>{item.name}</Text>
                <Text style={styles.groupMembers}>Members: {item.memberCount ?? "-"}</Text>
            </View>
            <View style={styles.iconRow}>
                <TouchableOpacity onPress={() => copyGroupId(item.id)}>
                    <MaterialIcons name="content-copy" size={22} color="black" style={styles.icon} />
                </TouchableOpacity>
                {/* TODO: check if group owner, delete group if yes else leave */}
                <TouchableOpacity onPress={() => leaveGroup(item.id)}>
                    <MaterialIcons name="delete" size={22} color="black" style={styles.icon} />
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    );
    
    // Buttons
    const Buttons = () => (
        <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.button} onPress={() => setShowJoin(true)}>
                <Text style={styles.buttonText}>Join a group</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={() => setShowCreate(true)}>
                <Text style={styles.buttonText}>Create new group</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            
            {/* Header Section */}
            <View style={styles.header}>
                <Text style={styles.title}>Find your crew</Text>
                <Text style={styles.bigTitle}>Group</Text>
                <Text style={styles.subtitle}>Want to meet your group friends?</Text>
            </View>
            
            {/* Groups List */}
            {!uid ? (
                <Text style={styles.noGroup}>Please sign in.</Text>
            ) : loading ? (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                    <ActivityIndicator />
                </View>
            ) : items.length === 0 ? (
                <View>
                    <Buttons />
                    <Text style={styles.noGroup}>You haven’t joined any groups yet. Create or join one to get started.</Text>
                </View>
            ) : (
                <View>
                    <Buttons />
                    <FlatList
                        data={items}
                        keyExtractor={(item) => item.id}
                        renderItem={renderGroup}
                        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 10 }}
                    />
                </View>
            )}
            
            {/* Create group */}
            <Modal visible={showCreate} transparent animationType="fade" onRequestClose={() => setShowCreate(false)}>
                <View style={{ flex: 1, backgroundColor: "#00000066", alignItems: "center", justifyContent: "center" }}>
                    <View style={{ backgroundColor: "white", padding: 16, width: "86%", borderRadius: 12 }}>
                        <Text style={{ fontSize: 18, fontWeight: "700" }}>Create Group</Text>
                        <TextInput
                            placeholder="Group name"
                            placeholderTextColor={"#888"}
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
                            placeholderTextColor={"#888"}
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
        </View>
    );
}
