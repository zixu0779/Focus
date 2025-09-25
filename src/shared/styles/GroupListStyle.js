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
    },
    
    groupName: {
        fontWeight: fontWeights.heavy,
        fontSize: 18,
        marginRight: 35,
    },
    
    groupMembers: {
        color: "gray",
        fontSize: 13
    },
    
    iconRow: {
        flexDirection: "row" 
    },
    
    icon: {
        marginLeft: 12
    },

    bottomNav: {
        flexDirection: "row",
        justifyContent: "space-around",
        backgroundColor: "white",
        paddingVertical: 10,
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowOffset: { width: 0, height: -2 },
        shadowRadius: 4,
        elevation: 5,
    },
    
    navItem: {
        alignItems: "center"
    },
});