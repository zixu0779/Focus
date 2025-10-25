import { StyleSheet } from "react-native";
import { colors, fontWeights } from "./themes";

export const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: colors.background 
    },

    header: {
        backgroundColor: colors.primary,
        paddingTop: 50,
        paddingBottom: 20,
        paddingHorizontal: 35,
        shadowColor: "#000",
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 2,
    },
    
    title: { 
        color: "white", 
        fontSize: 16,
        fontWeight: fontWeights.regular,
        paddingBottom: 2,
    },
    
    bigTitle: {
        color: "white", 
        fontSize: 34, 
        fontWeight: fontWeights.black,
        paddingBottom: 6,
    },
        
    subtitle: {
        color: "white", 
        fontSize: 12,
        fontStyle: "italic",
        fontWeight: fontWeights.light,
        paddingBottom: 3
    },

    buttonRow: {
        flexDirection: "row",
        justifyContent: "space-evenly",
        marginTop: 20,
        marginBottom: 2,
    },
    
    button: {
        backgroundColor: colors.primary,
        borderRadius: 10,
        paddingVertical: 8,
        paddingHorizontal: 16,
    },
    
    buttonText: {
        color: "white",
        fontWeight: fontWeights.bold, 
    },

    groupCard: {
        backgroundColor: "white",
        paddingHorizontal: 15,
        paddingVertical: 20,
        borderRadius: 12,
        marginVertical: 6,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 2,
    },
    
    textRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    
    groupName: {
        fontWeight: fontWeights.heavy,
        fontSize: 18,
        marginRight: 35,
    },
    
    groupMembers: {
        color: "gray",
        fontSize: 13,
        textAlign: "right",
        marginRight: 4,
    },
    
    iconRow: {
        flexDirection: "row",
        textAlign: "right",
        alignItems: "center"
    },
    
    icon: {
        marginLeft: 12
    },
    
    noGroup: {
        backgroundColor: "white",
        borderRadius: 12,
        margin: 20,
        padding: 10,
        textAlign: "center",
        color: "gray",
        fontStyle: "italic",
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 2,
    },
});