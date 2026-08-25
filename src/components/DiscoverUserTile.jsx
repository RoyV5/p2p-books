import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

export default function DiscoverUserTile({ user, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.wrapper} hitSlop={4}>
      {user.profilePictureUrl ? (
        <Image source={{ uri: user.profilePictureUrl }} style={styles.avatar} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarPlaceholderText}>
            {user.displayName?.charAt(0)?.toUpperCase() || '?'}
          </Text>
        </View>
      )}

      <Text style={styles.name} numberOfLines={1}>
        {user.displayName}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: 68,
    alignItems: 'center',
    marginRight: 12,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginBottom: 5,
  },

  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },

  avatarPlaceholderText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#475569',
  },

  name: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },
});
