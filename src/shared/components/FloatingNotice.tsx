import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Animated, Easing, Modal, StyleSheet, Text, View, TouchableWithoutFeedback } from "react-native";
import {fontWeights} from "@/shared/styles/themes";

type NoticeCtx = {
    show: (text: string, duration?: number) => void;
    showSticky: (text: string) => void };
const Ctx = createContext<NoticeCtx | null>(null);

export function useNotice() {
    const ctx = useContext(Ctx);
    if (!ctx) throw new Error("useNotice must be used within NoticeProvider");
    return ctx;
}

export default function NoticeProvider({ children }: { children: React.ReactNode }) {
    const [visible, setVisible] = useState(false);
    const [text, setText] = useState("");

    const [mounted, setMounted] = useState(false);
    const overlay = useRef(new Animated.Value(0)).current; // 0 -> 0.35
    const scale = useRef(new Animated.Value(0.96)).current; // 0.96 -> 1
    const contentOpacity = useRef(new Animated.Value(0)).current; // 0 -> 1
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const animateIn = useCallback(() => {
        setMounted(true);
        Animated.parallel([
            Animated.timing(overlay, {
                toValue: 0.35,
                duration: 200,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: false,
            }),
            Animated.timing(scale, {
                toValue: 1,
                duration: 220,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(contentOpacity, {
                toValue: 1,
                duration: 220,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start();
    }, [overlay, scale, contentOpacity]);

    const animateOut = useCallback(() => {
        Animated.parallel([
            Animated.timing(overlay, {
                toValue: 0,
                duration: 200,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: false,
            }),
            Animated.timing(scale, {
                toValue: 0.96,
                duration: 200,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(contentOpacity, {
                toValue: 0,
                duration: 200,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start(() => setMounted(false));
    }, [overlay, scale, contentOpacity]);

    // animate on visible change
    useEffect(() => {
        if (visible) animateIn();
        else if (mounted) animateOut();
    }, [visible, mounted, animateIn, animateOut]);

    // show function
    const show = useCallback((t: string, duration = 2000) => {
        if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
        setText(t);
        setVisible(true);
        if (duration > 0) {
            timerRef.current = setTimeout(() => setVisible(false), duration);
        }
    }, []);
    const showSticky = useCallback((t: string) => show(t, 0), [show]);

    // clean up
    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
            }
        };
    }, []);

    const value: NoticeCtx = { show, showSticky };

    return (
        <Ctx.Provider value={value}>
            {children}
            {mounted && (
                <Modal visible transparent statusBarTranslucent onRequestClose={() => setVisible(false)}>
                    <TouchableWithoutFeedback onPress={() => setVisible(false)}>
                        <Animated.View style={[styles.backdrop, { opacity: overlay }]} />
                    </TouchableWithoutFeedback>

                    <View style={styles.centerWrap} pointerEvents="box-none">
                        <Animated.View style={[styles.card, { transform: [{ scale }], opacity: contentOpacity }]}>
                            <Text style={styles.text} allowFontScaling={false}>{text}</Text>
                        </Animated.View>
                    </View>
                </Modal>
            )}
        </Ctx.Provider>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "#000",
    },
    centerWrap: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    card: {
        maxWidth: 360,
        paddingVertical: 20,
        paddingHorizontal: 24,
        margin: 16,
        backgroundColor: "white",
        borderRadius: 14,
        shadowColor: "black",
        shadowOpacity: 0.15,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
    },
    text: {
        fontSize: 20,
        fontWeight: fontWeights.medium,
        color: "black",
        textAlign: "center",
    },
});
