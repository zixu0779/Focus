import { StyleSheet } from "react-native";
import { colors, fontWeights } from "./themes";
import {baseStyles} from "@/shared/styles/BaseStyle";

const styles = StyleSheet.create({
    durationPickerTitle: {
        fontSize: 24,
        fontWeight: fontWeights.bold,
        alignSelf: "center",
        marginVertical: 8
    },

    setupScrollContent: {
        paddingBottom: 16,
        paddingTop: 0,
        paddingHorizontal: 28
    },

    ctaStickyContainer: {
        position: 'absolute',
        left: 0, right: 0, bottom: 0,
        paddingTop: 16,
        paddingBottom: 16,
        paddingHorizontal: 20,
        backgroundColor: colors.background,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowOffset: { width: 0, height: -8 },
        shadowRadius: 12,
    },
    ctaRow: {
        gap: 12,
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-evenly',
        alignItems: 'stretch',
    },
    btnCell: {
        flexGrow: 1,
        flexBasis: '48%',
        minWidth: 140,
    },

    // Challenge picker card
    challengePickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 8,
        marginRight: 8,
        textAlign: "justify",
        textAlignVertical: "center",
        height: 50,
    },
    challengePickerRowText: {
        flex: 1,
        fontSize: 18,
        fontWeight: fontWeights.regular,
        marginHorizontal: 10,
    },
    challengePickerRowPoints: {
        fontSize: 18,
        fontWeight: fontWeights.semibold,
        textAlign: "right",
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
    runningContainer: {
        flex: 1,
        position: 'relative'
    },
    runningTitle: {
        fontSize: 48,
        fontWeight: fontWeights.heavy,
        color: colors.primary,
        textAlign: "center",
        paddingTop: 120,
    },
    runningCircle: {
        position: 'absolute',
        left: 0, right: 0,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: "#000",
        shadowOpacity: 0.75,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 4,
        elevation: 4,
    },
    runningChallengeWrap: {
        position: 'absolute',
        left: 20, right: 20,
    },
    runningChallengeText: {
        fontSize: 20
    },
});

export const sessionStyles = { ...baseStyles, ...styles };