import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

const STATUS_DISPLAY_MS = 2000;

export default function BarcodeScanner({
  onScan,
  onClose,
  onManualEntry,
  totalScanned,
  // { status: 'added' | 'duplicate', signal } - bumped by the caller
  // (a new `signal` each time, e.g. Date.now()) whenever a manually
  // typed ISBN resolves, so it gets the exact same confirmation pill
  // a camera scan does instead of silently succeeding off-screen
  // behind this view.
  externalStatus,
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const isLockedRef = useRef(false);
  const [scanStatus, setScanStatus] = useState('ready'); // 'ready' | 'added' | 'duplicate'
  const statusTimeoutRef = useRef(null);

  function flashStatus(status) {
    if (statusTimeoutRef.current) {
      clearTimeout(statusTimeoutRef.current);
    }

    setScanStatus(status);

    statusTimeoutRef.current = setTimeout(() => {
      setScanStatus('ready');
    }, STATUS_DISPLAY_MS);
  }

  useEffect(() => {
    if (!externalStatus) {
      return;
    }

    flashStatus(externalStatus.status);
    // Only the signal identifies a *new* event - status alone would
    // also fire this for every unrelated re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalStatus?.signal]);

  useEffect(() => {
    return () => {
      if (statusTimeoutRef.current) {
        clearTimeout(statusTimeoutRef.current);
      }
    };
  }, []);

  if (!permission) return <View style={styles.container} />;

  if (!permission.granted) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.permissionText}>We need camera access to scan ISBNs.</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleBarcodeScanned = ({ data }) => {
    if (isLockedRef.current) return;

    isLockedRef.current = true;

    // The status pill is driven by `externalStatus` too (see above) -
    // onScan (ShelfScreen's handleScan) already flashes it, so this
    // just needs to keep the camera's own re-scan lock, unrelated to
    // that visual feedback.
    onScan(data);

    setTimeout(() => {
      isLockedRef.current = false;
    }, STATUS_DISPLAY_MS);
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['ean13'] }}
        onBarcodeScanned={handleBarcodeScanned}
      />

      {/* Top Header Controls */}
      <View style={styles.topBar}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Added: {totalScanned}</Text>
        </View>
        <TouchableOpacity style={styles.doneButton} onPress={onClose}>
          <Text style={styles.doneButtonText}>Done</Text>
        </TouchableOpacity>
      </View>

      {/* Dead-Center Viewfinder */}
      <View style={styles.viewfinderContainer} pointerEvents="none">
        <View
          style={[
            styles.viewfinderFrame,
            scanStatus === 'added' && styles.viewfinderSuccess,
            scanStatus === 'duplicate' && styles.viewfinderDuplicate,
          ]}
        />
      </View>

      {/* Bottom Floating Controls */}
      <View style={styles.bottomOverlay}>
        <Text
          style={[
            styles.pillBase,
            styles.statusPill,
            scanStatus === 'duplicate' && styles.duplicateOverlayText,
            scanStatus === 'added' && styles.successOverlayText,
          ]}
        >
          {scanStatus === 'duplicate' && 'Book already in list'}
          {scanStatus === 'added' && 'Added! Next book...'}
          {scanStatus === 'ready' && 'Align barcode inside frame'}
        </Text>

        <TouchableOpacity style={styles.manualEntryCard} onPress={onManualEntry}>
          <Text style={[styles.pillBase, styles.manualEntryText]}>
            Can&apos;t scan? Add Manually
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  permissionText: { fontSize: 16, textAlign: 'center', marginBottom: 20, color: '#333' },
  button: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  /* Top Navigation */
  topBar: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  badge: {
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  badgeText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  doneButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
  },
  doneButtonText: { color: '#000', fontSize: 14, fontWeight: '700' },

  /* Dead-Center Viewfinder */
  viewfinderContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  viewfinderFrame: {
    width: 270,
    height: 160,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  viewfinderSuccess: {
    borderColor: '#28a745',
    backgroundColor: 'rgba(40, 167, 69, 0.15)',
  },
  viewfinderDuplicate: {
    borderColor: '#d9534f',
    backgroundColor: 'rgba(217, 83, 79, 0.15)',
  },

  /* Bottom Controls & Uniform Pill Styling */
  bottomOverlay: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 10,
  },
  pillBase: {
    width: 250,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    overflow: 'hidden',
  },
  statusPill: {
    color: '#fff',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 10,
  },
  duplicateOverlayText: {
    backgroundColor: 'rgba(217, 83, 79, 0.95)',
    borderColor: 'rgba(217, 83, 79, 1)',
  },
  successOverlayText: {
    backgroundColor: 'rgba(40, 167, 69, 0.95)',
    borderColor: 'rgba(40, 167, 69, 1)',
  },

  manualEntryCard: {
    alignItems: 'center',
  },
  manualEntryText: {
    color: '#e0e0e0',
    backgroundColor: 'rgba(40, 40, 40, 0.85)',
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
});