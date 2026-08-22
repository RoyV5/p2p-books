import { useEffect, useState } from 'react';
import {
    Alert,
    Dimensions,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    View
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

import {
    AVAILABILITY,
    AVAILABILITY_META,
    getBookAvailability
} from '../api/availability';
import { requestLoan } from '../api/loans';
import { updateLendable } from '../api/shelf';
import { useAuth } from '../context/AuthContext';

const DESCRIPTION_PREVIEW_LENGTH = 150;

// `card` only has a maxHeight (an auto-sized box clamped after the
// fact), not an explicit height - so a `flex: 1` ScrollView has no
// definite space to grow into and collapses to 0. Compute a real
// pixel cap instead so the ScrollView has something concrete to bound
// itself to and can actually become internally scrollable.
const CARD_MAX_HEIGHT = Dimensions.get('window').height * 0.85;
const CARD_CHROME_HEIGHT = 44; // card's own paddingTop + paddingBottom

/*
 * isOwnShelf: true when this book is on the current user's own
 * shelf — Request doesn't make sense there, so it's replaced with
 * a simple "on your shelf" note instead of an availability badge.
 *
 * owner: the other user's public info, when this book is being
 * viewed on someone else's shelf. Not needed (and not passed) for
 * the owner's own shelf.
 */
export default function BookDetailModal({
    book,
    visible,
    isOwnShelf = false,
    owner,
    onClose,
    onBookChanged,
    onDelete
}) {
    const { auth } = useAuth();
    const token = auth?.token;
    const navigation = useNavigation();

    const [descriptionExpanded, setDescriptionExpanded] = useState(false);
    const [isLendable, setIsLendable] = useState(book?.isLendable);
    const [lendableError, setLendableError] = useState(null);

    // The modal stays mounted between books (only `book`/`visible` change),
    // so reset per-book local state whenever a different book is shown.
    useEffect(() => {
        setDescriptionExpanded(false);
        setIsLendable(book?.isLendable);
        setLendableError(null);
    }, [book?.isbn, book?.isLendable]);

    if (!book) {
        return null;
    }

    const alreadyRequested = !isOwnShelf && book.myRequestStatus === 'pending';
    const availability = getBookAvailability(book);
    const meta = AVAILABILITY_META[availability];
    const isOutOnLoan = availability === AVAILABILITY.BORROWED;
    const canRequest =
        !isOwnShelf && !alreadyRequested && availability === AVAILABILITY.AVAILABLE;

    const description = book.description || '';
    const isLongDescription = description.length > DESCRIPTION_PREVIEW_LENGTH;
    const displayedDescription =
        isLongDescription && !descriptionExpanded
            ? `${description.slice(0, DESCRIPTION_PREVIEW_LENGTH).trimEnd()}…`
            : description;

    function handleRequest() {
        Alert.alert(
            'Request to borrow?',
            `Ask ${owner.displayName} if you can borrow "${book.title}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Request', onPress: submitRequest }
            ]
        );
    }

    async function submitRequest() {
        try {
            await requestLoan(book.isbn, owner.id, token);
            Alert.alert(
                'Request sent',
                `Your request for "${book.title}" has been sent.`
            );
            onBookChanged?.();
            onClose();
        } catch (err) {
            Alert.alert(
                'Could not send request',
                err.response?.data?.error || 'Something went wrong'
            );
        }
    }

    function handleOwnerPress() {
        onClose();
        navigation.navigate('UserProfile', { userId: owner.id });
    }

    function handleDelete() {
        Alert.alert(
            'Remove this book?',
            `Remove "${book.title}" from your shelf? This can't be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: submitDelete }
            ]
        );
    }

    async function submitDelete() {
        try {
            await onDelete(book.isbn);
            Alert.alert(
                'Book removed',
                `"${book.title}" was removed from your shelf.`
            );
            onClose();
        } catch (err) {
            Alert.alert(
                'Could not remove book',
                err.response?.data?.error || 'Something went wrong'
            );
        }
    }

    async function handleToggleLendable(newValue) {
        setIsLendable(newValue);
        setLendableError(null);

        try {
            await updateLendable(book.isbn, newValue, token);
            onBookChanged?.();
        } catch (err) {
            setIsLendable(!newValue);
            setLendableError(
                err.response?.data?.error || 'Could not update'
            );
        }
    }

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.backdrop}>
                {/* Sits behind the card - taps on the card itself never reach this */}
                <Pressable style={styles.backdropTap} onPress={onClose} />

                <View style={styles.card}>
                    <Pressable
                        style={styles.closeButton}
                        onPress={onClose}
                        hitSlop={10}
                    >
                        <Text style={styles.closeButtonText}>✕</Text>
                    </Pressable>

                    <ScrollView
                        style={styles.scroll}
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.headerRow}>
                            {book.coverUrl ? (
                                <Image
                                    source={{ uri: book.coverUrl }}
                                    style={styles.cover}
                                />
                            ) : (
                                <View style={styles.noCover}>
                                    <Text style={styles.noCoverText}>
                                        No cover
                                    </Text>
                                </View>
                            )}

                            <View style={styles.headerText}>
                                <Text style={styles.title}>{book.title}</Text>

                                <Text style={styles.authors}>
                                    {book.authors?.join(', ') || 'Unknown author'}
                                </Text>

                                {owner && (
                                    <Pressable onPress={handleOwnerPress} hitSlop={4}>
                                        <Text style={styles.ownerText}>
                                            Owned by {owner.displayName} (@{owner.handle})
                                        </Text>
                                    </Pressable>
                                )}
                            </View>
                        </View>

                        <View style={styles.metaSection}>
                            <MetaRow label="ISBN" value={book.isbn} />
                            <MetaRow label="Publisher" value={book.publisher} />
                            <MetaRow
                                label="Published"
                                value={book.publishedYear ? String(book.publishedYear) : null}
                            />
                            <MetaRow
                                label="Pages"
                                value={book.pageCount ? String(book.pageCount) : null}
                            />
                            <MetaRow label="Language" value={book.language} />
                        </View>

                        {description ? (
                            <View style={styles.descriptionSection}>
                                <Text style={styles.description}>
                                    {displayedDescription}
                                </Text>

                                {isLongDescription && (
                                    <Pressable
                                        onPress={() =>
                                            setDescriptionExpanded((expanded) => !expanded)
                                        }
                                        hitSlop={6}
                                    >
                                        <Text style={styles.seeMoreText}>
                                            {descriptionExpanded ? 'See less' : 'See more...'}
                                        </Text>
                                    </Pressable>
                                )}
                            </View>
                        ) : null}

                        <View style={styles.actionSection}>
                            {isOwnShelf ? (
                                <View style={styles.ownShelfCard}>
                                    <View style={styles.shelfRow}>
                                        <View style={styles.shelfRowMain}>
                                            <Text style={styles.shelfRowLabel}>
                                                Available for lending
                                            </Text>

                                            {lendableError && (
                                                <Text style={styles.lendableError}>
                                                    {lendableError}
                                                </Text>
                                            )}

                                            {isOutOnLoan && (
                                                <Text style={styles.lendableLockedNote}>
                                                    Locked while this book is on loan
                                                </Text>
                                            )}
                                        </View>

                                        <Switch
                                            value={isLendable}
                                            onValueChange={handleToggleLendable}
                                            disabled={isOutOnLoan}
                                        />
                                    </View>

                                    {onDelete && (
                                        <Pressable
                                            style={({ pressed }) => [
                                                styles.shelfRow,
                                                styles.shelfRowDivider,
                                                pressed && !isOutOnLoan && styles.deleteRowPressed
                                            ]}
                                            onPress={handleDelete}
                                            disabled={isOutOnLoan}
                                        >
                                            <Text
                                                style={[
                                                    styles.deleteRowLabel,
                                                    isOutOnLoan && styles.deleteRowLabelDisabled
                                                ]}
                                            >
                                                Remove from shelf
                                            </Text>
                                        </Pressable>
                                    )}
                                </View>
                            ) : (
                                <>
                                    <View
                                        style={[
                                            styles.badge,
                                            {
                                                backgroundColor: alreadyRequested
                                                    ? '#eee'
                                                    : meta.backgroundColor
                                            }
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.badgeText,
                                                { color: alreadyRequested ? '#666' : meta.color }
                                            ]}
                                        >
                                            {alreadyRequested ? 'Requested' : meta.label}
                                        </Text>
                                    </View>

                                    {/* Any reason Request isn't available (already
                                        requested, borrowed, not for loaning) is already
                                        named by the badge above - a disabled button
                                        repeating the same label would just say it twice. */}
                                    {canRequest && (
                                        <Pressable
                                            style={styles.requestButton}
                                            onPress={handleRequest}
                                        >
                                            <Text style={styles.requestButtonText}>
                                                Request
                                            </Text>
                                        </Pressable>
                                    )}
                                </>
                            )}
                        </View>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

