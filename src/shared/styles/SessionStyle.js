import { StyleSheet } from "react-native";
import { colors, fontWeights } from "./themes";
import {baseStyles} from "@/shared/styles/BaseStyle";

const styles = StyleSheet.create({
    durationPickerTitle: {
        fontSize: 30,
        fontWeight: fontWeights.bold,
        alignSelf: "center",
        marginVertical: 8
    },

    ctaRow: { flexDirection: "row", gap: 12, marginTop: 16, marginBottom: 24 },
    ctaBtn: {
        flex: 1,
        backgroundColor: colors.primary,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: "center",
    },
    ctaLabel: { color: "#fff", fontWeight: "700" },
    ctaBtnPressed: {backgroundColor: colors.btnFocused},

    // Challenge picker card
    challengePickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 8,
        marginHorizontal: 0,
        textAlign: "justify",
        textAlignVertical: "center",
        height: 50,
    },
    challengePickerRowText: {
        flex: 1,
        fontSize: 18,
        fontWeight: fontWeights.regular,
        marginLeft: 12
    },

    // Challenge card
    cardChallengeContent: {
        fontSize: 20,
        fontWeight: fontWeights.regular,
        marginVertical: 8,
        marginHorizontal: 12,
        textAlign: "justify",
        textAlignVertical: "center",
        lineHeight: 25
    },
    cardChallengePoints: {
        fontSize: 20,
        fontWeight: fontWeights.semibold,
        marginTop: 8,
        marginBottom: 4
    },

    // Focus progress info card
    cardInfoRow: {
        flexDirection: "row",
        marginVertical: 8,
        marginHorizontal: 12,
    },
    cardInfoTitle: {
        fontSize: 20,
        fontWeight: fontWeights.semibold,
    },
    cardInfoText: {
        fontSize: 20,
        fontWeight: fontWeights.light,
        marginHorizontal: 4
    },

    // Running phases
    runningWrap: { alignItems: "center", padding: 16 },
    runningTitle: { fontSize: 18, marginBottom: 8 },
    runningChallengeWrap: { paddingHorizontal: 16, maxWidth: 520 },
    runningChallengeText: { fontSize: 16 },
});

export const sessionStyles = { ...baseStyles, ...styles };