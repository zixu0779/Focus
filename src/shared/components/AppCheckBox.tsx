import { Pressable, View, Text, StyleSheet, ViewStyle } from 'react-native';
import {colors, fontWeights} from '@/shared/styles/themes';

type AppCheckBoxProps = {
    value: boolean;
    onValueChange: (next: boolean) => void;
    size?: number;
    disabled?: boolean;
    color?: string;
    style?: ViewStyle;
};

export default function AppCheckBox({
                                        value,
                                        onValueChange,
                                        size=24,
                                        disabled = false,
                                        color = colors.primary,
                                        style,
                                    }: AppCheckBoxProps) {
    return (
        <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: value, disabled }}
            onPress={() => !disabled && onValueChange(!value)}
            hitSlop={8}
            disabled={disabled}
            style={{ opacity: disabled ? 0.5 : 1 }}
        >
            <View
                style={[
                    styles.box,
                    {
                        width: size,
                        height: size,
                        borderRadius: 6,
                        borderWidth: 2,
                        borderColor: color,
                        backgroundColor: value ? color : 'transparent',
                    },
                    style,
                ]}
            >
                {value ? (
                    <View style={styles.checkText}>
                        <Text
                            style={{
                                color: 'white',
                                fontSize: Math.round(size * 0.68),
                                fontWeight: fontWeights.heavy,
                            }}
                            allowFontScaling={false}
                        >✓</Text>
                    </View>
                ) : null}
            </View>
        </Pressable>
    );
};

const styles = StyleSheet.create({
    box: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkText: {
        position: 'absolute',
        top: 0, right: 0, bottom: 0, left: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
