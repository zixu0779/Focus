import {StyleSheet} from "react-native";
import {colors, fontWeights} from "@/shared/styles/themes";

export const baseStyles = StyleSheet.create({

    screen: {
        flex: 1,
        backgroundColor: colors.background,
    },
    pageItemContainer: {
        width: "100%",
        height: "100%",
        paddingTop: 10,
        paddingBottom: 20,
    },

    shadowWrapper: {
        shadowColor: "#000",
        shadowOpacity: 0.75,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 4,
        elevation: 2,
    },

    // Header, top hero-style card
    header: {
        backgroundColor: colors.primary,
        paddingTop: 80,
        paddingBottom: 40,
        paddingHorizontal: 30,
        marginHorizontal: -10,
        shadowColor: "black",
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 4,
        elevation: 2,
    },
    headerTag: {
        color: "white",
        fontSize: 22,
    },
    headerTitle: {
        color: "white",
        fontSize: 48,
        fontWeight: fontWeights.heavy,
        marginTop: 4
    },
    headerSubtitle: {
        color: "white",
        fontSize: 14,
        fontStyle: "italic",
        marginTop: 8
    },

    divider: {
        height: 2,
        width: "100%",
        backgroundColor: colors.primary,
        marginVertical: 16
    },
    lightDivider: {
        height: 1,
        width: "100%",
        backgroundColor: colors.lightDivider,
        marginVertical: 4,
    },

    // white card style
    card: {
        backgroundColor: "white",
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingBottom: 16,
        paddingTop: 16,
        shadowColor: "black",
        shadowOpacity: 0.25,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 4,
        elevation: 2,
    },
    cardHeader: {
        fontSize: 25,
        fontWeight: fontWeights.bold,
        marginBottom: 8
    },

    button: {
        backgroundColor: colors.primary,
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 16,
        alignItems: "center",
    },
    buttonText: {
        color: "white",
        fontWeight: fontWeights.bold,
        fontSize: 16
    },
    buttonPressed: {
        backgroundColor: colors.btnFocused
    },
    inlineButton: {
        backgroundColor: colors.lightPrimary,
        borderRadius: 8,
        paddingVertical: 4,
        paddingHorizontal: 8,
    },
    inlineButtonText: {
        color: "black",
        fontWeight: fontWeights.bold,
        fontSize: 16
    },
    disabled: { opacity: 0.5 },
});
