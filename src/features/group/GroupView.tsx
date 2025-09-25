import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, } from "react-native";
import { styles } from "@/shared/styles/GroupViewStyle";

export default function GroupView() {

    return (
        <View style={styles.container}>
                    
            {/* Header Section */}
            <View style={styles.header}>
                <Text style={styles.title}>TODO</Text>
                <Text style={styles.bigTitle}>Group 1</Text>
                <Text style={styles.subtitle}>TODO</Text>
            </View>
            
        </View>
    )
};