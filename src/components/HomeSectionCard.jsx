import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

// Compact dashboard card used by the Home screen's Discover, My Books,
// and Recent activity widgets: preview content plus a trailing
// "View all"-style link into the full screen. Title/subtitle live
// outside the card (rendered by the screen), not in here.
export default function HomeSectionCard({ children, footerLabel, onFooterPress }) {
  return (
    <View style={styles.card}>
      {children}

      {footerLabel && (
        <Pressable style={styles.footer} onPress={onFooterPress} hitSlop={8}>
          <Text style={styles.footerText}>{footerLabel}</Text>
          <MaterialIcons name="chevron-right" size={16} color="#0f172a" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
    marginBottom: 20,
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 8,
  },

  footerText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
});
