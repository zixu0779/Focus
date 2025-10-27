import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Image, } from "react-native";
import { styles } from "@/shared/styles/GroupViewStyle";
import { GroupDoc, UserDoc, WithId } from "@/shared/types/models";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { alertError } from "@/shared/ui/alerts";
import { auth } from "@/shared/firebase";
import { subscribeGroupMembers } from "@/services";
import { Ionicons } from "@expo/vector-icons";
import { GroupStackParamList } from "@/navigation/GroupsNavigator";
import HeaderBackButton from "@/shared/components/HeaderBackButton";
import { BADGES } from "../profile/thresholds";

type GroupViewRouteProp = RouteProp<GroupStackParamList, "GroupView">;

export default function GroupView() {
    const uid = auth.currentUser?.uid ?? null;
    const nav = useNavigation<any>();
    
    const route = useRoute<GroupViewRouteProp>();
    const { groupData } = route.params;
    
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<Array<WithId<UserDoc>>>([]);
    
    const defaultAvatar = require("../../../assets/badge/lion1.png");
    
    const minutesToTimeString = (minutes: number) => {
        const hrs = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hrs}h ${mins}m`;
    }
    
    // Load group members
    useEffect(() => {
        if (!uid) { setItems([]); setLoading(false); return; }
        setLoading(true);
        const unsub = subscribeGroupMembers(
            groupData.id,
            (rows) => { setItems(rows); setLoading(false); },
            (e) => {
                alertError(e, "Failed to Load Group Members");
                setLoading(false);
            }
        );
        return unsub;
    }, [uid, groupData]);
    
    // Render group for FlatList
    const renderGroup = ({item}: {item: WithId<UserDoc>}) => (
        <TouchableOpacity style={styles.memberItem} onPress={() => nav.navigate("GroupUser", { userData: item })}>
            <Image source={BADGES.find((b) => b.id === item.badge)?.icon || defaultAvatar} style={{ resizeMode: "contain", width: 30, height: 30 }} />
            <Text style={styles.memberName}>{item.username}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
                    
            {/* Header Section */}
            <View style={styles.header}>
                <Text style={styles.title}>Study with</Text>
                <Text style={styles.bigTitle}>{groupData.name}</Text>
                <Text style={styles.subtitle}>Studying better together.</Text>
            </View>
            
            {/* Stats */}
            <View style={styles.stats}>
                
                {/* Challenges */}
                <View style={styles.statCard}>
                    <Text style={styles.statTitle}>Total Challenges:</Text>
                    <Text style={styles.statBody}>{groupData.totalChallenges}</Text>
                </View>
                
                <View style={styles.divider1} />
                
                {/* Study time */}
                <View style={styles.statCard}>
                    <Text style={styles.statTitle}>Total Study Time:</Text>
                    <Text style={styles.statBody}>{minutesToTimeString(groupData.timeStudied)}</Text>
                </View>
            </View>
            
            {/* Group Members */}
            <View style={styles.memberBox}>
                <Text style={styles.memberBoxTitle}>Group Members</Text>
                <View style={styles.divider2} />
                
                {/* Group Members List */}
                {!uid ? (
                    <Text style={styles.noGroup}>Please sign in.</Text>
                ) : loading ? (
                    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                        <ActivityIndicator />
                    </View>
                ) : items.length === 0 ? (
                    <Text style={styles.noGroup}>No users in this group.</Text>
                ) : (
                    <FlatList
                        data={items}
                        keyExtractor={(item) => item.id}
                        renderItem={renderGroup}
                        contentContainerStyle={{ paddingBottom: 3 }}
                    />
                )}
            </View>
            
        </View>
    )
};