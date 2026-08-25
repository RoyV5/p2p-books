import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

import { formatRelativeTime } from '../utils/time';
import { getNotificationMessage } from '../utils/notifications';

export default function NotificationRow({ notification, onPress, onDelete }) {
  return (
    <Pressable
      style={[styles.row, notification.isRead ? styles.read : styles.unread]}
      onPress={onPress}
    >
      <View style={styles.textColumn}>
        <Text
          style={[styles.message, !notification.isRead && styles.unreadMessage]}
          numberOfLines={2}
        >
          {getNotificationMessage(notification)}
        </Text>

        <Text style={styles.time}>{formatRelativeTime(notification.createdAt)}</Text>
      </View>

      {onDelete && (
        <Pressable
          onPress={onDelete}
          hitSlop={8}
          style={styles.deleteButton}
        >
          <MaterialIcons name="close" size={16} color="#94a3b8" />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 6,
  },

  unread: {
    backgroundColor: '#fff',
  },

  read: {
    backgroundColor: '#eef0f3',
  },

  textColumn: {
    flex: 1,
    paddingRight: 8,
  },

  message: {
    fontSize: 14,
    color: '#555',
  },

  unreadMessage: {
    color: '#0f172a',
    fontWeight: '600',
  },

  time: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
  },

  deleteButton: {
    padding: 2,
  },
});