function MetaRow({ label, value }) {
    if (!value) {
        return null;
    }

    return (
        <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>{label}</Text>
            <Text style={styles.metaValue}>{value}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20
    },

    // Fills the backdrop behind the card. The card is a later sibling
    // rendered on top of it, so taps landing on the card never reach
    // this - no need for a tap-swallowing wrapper around the card.
    backdropTap: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0
    },

    card: {
        width: '100%',
        maxWidth: 420,
        maxHeight: CARD_MAX_HEIGHT,
        backgroundColor: '#fff',
        borderRadius: 16,
        paddingTop: 20,
        paddingHorizontal: 20,
        paddingBottom: 24,
        overflow: 'hidden'
    },

    scroll: {
        maxHeight: CARD_MAX_HEIGHT - CARD_CHROME_HEIGHT
    },

    closeButton: {
        position: 'absolute',
        top: 12,
        right: 12,
        zIndex: 1,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center'
    },

    closeButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333'
    },

    scrollContent: {
        paddingTop: 12
    },

    headerRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        width: '100%'
    },

    cover: {
        width: 96,
        height: 138,
        borderRadius: 6,
        marginRight: 16,
        borderWidth: 1,
        borderColor: '#cbd5e1'
    },

    noCover: {
        width: 96,
        height: 138,
        borderRadius: 6,
        marginRight: 16,
        backgroundColor: '#eee',
        borderWidth: 1,
        borderColor: '#cbd5e1',
        justifyContent: 'center',
        alignItems: 'center'
    },

    noCoverText: {
        color: '#999'
    },

    headerText: {
        flex: 1,
        paddingTop: 2
    },

    title: {
        fontSize: 20,
        fontWeight: '700',
        marginBottom: 4
    },

    authors: {
        fontSize: 15,
        color: '#555',
        marginBottom: 4
    },

    ownerText: {
        fontSize: 13,
        color: '#888',
        marginBottom: 8
    },

    metaSection: {
        width: '100%',
        marginTop: 12,
        marginBottom: 8
    },

    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 6,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0'
    },

    metaLabel: {
        fontSize: 13,
        color: '#888'
    },

    metaValue: {
        fontSize: 13,
        color: '#222',
        fontWeight: '500',
        maxWidth: '65%',
        textAlign: 'right'
    },

    descriptionSection: {
        width: '100%',
        marginTop: 12
    },

    description: {
        fontSize: 14,
        color: '#444',
        lineHeight: 20
    },

    seeMoreText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#0f172a',
        marginTop: 6
    },

    actionSection: {
        width: '100%',
        alignItems: 'center',
        marginTop: 20
    },

    badge: {
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 20,
        marginBottom: 12
    },

    badgeText: {
        fontSize: 13,
        fontWeight: '600'
    },

    requestButton: {
        backgroundColor: '#222',
        borderRadius: 8,
        paddingVertical: 13,
        alignItems: 'center',
        width: '100%'
    },

    requestButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    },

    // Two self-contained rows (lending toggle, remove) in one bordered
    // card, rather than stacking both inside a single padded block -
    // each row owns its own hit area and vertical rhythm instead of
    // fighting the other for space inside shared padding.
    ownShelfCard: {
        width: '100%',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 12,
        overflow: 'hidden'
    },

    shelfRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16
    },

    shelfRowDivider: {
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0'
    },

    shelfRowMain: {
        flex: 1,
        paddingRight: 12
    },

    shelfRowLabel: {
        fontSize: 14,
        color: '#333',
        fontWeight: '500'
    },

    lendableError: {
        fontSize: 12,
        color: '#c62828',
        marginTop: 6
    },

    lendableLockedNote: {
        fontSize: 12,
        color: '#888',
        marginTop: 6
    },

    deleteRowLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#dc2626'
    },

    deleteRowLabelDisabled: {
        color: '#999'
    },

    deleteRowPressed: {
        backgroundColor: '#fef2f2'
    }
});