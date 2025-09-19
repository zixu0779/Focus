import "dotenv/config";
import type { ExpoConfig } from "expo/config";

const IOS_BUNDLE_ID = process.env.EXPO_PUBLIC_IOS_BUNDLE_ID!;
const ANDROID_PACKAGE = process.env.EXPO_PUBLIC_ANDROID_PACKAGE!;

const config: ExpoConfig = {
    name: "Group-Study-Timer",
    slug: "Group-Study-Timer",
    scheme: "groupstudytimer",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    splash: {
        image: "./assets/splash-icon.png",
        resizeMode: "contain",
        backgroundColor: "#ffffff",
    },
    ios: {
        supportsTablet: true,
        bundleIdentifier: IOS_BUNDLE_ID,
    },
    android: {
        package: ANDROID_PACKAGE,
        adaptiveIcon: {
            foregroundImage: "./assets/adaptive-icon.png",
            backgroundColor: "#ffffff",
        },
        edgeToEdgeEnabled: true,
    },
    web: {
        favicon: "./assets/favicon.png",
    },
};

export default () => config;
