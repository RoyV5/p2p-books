import { StyleSheet, Text, View } from 'react-native';

import { AVAILABILITY_META, getBookAvailability } from '../api/availability';

/*
 * Small status pill for a book's loan availability, meant to sit in a
 * card's text area alongside the title/authors — not overlaid on the
 * cover image, where it's easy to miss and covers up the art.
 */
export default function AvailabilityBadge({ book, requested = false }) {
    const meta = AVAILABILITY_META[getBookAvailability(book)];
    const label = requested ? 'Requested' : meta.label;
    const backgroundColor = requested ? '#eee' : meta.backgroundColor;
    const color = requested ? '#666' : meta.color;

    return (
        <View style={[styles.badge, { backgroundColor }]}>
            <Text style={[styles.badgeText, { color }]}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        alignSelf: 'flex-start',
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: 20,
        marginTop: 6
    },

    badgeText: {
        fontSize: 12,
        fontWeight: '600'
    }
});
