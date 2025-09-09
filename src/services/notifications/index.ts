import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Called at App startup: set notification method and request permission
export async function setupNotificationsAsync() {
    Notifications.setNotificationHandler({
        handleNotification: async (): Promise<Notifications.NotificationBehavior> => ({
            shouldPlaySound: true,
            shouldSetBadge: false,
            // iOS 14+
            shouldShowBanner: true,
            shouldShowList: true,
        }),
    });

    if (!Device.isDevice) return;

    // Check permissions before requesting
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus !== 'granted') {
        await Notifications.requestPermissionsAsync();
    }

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'General',
            importance: Notifications.AndroidImportance.DEFAULT,
            vibrationPattern: [0, 250, 250, 250],
            sound: 'default',
        });
    }
}

// Schedule notification at a specific date
export async function scheduleLocalNotificationAt(date: Date, title: string, body?: string) {
    const trigger: Notifications.DateTriggerInput = {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
    };
    return Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger,
    });
}

// Show notification immediately
export async function showLocalNotificationNow(title: string, body?: string) {
    return Notifications.scheduleNotificationAsync({
        content: { title, body },
        trigger: null,
    });
}

// Cancel a specific scheduled notification by its ID
export function cancelScheduledNotification(id: string) {
    return Notifications.cancelScheduledNotificationAsync(id);
}

// Cancel all scheduled notifications
export function cancelAllScheduledNotifications() {
    return Notifications.cancelAllScheduledNotificationsAsync();
}
