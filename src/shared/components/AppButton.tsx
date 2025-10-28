import React, {useRef} from "react";
import {
    Pressable, Text, type StyleProp, type ViewStyle, type TextStyle, Animated
} from "react-native";
import {baseStyles} from "@/shared/styles/BaseStyle";
import {colors} from "@/shared/styles/themes";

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

    const scale = useRef(new Animated.Value(1)).current;
    const loopAnim = useRef<Animated.CompositeAnimation | null>(null);
    const startLoop = () => {
        if (loopAnim.current) return;
        loopAnim.current = Animated.loop(
            Animated.sequence([
                Animated.timing(scale, {
                    toValue: 0.96,
                    duration: 200,
                    useNativeDriver: true,
                }),
                Animated.timing(scale, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ])
        );
        loopAnim.current.start();
    };

    const stopLoop = () => {
        if (loopAnim.current) {
            loopAnim.current.stop();
            loopAnim.current = null;
        }
        Animated.timing(scale, {
            toValue: 1,
            duration: 100,
            useNativeDriver: true,
        }).start();
    };

    const handlePress = () => {
        if (isDisabled) return;
        onPress?.();
    };

    return (
        <Pressable onPressIn={startLoop} onPressOut={stopLoop}
            onPress={handlePress} disabled={isDisabled}>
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
