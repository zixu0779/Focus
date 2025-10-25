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
        fontWeight: 400,
        paddingBottom: 2,
    },
    
    bigTitle: {
        color: "white", 
        fontSize: 34, 
        fontWeight: 900,
        paddingBottom: 6,
    },
        
    subtitle: {
        color: "white", 
        fontSize: 12,
        fontStyle: "italic",
        fontWeight: 300,
        paddingBottom: 3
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
        marginVertical: 10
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
    },
    
    memberName: {
        fontWeight: 500,
        fontSize: 20,
        paddingLeft: 5,
    },
});