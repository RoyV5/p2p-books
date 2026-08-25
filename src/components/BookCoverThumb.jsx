import { Image, Pressable, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export default function BookCoverThumb({ book, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.wrapper} hitSlop={4}>
      {book.coverUrl ? (
        <Image source={{ uri: book.coverUrl }} style={styles.image} />
      ) : (
        <View style={styles.placeholder}>
          <MaterialIcons name="menu-book" size={20} color="#94a3b8" />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: 56,
    height: 82,
    marginRight: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    overflow: 'hidden',
  },

  image: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
