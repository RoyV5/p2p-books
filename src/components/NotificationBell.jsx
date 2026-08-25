import { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../api/notifications';
import { getNotificationDestination } from '../utils/notifications';
import NotificationRow from './NotificationRow';

// While the app is active, on top of screen-focus and foreground
// refreshes below - cheap enough at this scale and avoids adding a
// push/websocket dependency for something this low-stakes.
const POLL_INTERVAL_MS = 45000;

// Caps both the fetch and the display - badge and list always agree
// on the count this way (no "badge says 8, only 5 rows shown"
// mismatch), which matters more here than perfect accuracy beyond a
// small number anyone would actually want to skim in a dropdown.
// The full Notifications screen is the place for everything else.
const DROPDOWN_LIMIT = 5;

export default function NotificationBell() {
  const { auth } = useAuth();
  const token = auth?.token;
  const navigation = useNavigation();

  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState([]);

  const refresh = useCallback(async () => {
    if (!token) {
      return;
    }

    try {
      const data = await getNotifications({ unread: true, limit: DROPDOWN_LIMIT }, token);
      setUnread(data);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refresh();
      }
    });

    return () => subscription.remove();
  }, [refresh]);

  useEffect(() => {
    const interval = setInterval(refresh, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [refresh]);

  // Only unread notifications ever show here, so pressing one always
  // both marks it read and drops it out of view - no separate
  // "seen"/"read" distinction to track in this dropdown at all.
  function handlePressNotification(notification) {
    setOpen(false);
    setUnread((prev) => prev.filter((n) => n.id !== notification.id));

    markNotificationRead(notification.id, token).catch((err) => {
      console.error('Failed to mark notification read:', err);
    });

    const destination = getNotificationDestination(notification);
    if (destination) {
      navigation.navigate(destination.screen, destination.params);
    }
  }

  async function handleMarkAllRead() {
    if (unread.length === 0) {
      return;
    }

    setUnread([]);

    try {
      await markAllNotificationsRead(token);
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  }

  function handleSeeAll() {
    setOpen(false);
    navigation.navigate('Notifications');
  }

  return (
    <View>
      <Pressable style={styles.iconButton} onPress={() => setOpen(true)} hitSlop={8}>
        <MaterialIcons
          name={unread.length > 0 ? 'notifications-active' : 'notifications-none'}
          size={20}
          color="#0f172a"
        />

        {unread.length > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unread.length}</Text>
          </View>
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <Pressable style={styles.backdropTap} onPress={() => setOpen(false)} />

          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <Text style={styles.panelTitle}>Notifications</Text>

              <Pressable onPress={handleMarkAllRead} hitSlop={6}>
                <Text style={styles.markAllText}>Mark all read</Text>
              </Pressable>
            </View>

            {unread.length === 0 ? (
              <Text style={styles.emptyText}>You&apos;re all caught up.</Text>
            ) : (
              <FlatList
                data={unread}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <NotificationRow
                    notification={item}
                    onPress={() => handlePressNotification(item)}
                  />
                )}
                scrollEnabled={false}
              />
            )}

            <Pressable style={styles.seeAllRow} onPress={handleSeeAll}>
              <Text style={styles.seeAllText}>See all</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#c62828',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },

  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },

  backdrop: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  backdropTap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },

  panel: {
    position: 'absolute',
    top: 64,
    right: 20,
    width: 300,
    maxWidth: '85%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },

  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  panelTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },

  markAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563eb',
  },

  emptyText: {
    textAlign: 'center',
    color: '#94a3b8',
    paddingVertical: 20,
    fontSize: 13,
  },

  seeAllRow: {
    paddingVertical: 10,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    marginTop: 4,
  },

  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
});
