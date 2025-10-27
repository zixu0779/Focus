import React, {useEffect} from "react";
import { TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import {StackActions, useNavigation} from "@react-navigation/native";

type Props = {
    targetRoute: string;
};

export default function HeaderBackButton({ targetRoute }: Props) {
    const navigation = useNavigation<any>();

    const onPress = () => {
        const state = navigation.getState();
        const routes = state?.routes ?? [];
        const prev = routes[routes.length - 2];

        if (prev?.name === "SessionHome" || prev?.name === "Profile") {
            navigation.goBack();
            return;
        }
        navigation.dispatch(StackActions.replace(targetRoute as never));
    };

    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.8}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={{ marginBottom: 4, width: 36, height: 36 }}
        >
            <View
                style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: "#735537",
                    alignItems: "center",
                    justifyContent: "center",
                    shadowColor: "#000",
                    shadowOpacity: 0.18,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 3 },
                }}
            >
                <Feather name="arrow-left" size={24} color="white" />
            </View>
        </TouchableOpacity>
    );
}
