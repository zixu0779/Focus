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
        paddingBottom: 17,
        paddingHorizontal: 35,
        shadowColor: "black",
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 4,
        elevation: 2,
        flexDirection: "row",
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
        paddingBottom: 2
    },
        
    subtitle: {
        color: "white", 
        fontSize: 18,
        fontWeight: 500,
        paddingBottom: 3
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
    
    divider1: {
        width: 2,
        backgroundColor: "lightgray",
        height: "100%",
        alignSelf: "center",
    },
    
    statTitle: {
        fontWeight: 700,
    },
    
    statBody: {
        fontWeight: 300,
        fontSize: 25,
        paddingBottom: 5,
    },
    
    sessionTitle: {
        paddingTop: 15,
        paddingLeft: 30,
        paddingRight: 30,
        fontSize: 20,
        fontWeight: 700,
    },
    
    soloSession: {
        paddingLeft: 30,
        paddingRight: 30,
        fontSize: 18,
        fontWeight: 600,
    },
    
    groupSessionMain: {
        paddingLeft: 30,
        paddingRight: 30,
        fontSize: 18,
        fontWeight: 600,
        color: "#8d2b2bff"
    },
    
    groupSessionOther: {
        paddingLeft: 30,
        paddingRight: 30,
        fontSize: 18,
        fontWeight: 600,
        color: "#383838ff"
    },
    
    statCard: {
        paddingRight: 15,
    },
    
    galleryGrid: {
        flexDirection: "column",
        alignItems: "center",
        alignContent: "center",
        justifyContent: "center",
        paddingRight: 15,
    },
    
    noImage: {
        fontStyle: "italic",
        fontSize: 14,
        fontWeight: 300,
    },
    
    fullImage: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    
    description: {
        alignSelf: "center",
        marginTop: 5,
        fontSize: 15,
        maxWidth: 130,
    },
    
    showDesc: {
        marginTop: 10,
        padding: 3,
        borderRadius: 10,
        borderWidth: 1,
        fontStyle: "italic",
    },
    
    sessionCard: {
        flexDirection: "row",
        justifyContent: "space-between",
        backgroundColor: "white",
        marginHorizontal: 20,
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 12,
        marginTop: 10,
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 2,
    },
});