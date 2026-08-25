import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import {
    getNotifications,
    deleteNotification,
    deleteAllNotifications
} from '../../api/notifications';
import { useAuth } from '../../context/AuthContext';
import { getNotificationDestination, markRenderedAsRead } from '../../utils/notifications';
import NotificationRow from '../../components/NotificationRow';

// No pagination this round - a flat cap is simpler than infinite
// scroll, and revisit only if the list actually gets long enough
// to matter.
const FETCH_CAP = 50;

export default function NotificationsScreen() {
    const { auth } = useAuth();
    const token = auth?.token;
    const navigation = useNavigation();

    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Only the very first load should show the spinner - re-focusing
    // this screen later refetches quietly in the background instead
    // of flashing the indicator again over data that's already there.
    const hasLoadedOnce = useRef(false);

    // Mirrors `notifications` so the focus-effect cleanup below (which
    // closes over whatever was in scope when the screen last gained
    // focus, not the latest render) can still read the current list
    // once loadNotifications has actually resolved.
    const notificationsRef = useRef(notifications);
    useEffect(() => {
        notificationsRef.current = notifications;
    }, [notifications]);

    const loadNotifications = useCallback(async () => {
        setError(null);

        if (!hasLoadedOnce.current) {
            setLoading(true);
        }

        try {
            const data = await getNotifications({ limit: FETCH_CAP }, token);
            setNotifications(data);
        } catch (err) {
            setError(
                err.response?.data?.error || 'Could not load notifications'
            );
        } finally {
            setLoading(false);
            hasLoadedOnce.current = true;
        }
    }, [token]);

    // Notifications are seen once they've actually been looked at, not
    // the instant they're rendered - marking them read as soon as they
    // load meant they'd already be grey before anyone could perceive
    // the unread state. Marking on blur (leaving this screen) instead
    // keeps whatever's showing visually accurate for as long as it's
    // actually on screen, and still needs no tap to clear.
    useFocusEffect(
        useCallback(() => {
            loadNotifications();

            return () => {
                markRenderedAsRead(notificationsRef.current, { token });
            };
        }, [loadNotifications, token])
    );

    function handlePress(notification) {
        const destination = getNotificationDestination(notification);
        if (destination) {
            navigation.navigate(destination.screen, destination.params);
        }
    }

    async function handleDelete(notification) {
        setNotifications((prev) =>
            prev.filter((n) => n.id !== notification.id)
        );

        try {
            await deleteNotification(notification.id, token);
        } catch (err) {
            console.error('Failed to delete notification:', err);
        }
    }

    function handleDeleteAll() {
        if (notifications.length === 0) {
            return;
        }

        Alert.alert(
            'Delete all notifications?',
            "This can't be undone.",
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete all',
                    style: 'destructive',
                    onPress: submitDeleteAll
                }
            ]
        );
    }

    async function submitDeleteAll() {
        setNotifications([]);

        try {
            await deleteAllNotifications(token);
        } catch (err) {
            console.error('Failed to delete all notifications:', err);
        }
    }

    return (
        <View style={styles.container}>
            {notifications.length > 0 && (
                <Pressable
                    style={styles.deleteAllRow}
                    onPress={handleDeleteAll}
                    hitSlop={6}
                >
                    <Text style={styles.deleteAllText}>Delete all</Text>
                </Pressable>
            )}

            {loading && (
                <ActivityIndicator size="large" style={styles.loading} />
            )}

            {error && <Text style={styles.error}>{error}</Text>}

            {!loading && !error && notifications.length === 0 && (
                <Text style={styles.emptyText}>No notifications yet.</Text>
            )}

            <FlatList
                data={notifications}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <NotificationRow
                        notification={item}
                        onPress={() => handlePress(item)}
                        onDelete={() => handleDelete(item)}
                    />
                )}
                contentContainerStyle={styles.listContent}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 24,
        backgroundColor: '#f5f5f5'
    },

    deleteAllRow: {
        alignItems: 'flex-end',
        marginBottom: 12
    },

    deleteAllText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#c62828'
    },

    loading: {
        marginTop: 20
    },

    error: {
        color: 'red',
        marginBottom: 10
    },

    emptyText: {
        textAlign: 'center',
        color: '#888',
        marginTop: 20
    },

    listContent: {
        paddingBottom: 20
    }
});
