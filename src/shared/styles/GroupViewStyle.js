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
});