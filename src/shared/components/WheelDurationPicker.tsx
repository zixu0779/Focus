// WheelDurationPicker.tsx
import React from "react";
import { Platform, Text, View, StyleSheet, Dimensions } from "react-native";
import type { TextStyle } from "react-native";
import { Picker } from "@react-native-picker/picker";

const DIGIT_FONT_FAMILY = Platform.OS === "android" ? "monospace" : undefined;
const ITEM_FONT_SIZE = Platform.select({ ios: 38, android: 34, default: 38 })!;
const ITEM_LINE_HEIGHT = Platform.select({ ios: 48, android: 44, default: 48 })!;

export const DIGIT_TEXT: TextStyle = {
    fontSize: Platform.select({ ios: 44, android: 38, default: 44 })!,
    fontWeight: "700",
    fontFamily: DIGIT_FONT_FAMILY,
    fontVariant: Platform.OS === "ios" ? (["tabular-nums"] as const) : undefined,
    includeFontPadding: false,
    letterSpacing: 1,
    textAlign: "center",
};

export const DIGIT_COLON: TextStyle = {
    ...DIGIT_TEXT,
    opacity: 0.6,
    fontSize: 44,
};

const ITEM_TEXT: TextStyle = {
    fontSize: ITEM_FONT_SIZE,
    lineHeight: ITEM_LINE_HEIGHT,
    fontWeight: "700",
    fontFamily: DIGIT_FONT_FAMILY,
    fontVariant: Platform.OS === "ios" ? (["tabular-nums"] as const) : undefined,
    includeFontPadding: false,
    letterSpacing: 1,
    textAlign: "center",
};

const SCREEN_W = Dimensions.get("window").width;
const COL_WIDTH = Platform.select({
    ios: Math.min(Math.max(112, Math.floor(SCREEN_W / 4.2)), 126),
    android: Math.min(Math.max(116, Math.floor(SCREEN_W / 3.7)), 136),
    default: 118,
})!;
const ROW_HEIGHT = Platform.select({ ios: 50, android: 48, default: 50 })!;
const PICKER_HEIGHT = 198;
const COLON_Y_ADJUST = Platform.select({ ios: 3, android: 1, default: 2 })!;

export function TimerText({ hms }: { hms: string }) {
    const [h, m, s] = hms.split(":");
    return (
        <Text>
            <Text style={DIGIT_TEXT}>{h}</Text>
            <Text style={DIGIT_COLON}>:</Text>
            <Text style={DIGIT_TEXT}>{m}</Text>
            <Text style={DIGIT_COLON}>:</Text>
            <Text style={DIGIT_TEXT}>{s}</Text>
        </Text>
    );
}

export type WheelDurationPickerProps = {
    label: string;
    h: number; m: number; s: number;
    onChange: (h: number, m: number, s: number) => void;
    hoursMax?: number;
    colWidth?: number;
};

export default function DurationWheel({
                           label,
                           h, m, s,
                           onChange,
                           hoursMax = 23,
                           colWidth = COL_WIDTH,
                       }: WheelDurationPickerProps) {
    const hours = Array.from({ length: hoursMax + 1 }, (_, i) => i);
    const minutes = Array.from({ length: 60 }, (_, i) => i);
    const seconds = Array.from({ length: 60 }, (_, i) => i);

    return (
        <View style={{ width: "100%", maxWidth: 560 }}>
            <Text style={{ textAlign: "center", marginBottom: 6 }}>{`${label}`}</Text>

            <View style={styles.rowWrap}>
                <Picker
                    selectedValue={h}
                    style={{ width: colWidth, height: PICKER_HEIGHT }}
                    itemStyle={Platform.OS === "ios" ? ITEM_TEXT : undefined}
                    onValueChange={(v) => onChange(Number(v), m, s)}
                >
                    {hours.map((v) => (
                        <Picker.Item key={`h${v}`} label={String(v).padStart(2, "0")} value={v} />
                    ))}
                </Picker>

                <View style={styles.colonWrap}><Text style={styles.colonText}>:</Text></View>

                <Picker
                    selectedValue={m}
                    style={{ width: colWidth, height: PICKER_HEIGHT }}
                    itemStyle={Platform.OS === "ios" ? ITEM_TEXT : undefined}
                    onValueChange={(v) => onChange(h, Number(v), s)}
                >
                    {minutes.map((v) => (
                        <Picker.Item key={`m${v}`} label={String(v).padStart(2, "0")} value={v} />
                    ))}
                </Picker>

                <View style={styles.colonWrap}><Text style={styles.colonText}>:</Text></View>

                <Picker
                    selectedValue={s}
                    style={{ width: colWidth, height: PICKER_HEIGHT }}
                    itemStyle={Platform.OS === "ios" ? ITEM_TEXT : undefined}
                    onValueChange={(v) => onChange(h, m, Number(v))}
                >
                    {seconds.map((v) => (
                        <Picker.Item key={`s${v}`} label={String(v).padStart(2, "0")} value={v} />
                    ))}
                </Picker>
            </View>
        </View>
    );
}


const styles = StyleSheet.create({
    rowWrap: {
        position: "relative",
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
    },
    colonWrap: {
        height: PICKER_HEIGHT,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: 8,
        transform: [{ translateY: COLON_Y_ADJUST }],
    },
    colonText: {
        ...DIGIT_TEXT,
        fontSize: ITEM_FONT_SIZE,
        lineHeight: ITEM_LINE_HEIGHT,
        opacity: 0.75,
        textAlign: "center",
    },
});
