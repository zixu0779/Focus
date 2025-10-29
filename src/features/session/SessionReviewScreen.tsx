import React, { useEffect, useMemo, useState } from "react";
import {
    View,
    Text,
    StyleSheet, Alert, TextInput,
    TouchableOpacity,
    Image,
    Keyboard, TouchableWithoutFeedback, Linking, Share
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { auth, db } from "@/shared/firebase";
import {doc, onSnapshot, getDoc, setDoc, updateDoc, increment} from "firebase/firestore";
import * as ImagePicker from "expo-image-picker";
import { sessionStyles as styles } from "@/shared/styles/SessionStyle";
import { GroupSessionSummary, SessionSummary } from "@/shared/types/models";
import HeaderBackButton from "@/shared/components/HeaderBackButton";
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';

const CLOUDINARY_CLOUD = process.env.CLOUDINARY_CLOUD!;
const CLOUDINARY_PRESET = process.env.CLOUDINARY_PRESET!;

function sanitizePath(s: string) {
    return String(s || "").trim().replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120);
}

// publicId shape: COMP5216/<username>/<groupOrPersonal>_sessionId
async function uploadToCloudinary(localUri: string, publicId: string): Promise<string> {
    console.log(CLOUDINARY_CLOUD, CLOUDINARY_PRESET);
    const data = new FormData();
    data.append("file", { uri: localUri, name: "review.jpg", type: "image/jpeg" } as any);
    data.append("upload_preset", CLOUDINARY_PRESET);
    data.append("public_id", publicId);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/upload`, { method: "POST", body: data });
    const json = await res.json();
    if (!res.ok) {
        throw new Error("Upload failed");
    }
    return json.secure_url as string;
}

type RouteParams =
    | { kind: "group"; groupId: string; sid: string }
    | { kind: "personal"; sid: string; uid?: string };

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));
function splitSeconds(ms: number) {
    const sec = Math.max(0, Math.ceil((ms || 0) / 1000));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return { h, m, s };
}
function formatHumanTime(ms: number) {
    const { h, m, s } = splitSeconds(ms);
    const hh = h > 0 ? `${h} h ` : "";
    const mm = m > 0 ? `${m} m` : "";
    const ss = s > 0 ? ` ${s} s` : "0 s";
    return `${hh}${mm}${ss}`.trim();
}

export default function SessionReviewScreen() {
    const nav = useNavigation<any>();
    const route = useRoute<any>();
    const params = (route.params || {}) as RouteParams;

    const [elapsedMs, setElapsedMs] = useState(0);
    const [challenges, setChallenges] = useState(0);
    const [points, setPoints] = useState(0);

    // --- review add-ons ---
    const [desc, setDesc] = useState("");
    const [photoUri, setPhotoUri] = useState<string | null>(null);
    const [photoLocalUri, setPhotoLocalUri] = useState<string | null>(null);
    const [userName, setUserName] = useState<string>("");
    const [groupName, setGroupName] = useState<string>("");

    const composeShareMessage = () => {
        const parts = [
            "Just finished a session!",
            `Time: ${humanElapsed}`,
            `Challenges: ${challenges}`,
            `Points: ${points}`,
        ];
        const d = desc.trim();
        if (d.length) parts.push("\n" + d);
        return parts.join("\n");
    };

    const shareToWhatsApp = async () => {
        try {
            const text = composeShareMessage();
            const full = photoUri ? `${text}\n\n${photoUri}` : text;
            const can = await Linking.canOpenURL("whatsapp://send");
            if (can) {
                await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(full)}`);
            } else {
                await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(full)}`);
            }
        } catch (e) {
            console.warn("WA share failed", e);
            Alert.alert("Share failed", "WhatsApp is not available.");
        }
    };

    const shareToXNative = async () => {
        try {
            const text = composeShareMessage();
            const u = photoUri ? `&url=${encodeURIComponent(photoUri)}` : "";
            await Linking.openURL(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}${u}`);
        } catch (e) {
            console.warn("X share failed", e);
            Alert.alert("Share failed", "X share is not available.");
        }
    };

    const onShareGeneric = async () => {
        try {
            const text = composeShareMessage();
            const full = photoUri ? `${text}\n\n${photoUri}` : text;
            await Share.share({ message: full, url: photoUri || undefined });
        } catch (e) {
            console.warn("generic share failed", e);
        }
    };

    const onPickImage = async () => {
        try {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== "granted") {
                Alert.alert("Permission required", "Camera access is needed to take a snap.");
                return;
            }
            const res = await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true, aspect: [4, 3] });
            if (!res.canceled) {
                const uri = res.assets?.[0]?.uri;
                if (!uri) return;
                setPhotoLocalUri(uri);
                const uSeg = sanitizePath(userName || auth.currentUser?.displayName || auth.currentUser?.uid || "user");
                const gSeg = params.kind === "group"
                    ? sanitizePath(`${groupName || "group"}_${params.sid}`)
                    : sanitizePath(`personal_${params.sid}`);
                const publicId = `${uSeg}/${gSeg}`;
                const url = await uploadToCloudinary(uri, publicId);
                setPhotoUri(url);
                await saveReviewMedia(url, desc);
            }
        } catch (e) {
            console.warn("pick image failed", e);
            Alert.alert("Upload failed", "Please try again.");
        }
    };

    async function saveReviewMedia(localUri?: string | null, description?: string) {
        const uid = auth.currentUser?.uid;
        if (!uid) return;
        const sid = (params as any).sid as string;
        const ref = params.kind === "group"
            ? doc(db, "users", uid, "group_sessions", sid)
            : doc(db, "users", uid, "sessions", sid);
        await setDoc(ref, {
            photoUri: localUri ?? null,
            desc: (description ?? "").trim() || null,
        }, { merge: true });
    }

    // preload username & group name for cloud path
    useEffect(() => {
        const u = auth.currentUser;
        const fallback = (u?.email?.split("@")[0]) || (u?.uid?.slice(0, 6)) || "user";
        (async () => {
            const userDoc = await getDoc(doc(db, "users", u?.uid || ""));
            const d = userDoc.data() as any;
            setUserName((d?.nickName || d?.username || fallback).toString());
            if (params.kind === "group") {
                try {
                    const g = await getDoc(doc(db, "groups", params.groupId));
                    const d = g.data() as any;
                    setGroupName((d?.name || d?.groupName || "").toString());
                } catch {}
            } else {
                setGroupName("");
            }
        })();
    }, [JSON.stringify(route.params)]);

    // subscribe summary
    useEffect(() => {
        let unsub: (() => void) | undefined;

        const attach = async () => {
            if (params.kind === "group") {
                const ref = doc(db, "groups", params.groupId, "sessions", params.sid);
                unsub = onSnapshot(ref, (snap) => {
                    const sum = (snap.data() as GroupSessionSummary) || null;
                    if (sum) {
                        setElapsedMs(sum.focusTotalMs || 0);
                        setChallenges(sum.challengesDone || 0);
                        setPoints(sum.pointsEarned || 0);
                    }
                });
            } else {
                const uid = params.uid || auth.currentUser?.uid;
                if (!uid) {return; }
                const ref = doc(db, "users", uid, "sessions", params.sid);
                unsub = onSnapshot(ref, (snap) => {
                    const sum = (snap.data() as SessionSummary) || null;
                    if (sum) {
                        setElapsedMs(sum.focusTotalMs || 0);
                        setChallenges(sum.challengesDone || 0);
                        setPoints(sum.pointsEarned || 0);
                    }
                });
            }
        };

        attach();
        return () => { if (unsub) unsub(); };
    }, [JSON.stringify(route.params)]);
    
    useEffect(() => {
        const updateStats = async() => {
            if (params.kind === "group") {
                // Update group stats
                try {
                    const groupStats = doc(db, "groups", params.groupId);
                    await updateDoc(groupStats, {
                        timeStudied: increment(Math.round(elapsedMs / 1000 / 60)),
                        totalChallenges: increment(challenges),
                    });
                } catch (e) {
                    console.error("Error updating group stats:", e);
                }
            }
        }
        updateStats();
    }, [elapsedMs, challenges])

    const humanElapsed = useMemo(() => formatHumanTime(elapsedMs), [elapsedMs]);

    return (
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            {/*<KeyboardAvoidingView behavior="padding" >*/}
            <View style={styles.screen}>
                <View style={[styles.header, {paddingTop: 40}]}>
                    <HeaderBackButton targetRoute={"SessionHome"}/>
                    <Text style={styles.headerTag}>Session Review</Text>
                    <Text style={styles.headerTitle}>Complete!</Text>
                    <Text style={styles.headerSubtitle}>Well done! Time for a break.</Text>
                </View>

                <View style={[styles.pageItemContainer, {paddingHorizontal: 28, paddingTop: 20, gap: 20}]}>
                    {/* States card */}
                    <View style={styles.card}>
                        <View>
                            <View style={styles.cardInfoRow}>
                                <Text style={styles.cardInfoTitle}>Time Elapsed: </Text>
                                <Text style={styles.cardInfoText}>{humanElapsed}</Text>
                            </View>
                            <View style={styles.cardInfoRow}>
                                <Text style={styles.cardInfoTitle}>Challenges Complete: </Text>
                                <Text style={styles.cardInfoText}>{challenges}</Text>
                            </View>
                            <View style={styles.cardInfoRow}>
                                <Text style={styles.cardInfoTitle}>Points Earned: </Text>
                                <Text style={styles.cardInfoText}>{points} pts</Text>
                            </View>
                        </View>
                    </View>
                    {/* Photo + Description */}
                    <View style={s.twoColRow}>
                        {/* Photo card */}
                        <TouchableOpacity style={[styles.card, s.photoCard,
                            {paddingTop: 0, paddingBottom: 0, paddingHorizontal: 0}]}
                                          onPress={onPickImage} activeOpacity={0.85}>
                            {photoUri ? (
                                <Image source={{ uri: photoUri }} style={s.photoImage} resizeMode="cover" />
                            ) : (
                                <View style={s.photoPlaceholder}>
                                    <Text style={s.photoText}>Take a snap{"\n"}of your work!</Text>
                                    <Text style={s.photoPlus}>＋</Text>
                                </View>
                            )}
                        </TouchableOpacity>

                        <View style={{flexDirection: "column", flex: 1, gap: 12, maxWidth: 170, height: "90%"}}>
                            {/* Description card */}
                            <View style={[styles.card, s.descCard]}>
                                <TextInput
                                    style={s.descInput}
                                    placeholder="Add a description."
                                    value={desc}
                                    onChangeText={setDesc}
                                    multiline
                                    onBlur={() => saveReviewMedia(photoUri, desc)}
                                />
                            </View>
                            {/* Share section */}
                            <View style={s.shareSection}>
                                <Text style={s.shareTitle}>Share with the world</Text>
                                <View style={s.shareRow}>
                                    <TouchableOpacity style={s.shareIcon} onPress={shareToWhatsApp}>
                                        <FontAwesome6 name="whatsapp" size={24} color="black" />
                                    </TouchableOpacity>
                                    <TouchableOpacity style={s.shareIcon} onPress={shareToXNative}>
                                        <FontAwesome6 name="x-twitter" size={24} color="black" />
                                    </TouchableOpacity>
                                    <TouchableOpacity style={s.shareIcon} onPress={onShareGeneric}>
                                        <FontAwesome6 name="share" size={24} color="black" />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                    </View>
                </View>
            </View>
            {/*</KeyboardAvoidingView>*/}
        </TouchableWithoutFeedback>
    );
}
const s = StyleSheet.create({
    twoColRow: {
        flexDirection: "row",
        gap: 12,
    },
    photoCard: {
        flex: 1,
        height: 280,
        width: "100%",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#eee",
    },
    photoPlaceholder: {
        flex: 1,
        width: "100%",
        height: "100%",
        justifyContent: "center",
        alignItems: "center",
    },
    photoText: {
        textAlign: "center",
        color: "#444",
        marginBottom: 8,
    },
    photoPlus: {
        fontSize: 36,
        color: "#444",
    },
    photoImage: {
        width: "100%",
        height: "100%",
        borderRadius: 12,
    },
    descCard: {
        flex: 1,
        height: 180,
        padding: 0,
        width: "100%",
    },
    descInput: {
        flex: 1,
        height: "100%",
        padding: 8,
        fontSize: 16,
    },
    shareSection: {
        maxWidth: 160,
        alignItems: "center",
        width: "100%",
    },
    shareTitle: {
        fontSize: 16,
        color: "#4a4a4a",
        marginBottom: 8,
    },
    shareRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    shareIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "white",
        borderWidth: 1,
        justifyContent: "center",
        alignItems: "center",
        shadowColor: "black",
        shadowOpacity: 0.4,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 2,
    },
    shareIconText: {
        color: "#fff",
        fontWeight: "700",
    },
});
