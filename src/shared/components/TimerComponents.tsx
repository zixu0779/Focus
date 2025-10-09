import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {Platform, Text, View, StyleSheet, Dimensions} from "react-native";
import type {TextStyle} from "react-native";
import Svg, {Circle, G} from "react-native-svg";
import {Picker} from "@react-native-picker/picker";
import {colors, fontWeights} from "@/shared/styles/themes";
import type {RunState} from "@/shared/types/models";

const DIGIT_FONT_FAMILY = Platform.OS === "android" ? "monospace" : undefined;
const DIGIT_FONT_SIZE = Platform.select({ios: 32, android: undefined, default: 38})!;

const timerTextStyle: TextStyle = {
    fontSize: DIGIT_FONT_SIZE,
    fontWeight: fontWeights.bold,
    fontFamily: DIGIT_FONT_FAMILY,
    fontVariant: Platform.OS === "ios" ? (["tabular-nums"] as const) : undefined,
    includeFontPadding: false,
    letterSpacing: 1,
    textAlign: "center",
};

const colonStyle: TextStyle = {
    ...timerTextStyle,
    opacity: 0.6,
};

const SCREEN_W = Dimensions.get("window").width;
const SCREEN_H = Dimensions.get("window").height;
const WHEEL_WIDTH = DIGIT_FONT_SIZE * 1.2 + 66;
const PICKER_HEIGHT = DIGIT_FONT_SIZE * 2.5 + 80;
const UP_MOVE = (250 - PICKER_HEIGHT) / 2;

const circleSize = Math.min(SCREEN_W, SCREEN_H) * 0.75;

interface CountdownSource {
    targetMs: number;
    accumMs: number;
    runState: RunState;
    recentStartAt: number | null;
}

interface CountdownOptions {
    onDone?: () => void;
}

export function usePreciseCountdown(
    src: CountdownSource,
    opts: CountdownOptions = {}
) {
    const genRef = useRef(0);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const doneRef = useRef(false);
    const [version, setVersion] = useState(0);

    const clear = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const getRemainMs = useCallback(
        (now: number) => {
            const runningMs =
                src.runState === "running" && src.recentStartAt
                    ? Math.max(0, now - src.recentStartAt)
                    : 0;
            return Math.max(0, src.targetMs - (src.accumMs + runningMs));
        },
        [src.accumMs, src.recentStartAt, src.runState, src.targetMs]
    );

    const schedule = useCallback(() => {
        const gen = ++genRef.current;
        const now = Date.now();
        const remain = getRemainMs(now);

        if (remain <= 0) {
            if (!doneRef.current) {
                doneRef.current = true;
                opts.onDone?.();
            }
            return;
        }

        const delay = remain % 1000 || 1000;
        timerRef.current = setTimeout(() => {
            if (genRef.current !== gen) return;
            setVersion((v) => v + 1);
        }, delay);
    }, [getRemainMs, opts.onDone]);

    useEffect(() => {
        clear();
        doneRef.current = false;

        if (src.runState === "running") {
            schedule();
        }

        return clear;
    }, [src.runState, src.accumMs, src.recentStartAt, src.targetMs, schedule, clear, version]);

    const remainMs = useMemo(() => getRemainMs(Date.now()), [getRemainMs, version, src.runState]);
    const displaySec = useMemo(() => Math.ceil(remainMs / 1000), [remainMs]);

    return {remainMs, displaySec, clear};
}

export function TimerText({hms: {h, m, s}}:
                          { hms: { h: string; m: string; s: string } }) {
    return (
        <Text>
            <Text style={timerTextStyle}>{h}</Text>
            <Text style={colonStyle}>:</Text>
            <Text style={timerTextStyle}>{m}</Text>
            <Text style={colonStyle}>:</Text>
            <Text style={timerTextStyle}>{s}</Text>
        </Text>
    );
}

type WheelDurationPickerProps = {
    h: number; m: number; s: number;
    onChange: (h: number, m: number, s: number) => void;
    hoursMax?: number;
};

