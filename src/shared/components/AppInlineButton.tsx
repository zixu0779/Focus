import React from "react";
import {
    Pressable, Text,
    type StyleProp, type ViewStyle, type TextStyle
} from "react-native";
import {baseStyles} from "@/shared/styles/BaseStyle";

type InlineButtonProps = {
    label: string;
    onPress?: () => void | Promise<void>;
    loading?: boolean;
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
    labelStyle?: StyleProp<TextStyle>;
};

export default function AppInlineButton({
                                      label, onPress, loading, style, labelStyle, disabled = false
                                  }: InlineButtonProps) {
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
            <Text style={[baseStyles.inlineButtonText, labelStyle]}>{label}</Text>
        </Pressable>
    );
}
