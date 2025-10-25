import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, } from "react-native";
import { styles } from "@/shared/styles/GroupUserStyle";
import { UserDoc, WithId } from "@/shared/types/models";
import { RouteProp, useRoute } from "@react-navigation/native";
import { alertError } from "@/shared/ui/alerts";
import { auth } from "@/shared/firebase";
import { subscribeMySessions } from "@/services";
import { Ionicons } from "@expo/vector-icons";
import { GroupStackParamList } from "@/navigation/GroupsNavigator";

type GroupUserRouteProp = RouteProp<GroupStackParamList, "GroupUser">;

export default function GroupUser() {
    const uid = auth.currentUser?.uid ?? null;
    
    const route = useRoute<GroupUserRouteProp>();
    const { userData } = route.params;
    
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<Array<WithId<any>>>([]);  // TODO: get session data
    
    const minutesToTimeString = (minutes: number) => {
        const hrs = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hrs}h ${mins}m`;
    }
    
    // TODO: Load session data
    useEffect(() => {
        if (!uid) { setItems([]); setLoading(false); return; }
        setLoading(true);
        const unsub = subscribeMySessions(
            (rows) => { setItems(rows); setLoading(false); },
            (e) => {
                alertError(e, "Failed to Load Study Sessions");
                setLoading(false);
            }
        );
        return unsub;
    }, [uid, userData]);
    
    // Render group for FlatList
    // TODO: replace with session stats and photos/videos
    const renderGroup = ({item}: {item: WithId<UserDoc>}) => (
        <View>
            {/* Session Date */}
            <Text style={styles.sessionTitle}>Today's Session</Text>
            
            <View style={styles.sessionCard}>
                {/* Stats */}
                <View style={styles.statCard}>
                    <Text style={styles.statTitle}>Duration:</Text>
                    <Text style={styles.statBody}>1h 30m</Text>
                    <Text style={styles.statTitle}>Challenges:</Text>
                    <Text style={styles.statBody}>4</Text>
                    <Text style={styles.statTitle}>Points:</Text>
                    <Text style={styles.statBody}>50</Text>
                </View>
                
                <View style={styles.divider1} />
                
                {/* Gallery */}
                <View style={styles.galleryGrid}>
                    <Ionicons name="image" size={70} color="black" />
                    <Ionicons name="image" size={70} color="black" />
                    <Ionicons name="image" size={70} color="black" />
                    <Ionicons name="image" size={70} color="black" />
                </View>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
                    
            {/* Header Section */}
            <View style={styles.header}>
                <View>
                    {/* <Text style={styles.title}>This is</Text> */}
                    <Text style={styles.bigTitle}>{userData.username}</Text>
                    <Text style={styles.subtitle}>Insert user title here</Text>
                </View>
                <Ionicons name="person-circle" size={80} color="white" style={{ marginTop: -18, paddingLeft: 20}} />
            </View>
            
            {/* List of session overviews */}
            {!uid ? (
                <Text style={styles.noGroup}>Please sign in.</Text>
            ) : loading ? (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                    <ActivityIndicator />
                </View>
            ) : items.length === 0 ? (
                <Text style={styles.noGroup}>No sessions completed yet!</Text>
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={(item) => item.id}
                    renderItem={renderGroup}
                    contentContainerStyle={{ paddingBottom: 3 }}
                />
            )}
            
        </View>
    )
};