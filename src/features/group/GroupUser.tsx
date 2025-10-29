import React, { useEffect, useState } from "react";
import { Image, View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator, Modal, Pressable, } from "react-native";
import { styles } from "@/shared/styles/GroupUserStyle";
import { GroupSessionSummary, SessionSummary, UserDoc, WithId } from "@/shared/types/models";
import { RouteProp, useRoute } from "@react-navigation/native";
import { alertError } from "@/shared/utils/alerts";
import { auth } from "@/shared/firebase";
import { subscribeMyGroupSessions, subscribeMySoloSessions } from "@/services";
import { Ionicons } from "@expo/vector-icons";
import { GroupStackParamList } from "@/navigation/GroupsNavigator";
import { BADGES, TITLES } from "@/shared/constants/thresholds";

type GroupUserRouteProp = RouteProp<GroupStackParamList, "GroupUser">;

export default function GroupUser() {
    const uid = auth.currentUser?.uid ?? null;
    
    const route = useRoute<GroupUserRouteProp>();
    const { userData } = route.params;
    
    const [loading, setLoading] = useState(true);
    const [sessions, setSessions] = useState<Array<SessionSummary>>([]);
    const [groupSessions, setGroupSessions] = useState<Array<WithId<GroupSessionSummary>>>([]);
    const [items, setItems] = useState<Array<SessionSummary | WithId<GroupSessionSummary>>>([]);
    
    const [modalVisible, setModalVisible] = useState(false);
    const [currentImage, setCurrentImage] = useState<number | null>(null);
    
    const defaultAvatar = require("../../../assets/badge/lion1.png");
    const selectedBadgeIcon = BADGES.find((b) => b.id === userData.badge)?.icon || defaultAvatar;
    
    const minutesToTimeString = (minutes: number) => {
        const hrs = Math.floor(minutes / 60);
        const mins = Math.round(minutes % 60);
        return `${hrs}h ${mins}m`;
    }
    
    // Sort all the sessions by most recent
    const sortSessions = (sessions: Array<SessionSummary>, groupSessions: Array<GroupSessionSummary>) => {
        const res = [...sessions, ...groupSessions];
        res.sort((a, b) => {
            if (!a.finishedAt || !b.finishedAt) {
                return 0;
            }
            return b.finishedAt - a.finishedAt;
        });
        return res;
    }
    
    // Load solo session and group session data
    useEffect(() => {
        if (!uid) { setSessions([]); setGroupSessions([]); setLoading(false); return; }
        setLoading(true);
        const unsub = subscribeMySoloSessions(
            userData.id,
            (rows) => { setSessions(rows); setLoading(false); },
            (e) => {
                alertError(e, "Failed to Load Study Sessions");
                setLoading(false);
            }
        );
        setLoading(true);
        const unsub2 = subscribeMyGroupSessions(
            userData.id,
            (rows) => { setGroupSessions(rows); setLoading(false); },
            (e) => {
                alertError(e, "Failed to Load Study Sessions");
                setLoading(false);
            }
        )
        
        return () => {unsub(); unsub2();};
    }, [uid, userData]);
    
    useEffect(() => {
        setItems(sortSessions(sessions, groupSessions));
    }, [sessions, groupSessions]);
    
    // Render group for FlatList
    const renderGroup = ({ item, index }: { item: SessionSummary | WithId<GroupSessionSummary>, index: number }) => (
        <View>
            {/* Session Date */}
            {(item as WithId<GroupSessionSummary>).groupId !== undefined ? (
                <View>
                    <Text style={styles.sessionTitle}>{(new Date(item.finishedAt!)).toLocaleString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                        hour: "numeric",
                        minute: "numeric",
                        hour12: true,
                    })}</Text>
                    <Text style={styles.groupSessionMain}>Group Session - {(item as WithId<GroupSessionSummary>).id}</Text>
                </View>
            ) : (
                <View>
                    <Text style={styles.sessionTitle}>{(new Date(item.finishedAt!)).toLocaleString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                        hour: "numeric",
                        minute: "numeric",
                        hour12: true,
                    })}</Text>
                    <Text style={styles.soloSession}>Solo Session</Text>
                </View>
            )}
            
            <View style={styles.sessionCard}>
                {/* Stats */}
                <View style={styles.statCard}>
                    <Text style={styles.statTitle}>Duration:</Text>
                    <Text style={styles.statBody}>{minutesToTimeString(item.focusTotalMs / 1000 / 60)}</Text>
                    <Text style={styles.statTitle}>Challenges:</Text>
                    <Text style={styles.statBody}>{item.challengesDone}</Text>
                    <Text style={styles.statTitle}>Points:</Text>
                    <Text style={styles.statBody}>{item.pointsEarned}</Text>
                </View>
                
                <View style={styles.divider1} />
                
                {/* Gallery */}
                <View style={styles.galleryGrid}>
                    {/* Session photo */}
                    {item.photoUri !== undefined && item.photoUri !== null ? 
                    (
                        <View>
                            <Pressable onPress={() => setCurrentImage(index)}>
                                <Image style={{ width: 130, height: 130 }} source={{
                                    uri: item.photoUri,
                                }} />
                            </Pressable>
                            
                            {/* Enlarge image */}
                            <Modal animationType="fade" style={styles.fullImage} visible={currentImage === index} transparent={false} onRequestClose={() => setCurrentImage(null)}>
                                <Pressable onPress={() => setCurrentImage(null)}>
                                    <Image style={{ width: 300, height: 300, alignSelf: "center", marginTop: "50%"}}
                                    resizeMode="contain" source={{
                                        uri: item.photoUri,
                                    }} />
                                </Pressable>
                            </Modal>
                        </View>
                    ) : (
                        <Text style={styles.noImage}>No image uploaded!</Text>
                    )}
                    
                    {/* Session description */}
                    {item.desc !== undefined && item.desc !== null && 
                    (
                        <View>
                            <Pressable onPress={() => setModalVisible(!modalVisible)}>
                                <Text style={styles.showDesc}>Show/Hide caption</Text>
                            </Pressable>
                            { modalVisible && 
                            <Text style={styles.description}>{item.desc}</Text>
                            }
                        </View>
                    )}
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
                    <Text style={styles.subtitle}>{TITLES.find((t) => t.id === userData.title)?.name || "No Title"}</Text>
                </View>
                <Image source={selectedBadgeIcon} style={{ marginTop: -12, marginLeft: 30, width: 80, height: 80, resizeMode: "contain" }} />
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
                    keyExtractor={(item) => item.sessionId}
                    renderItem={renderGroup}
                    contentContainerStyle={{ paddingBottom: 3 }}
                />
            )}
            
        </View>
    )
};