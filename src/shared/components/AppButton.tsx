import React from "react";
import {
    Pressable, Text, StyleSheet,
    type StyleProp, type ViewStyle, type TextStyle
} from "react-native";
import {baseStyles} from "@/shared/styles/BaseStyle";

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

    return (
        <Pressable
            onPress={onPress}
            disabled={isDisabled}
            style={({ pressed }) => [
                baseStyles.button,
                pressed && !isDisabled && baseStyles.buttonPressed,
                isDisabled && baseStyles.disabled,
                style,
            ]}
        >
            <Text style={[baseStyles.buttonText, labelStyle]}>{label}</Text>
        </Pressable>
    );
}
