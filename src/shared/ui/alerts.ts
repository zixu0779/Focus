import { Alert } from "react-native";

export function alertError(e: unknown, title = "Oops") {
    const msg =
        (typeof e === "object" && e && "message" in e && (e as any).message) ||
        String(e);
    Alert.alert(title, String(msg));
}

export function alertInfo(title: string, message: string) {
    Alert.alert(title, message);
}
// TODO: alert that is above all components
