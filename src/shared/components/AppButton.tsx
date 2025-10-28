import React, {useRef} from "react";
import {
    Pressable, Text, type StyleProp, type ViewStyle, type TextStyle, Animated
} from "react-native";
import {baseStyles} from "@/shared/styles/BaseStyle";
import {colors} from "@/shared/styles/themes";

export function usePressBounce() {
    const scale = useRef(new Animated.Value(1)).current;
    const loopRef = useRef<Animated.CompositeAnimation | null>(null);

    const onPressIn = () => {
        if (loopRef.current) return;
        loopRef.current = Animated.loop(
            Animated.sequence([
                Animated.timing(scale, { toValue: 0.96, duration: 200, useNativeDriver: true }),
                Animated.timing(scale, { toValue: 1,    duration: 200, useNativeDriver: true }),
            ])
        );
        loopRef.current.start();
    };

    const onPressOut = () => {
        if (loopRef.current) {
            loopRef.current.stop();
            loopRef.current = null;
        }
        Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }).start();
    };

    return { scale, onPressIn, onPressOut };
}

type ButtonProps = {
    label: string;
    onPress?: () => void | Promise<void>;
    loading?: boolean;
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
    labelStyle?: StyleProp<TextStyle>;
};

export default function AppButton({
                                label, onPress, loading, style, labelStyle, disabled = false
                            }: ButtonProps) {
    const isDisabled = !!disabled || !!loading;
    const { scale, onPressIn, onPressOut } = usePressBounce();

    return (
        <Pressable onPressIn={onPressIn} onPressOut={onPressOut}
            onPress={() => !isDisabled && onPress?.()} disabled={isDisabled}>
            {({ pressed }) => (
                <Animated.View
                    style={[
                        baseStyles.button,
                        pressed && !isDisabled && baseStyles.buttonPressed,
                        isDisabled && baseStyles.disabled,
                        style,
                        {
                            backgroundColor: pressed && !isDisabled ? colors.btnFocused : colors.primary,
                            transform: [{ scale }],
                        },
                    ]}
                >
                    <Text style={[baseStyles.buttonText, labelStyle]}>{label}</Text>
                </Animated.View>
            )}
        </Pressable>
    );
}
