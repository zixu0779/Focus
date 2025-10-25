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
        paddingBottom: 17,
        paddingHorizontal: 35,
        shadowColor: "#000",
        shadowOpacity: 0.5,
        shadowOffset: { width: 0, height: 2 },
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
        alignSelf: "left",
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
        fontSize: 20,
        fontWeight: 700,
    },
    
    statCard: {
        paddingRight: 15,
    },
    
    galleryGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        alignContent: "center",
        maxWidth: 150,
        rowGap: 0,
        columnGap: 10,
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