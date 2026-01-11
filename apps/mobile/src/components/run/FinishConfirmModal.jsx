import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { useAppTheme } from '../../utils/theme';

/**
 * Confirmation modal for finishing a run
 */
export default function FinishConfirmModal({
  visible,
  onCancel,
  onConfirm,
  duration,
  distance,
}) {
  const { colors } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: colors.surface }]}>
          {/* Icon */}
          <View style={[styles.iconContainer, { backgroundColor: colors.orangeLight }]}>
            <AlertTriangle size={32} color={colors.orange} />
          </View>

          {/* Title */}
          <Text style={[styles.title, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
            End this run?
          </Text>

          {/* Summary preview */}
          <View style={[styles.summaryBox, { backgroundColor: colors.background }]}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
                Duration
              </Text>
              <Text style={[styles.summaryValue, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
                {duration}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.secondary, fontFamily: 'Montserrat_500Medium' }]}>
                Distance
              </Text>
              <Text style={[styles.summaryValue, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
                {distance} km
              </Text>
            </View>
          </View>

          {/* Buttons */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.button, styles.cancelButton, { borderColor: colors.border }]}
              onPress={onCancel}
              activeOpacity={0.7}
            >
              <Text style={[styles.cancelText, { color: colors.primary, fontFamily: 'Montserrat_600SemiBold' }]}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.confirmButton, { backgroundColor: '#FF3B30' }]}
              onPress={onConfirm}
              activeOpacity={0.7}
            >
              <Text style={[styles.confirmText, { fontFamily: 'Montserrat_600SemiBold' }]}>
                End Run
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    marginBottom: 16,
  },
  summaryBox: {
    width: '100%',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
  },
  summaryValue: {
    fontSize: 16,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelText: {
    fontSize: 16,
  },
  confirmButton: {},
  confirmText: {
    color: '#FFFFF',
    fontSize: 16,
  },
});