export function DurationPicker({
                                   h, m, s,
                                   onChange,
                                   hoursMax = 23,
                               }: WheelDurationPickerProps) {
    const hours = Array.from({length: hoursMax + 1}, (_, i) => i);
    const minutes = Array.from({length: 60}, (_, i) => i);
    const seconds = Array.from({length: 60}, (_, i) => i);

    return (
        <View style={styles.timerRow}>
            <View style={styles.coverLayer}>
                <View style={styles.upperFade}>
                    <Picker
                        selectedValue={h}
                        style={{width: WHEEL_WIDTH}}
                        itemStyle={timerTextStyle}
                        onValueChange={(v) => onChange(Number(v), m, s)}
                    >
                        {hours.map((v) => (
                            <Picker.Item key={`h${v}`} label={String(v).padStart(2, "0")} value={v}/>
                        ))}
                    </Picker>
                </View>
            </View>

            <View style={styles.colonWrap}><Text style={colonStyle}>:</Text></View>

            <View style={styles.coverLayer}>
                <View style={styles.upperFade}>
                    <Picker
                        selectedValue={m}
                        style={{width: WHEEL_WIDTH}}
                        itemStyle={timerTextStyle}
                        onValueChange={(v) => onChange(h, Number(v), s)}
                    >
                        {minutes.map((v) => (
                            <Picker.Item key={`m${v}`} label={String(v).padStart(2, "0")} value={v}/>
                        ))}
                    </Picker>
                </View>
            </View>

            <View style={styles.colonWrap}><Text style={colonStyle}>:</Text></View>

            <View style={styles.coverLayer}>
                <View style={styles.upperFade}>
                    <Picker
                        selectedValue={s}
                        style={{width: WHEEL_WIDTH}}
                        itemStyle={timerTextStyle}
                        onValueChange={(v) => onChange(h, m, Number(v))}
                    >
                        {seconds.map((v) => (
                            <Picker.Item key={`s${v}`} label={String(v).padStart(2, "0")} value={v}/>
                        ))}
                    </Picker>
                </View>
            </View>
        </View>
    );
}

type CircularTimerProps = {
    totalMs: number,
    remainMs: number,
    size?: number,
    strokeWidth?: number,
    children?: React.ReactNode,
    onLayout?: (layout: {x: number, y: number, width: number, height: number}) => void,
}

export function CircularTimer({
                                  totalMs,
                                  remainMs,
                                  size = circleSize,
                                  strokeWidth = 18,
                                  children,
                                  onLayout
                              }: CircularTimerProps) {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const remainRatio = totalMs ? remainMs / totalMs : 0;
    const arc = circumference * remainRatio;

    return (
        <View style={{width: size, height: size, alignItems: "center", justifyContent: "center"}}
              onLayout={(e) => onLayout?.(e.nativeEvent.layout)}
        >
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <G transform={`translate(${size} 0) scale(-1 1) rotate(-90 ${size / 2} ${size / 2})`}>
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke={"rgba(96, 64, 32, 0.2)"}
                        strokeWidth={strokeWidth}
                        fill="none"
                    />
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke={"#5b4128"}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={`${arc} ${circumference}`}
                        strokeDashoffset={0}
                        fill="none"
                    />
                </G>
            </Svg>
            <View style={{position: "absolute", alignItems: "center", justifyContent: "center"}}>
                {children}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    timerRow: {
        width: "100%",
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 4,
        paddingHorizontal: 28,
        maxWidth: SCREEN_W - 56
    },
    // define hidden area
    coverLayer: {
        overflow: 'hidden',
        height: PICKER_HEIGHT - UP_MOVE / 2 - 10,
    },
    // move up the picker
    upperFade: {
        transform: [{translateY: -UP_MOVE}],
    },
    colonWrap: {
        justifyContent: "center",
        alignItems: "center",
        paddingBottom: DIGIT_FONT_SIZE / 2 - 8,
    }
});
