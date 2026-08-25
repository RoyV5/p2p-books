import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';

import BarcodeScanner from '../../components/BarcodeScanner';
import BookList from '../../components/BookList';
import ManualIsbnEntryModal from '../../components/ManualIsbnEntryModal';

import {
  getMyShelf,
  addBook,
  deleteBook,
} from '../../api/shelf';

import { useAuth } from '../../context/AuthContext';

export default function ShelfScreen({ route }) {
  const { auth } = useAuth();
  const token = auth?.token;
  const [books, setBooks] = useState([]);

  // ISBNs collected during the current scanning session
  const [scannedIsbns, setScannedIsbns] = useState([]);

  const [isScanning, setIsScanning] = useState(!!route?.params?.autoScan);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ISBNs whose backend requests are currently in progress
  const [processingIsbns, setProcessingIsbns] = useState([]);

  // Whether the manual-ISBN-entry modal is open, and what (if
  // anything) it should be prefilled with - a previously-failed
  // ISBN when reopened via "Log manually"/"Try Again", blank for a
  // fresh entry.
  const [manualEntryVisible, setManualEntryVisible] = useState(false);
  const [manualEntryPrefill, setManualEntryPrefill] = useState('');

  function openManualEntry(prefill = '') {
    setManualEntryPrefill(prefill);
    setManualEntryVisible(true);
  }

  // Confirmation feedback for an add, shared by both entry methods:
  // BarcodeScanner reads this (as `externalStatus`) to flash its own
  // pill/frame regardless of whether the add came from the camera or
  // a manual submission, and the plain (non-scanning) list reads it
  // directly for the same confirmation when the camera isn't even
  // open. `signal` (not just `status`) changes on every call so a
  // repeat of the same status still re-triggers the flash.
  const [additionStatus, setAdditionStatus] = useState(null);
  const additionStatusTimeoutRef = useRef(null);

  function flashAdditionStatus(status) {
    if (additionStatusTimeoutRef.current) {
      clearTimeout(additionStatusTimeoutRef.current);
    }

    setAdditionStatus({ status, signal: Date.now() });

    additionStatusTimeoutRef.current = setTimeout(() => {
      setAdditionStatus(null);
    }, 2000);
  }

  useEffect(() => {
    return () => {
      if (additionStatusTimeoutRef.current) {
        clearTimeout(additionStatusTimeoutRef.current);
      }
    };
  }, []);

  // Home's "Scan" shortcut navigates here with autoScan - only honor
  // it once per navigation, same one-shot idea as BookList's
  // initialIsbn, so re-focusing this screen later doesn't yank the
  // user back into the camera.
  const autoScanHandled = useRef(!!route?.params?.autoScan);

  useEffect(() => {
    if (route?.params?.autoScan && !autoScanHandled.current) {
      autoScanHandled.current = true;
      setScannedIsbns([]);
      setIsScanning(true);
    }
  }, [route?.params?.autoScan]);

  const loadShelf = useCallback(async () => {
    setError(null);

    try {
      const shelf = await getMyShelf(token);
      setBooks(shelf);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Could not load your shelf'
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadShelf();
  }, [loadShelf]);

  /*
   * Called by BarcodeScanner.
   *
   * IMPORTANT:
   * This must return synchronously because BarcodeScanner
   * immediately uses the return value to determine whether
   * the scan was new or a duplicate.
   */
  function handleScan(isbn) {
    const alreadyScanned = scannedIsbns.includes(isbn);

    if (alreadyScanned) {
      flashAdditionStatus('duplicate');
      return false;
    }

    setScannedIsbns((previous) => [
      ...previous,
      isbn,
    ]);

    // Optimistic - recognized as new in this session, not yet
    // confirmed by the server. Mirrors the camera flow's existing
    // (slightly optimistic) timing rather than introducing a second,
    // inconsistent "wait for the real result" behavior just for
    // manual entries.
    flashAdditionStatus('added');

    // Do NOT await this.
    // The request runs independently while scanning continues.
    processBook(isbn);

    return true;
  }

  /*
   * Handles a manually-typed ISBN, from either the "Can't scan?"
   * button (barcode unreadable by the camera) or the "Log
   * manually" option on a BOOK_NOT_FOUND alert (barcode read
   * fine, but resolved to something no provider recognizes —
   * this lets the person retype it in case of a misread).
   *
   * Reuses handleScan so a manual entry is tracked in the batch
   * counter and deduplicated within the session exactly like a
   * camera scan would be.
   */
  function handleManualSubmit(isbn) {
    setManualEntryVisible(false);

    const added = handleScan(isbn);

    if (!added) {
      Alert.alert(
        'Already scanned',
        'You already added this ISBN in this session.'
      );
    }
  }

  async function processBook(isbn) {
    setProcessingIsbns((previous) => [
      ...previous,
      isbn,
    ]);

    try {
      const book = await addBook(isbn, token);

      setBooks((previousBooks) => {
        const alreadyExists = previousBooks.some(
          (existingBook) => existingBook.isbn === book.isbn
        );

        if (alreadyExists) {
          return previousBooks;
        }

        // GET /shelf orders most-recently-added first (ub.created_at
        // DESC) - prepend here to match, rather than appending and
        // leaving a freshly-added book looking like the oldest thing
        // on the shelf until the next full reload re-sorts it.
        return [book, ...previousBooks];
      });
    } catch (err) {
      handleAddBookError(err, isbn);
    } finally {
      setProcessingIsbns((previous) =>
        previous.filter((item) => item !== isbn)
      );
    }
  }

  /*
   * Scanning happens full-screen, over the camera view, so a
   * banner elsewhere on ShelfScreen would go unnoticed until the
   * user finishes scanning and backs out — often long after the
   * failure happened, disconnected from which scan caused it.
   * An immediate Alert surfaces the failure right when and where
   * it occurred instead.
   */
  function handleAddBookError(err, isbn) {
    setScannedIsbns(prev =>
      prev.filter(scannedIsbn => scannedIsbn !== isbn)
    );
    const status = err.response?.status;
    const code = err.response?.data?.code;
    

    if (status === 409) {
      Alert.alert(
        'Already on your shelf',
        'This book is already in your library.'
      );
      return;
    }

    if (code === 'BOOK_NOT_FOUND') {
      Alert.alert(
        'Book not found',
        `We couldn't find a book with ISBN ${isbn} in our ` +
        'sources. Want to log it in manually?',
        [
          {
            text: 'Log manually',
            onPress: () => openManualEntry(isbn),
          },
          { text: 'Dismiss', style: 'cancel' },
        ]
      );
      return;
    }

    // Reopens the entry form instead of blindly resubmitting the same
    // ISBN - a failure here is often a mistyped digit, and silently
    // retrying the exact same (possibly wrong) value would just fail
    // the same way again. Prefilled with what was typed so it's an
    // edit, not a full retype.
    Alert.alert(
      'Could not add book',
      err.response?.data?.error ||
      `Something went wrong adding ${isbn}.`,
      [
        { text: 'Try Again', onPress: () => openManualEntry(isbn) },
        { text: 'Dismiss', style: 'cancel' },
      ]
    );
  }

  /*
   * The user has finished scanning.
   *
   * The requests already fired by processBook() continue
   * running independently. We only close the scanner and
   * clear the temporary scanning-session list.
   */
  function handleFinishScanning() {
    setIsScanning(false);
    setScannedIsbns([]);
  }

  // Errors are intentionally left to propagate — the delete action
  // now lives inside BookDetailModal, which shows the error via
  // Alert.alert the same way its other actions do, instead of the
  // page-level `error` banner (easy to miss once the modal is open).
  async function handleDeleteBook(isbn) {
    await deleteBook(isbn, token);

    setBooks((previousBooks) =>
      previousBooks.filter((book) => book.isbn !== isbn)
    );
  }

  return (
    <>
      {isScanning ? (
        <BarcodeScanner
          onScan={handleScan}
          onClose={handleFinishScanning}
          onManualEntry={() => openManualEntry()}
          totalScanned={scannedIsbns.length}
          externalStatus={additionStatus}
        />
      ) : loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
          <Text>Loading your shelf...</Text>
        </View>
      ) : (
        <View style={styles.container}>
          {error && (
            <Text style={styles.error}>
              {error}
            </Text>
          )}

          {/* The camera has its own confirmation overlay - this is
              the same feedback for the case where a manual add
              (e.g. via "Try Again"/"Log manually") happens with the
              camera already closed, so it doesn't go unconfirmed. */}
          {additionStatus && (
            <View
              style={[
                styles.statusBanner,
                additionStatus.status === 'duplicate' && styles.statusBannerDuplicate
              ]}
            >
              <Text style={styles.statusBannerText}>
                {additionStatus.status === 'added'
                  ? 'Added!'
                  : 'Already in your library'}
              </Text>
            </View>
          )}

          <BookList
            books={books}
            processingIsbns={processingIsbns}
            onDelete={handleDeleteBook}
            isOwnShelf
            onBookChanged={loadShelf}
            initialIsbn={route?.params?.openIsbn}
          />

          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => {
              setScannedIsbns([]);
              setIsScanning(true);
            }}
          >
            <Text style={styles.scanButtonText}>
              Scan Books
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ManualIsbnEntryModal
        visible={manualEntryVisible}
        onSubmit={handleManualSubmit}
        onCancel={() => setManualEntryVisible(false)}
        initialValue={manualEntryPrefill}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20,
    paddingBottom: 20,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 15,
  },

  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },

  scanButton: {
    backgroundColor: '#222',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 10,
  },

  scanButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },

  error: {
    color: 'red',
    paddingHorizontal: 20,
    marginBottom: 10,
  },

  statusBanner: {
    backgroundColor: '#28a745',
    marginHorizontal: 20,
    marginBottom: 12,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },

  statusBannerDuplicate: {
    backgroundColor: '#d9534f',
  },

  statusBannerText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
});