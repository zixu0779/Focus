import { StyleSheet } from "react-native";
import { colors, fontWeights } from "./themes";

export const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: colors.background 
    },

    header: {
        backgroundColor: colors.primary,
        paddingTop: 100,
        paddingBottom: 40,
        paddingHorizontal: 30,
        marginHorizontal: -10,
        shadowColor: "black",
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 4,
        elevation: 2,
    },
    
    title: { 
        color: "white", 
        fontSize: 22,
    },
    
    bigTitle: {
        color: "white",
        fontSize: 48,
        fontWeight: fontWeights.heavy,
        marginTop: 4
    },
        
    subtitle: {
        color: "white",
        fontSize: 14,
        fontStyle: "italic",
        marginTop: 8,
        marginBottom: -20,
    },
    
    stats: {
        backgroundColor: "white",
        marginHorizontal: 20,
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 12,
        marginTop: 20,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 2,
    },
    
    statCard: {
    },
    
    statTitle: {
        fontWeight: 700,
    },
    
    statBody: {
        fontWeight: 300,
        fontSize: 25,
    },
    
    divider1: {
        width: 2,
        backgroundColor: "lightgray",
        height: "110%",
    },
    
    memberBox: {
        backgroundColor: "white",
        marginHorizontal: 20,
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 12,
        marginTop: 20,
        alignItems: "left",
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 2,
    },
    
    memberBoxTitle: {
        fontWeight: 700,
        fontSize: 18,
        marginLeft: 5,
    },
    
    divider2: {
        height: 2,
        backgroundColor: "lightgray",
        width: "100%",
        alignSelf: "center",
        marginTop: 10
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
    
    memberItem: {
        flexDirection: "row",
        alignItems: "center",
        paddingTop: 15,
    },
    
    memberName: {
        fontWeight: 500,
        fontSize: 20,
        paddingLeft: 10,
    },
});