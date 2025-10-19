import {useState} from "react";
import { TouchableOpacity } from "react-native";
import { Text, View, StyleSheet } from "react-native";
import Animated, { FadeIn, FadeOut, Easing, LinearTransition} from 'react-native-reanimated';
import { sessionStyles } from "@/shared/styles/SessionStyle";

export function ExpandableCard({
                            title,
                            expanded,
                            defaultExpanded = false,
                        }: {
    title: string;
    expanded: React.ReactNode;
    defaultExpanded?: boolean;
}) {
    const [open, setOpen] = useState(defaultExpanded);
    return (
        <Animated.View
            layout={LinearTransition.easing(Easing.bezier(0.2, 0, 0, 1)).duration(200)}
            style={[sessionStyles.card, { marginTop:16 }]}
        >
            <TouchableOpacity activeOpacity={0.9} onPress={() => setOpen(v => !v)}>
                <View style={styles.foldHeaderRow}>
                    <Text style={[sessionStyles.cardHeader, {marginBottom:0}]}>{title}</Text>
                    <Text style={styles.foldChevron}>{open ? '▾' : '▸'}</Text>
                </View>
                <Animated.View layout={LinearTransition.easing(Easing.bezier(0.2, 0, 0, 1)).duration(200)}>
                    {open ? (
                        <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(100)}>
                            {expanded}
                        </Animated.View>
                    ) : null}
                </Animated.View>
                {/*<Text style={styles.foldHint}>{open ? 'Tap to collapse' : 'Tap to expand'}</Text>*/}
            </TouchableOpacity>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    foldHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    foldChevron: { fontSize: 20, color: '#000' },
    foldHint: { fontSize: 12, color: '#7a6a5a' },
});