import React from 'react'
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../utils/theme'
import { StatusBadge } from './Badges'

const DuplicateModal = ({
  visible,
  duplicates = [],
  onSupportExisting,
  onProceedAnyway,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.iconWrap}>
              <Ionicons name="warning" size={22} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Similar Existing Complaints Nearby</Text>
              <Text style={styles.subtitle}>
                {duplicates.length} active grievance(s) detected within 1km via Haversine GIS scan. Upvote an existing issue to prevent duplicates!
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {duplicates.map((dup) => (
              <View key={dup.id} style={styles.dupCard}>
                <View style={styles.dupTop}>
                  <Text style={styles.dupId}>{dup.complaint_number}</Text>
                  <StatusBadge status={dup.status} />
                  <View style={styles.distBadge}>
                    <Text style={styles.distText}>~{dup.distance_meters}m away</Text>
                  </View>
                </View>
                <Text style={styles.dupTitle}>{dup.title}</Text>
                {dup.landmark ? (
                  <Text style={styles.dupMeta}>📍 {dup.landmark}</Text>
                ) : null}
                <Text style={styles.dupMeta}>
                  👍 {dup.support_count || 0} supporters • {new Date(dup.created_at).toLocaleDateString()}
                </Text>

                <TouchableOpacity
                  style={styles.supportBtn}
                  onPress={() => onSupportExisting(dup.id)}
                >
                  <Ionicons name="thumbs-up" size={15} color="#ffffff" />
                  <Text style={styles.supportBtnText}>Support This Existing Issue</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.backBtn} onPress={onClose}>
              <Text style={styles.backBtnText}>Back to Form</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.proceedBtn} onPress={onProceedAnyway}>
              <Text style={styles.proceedBtnText}>Issue is Different → Submit</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '84%',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#fffbeb',
    borderBottomWidth: 1,
    borderBottomColor: '#fde68a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: 10,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.warning,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: '#78350f',
    marginTop: 2,
    lineHeight: 16,
  },
  closeBtn: {
    padding: 4,
  },
  list: {
    padding: 16,
  },
  dupCard: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  dupTop: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  dupId: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  distBadge: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  distText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  dupTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  dupMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginBottom: 3,
  },
  supportBtn: {
    marginTop: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  supportBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  backBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  backBtnText: {
    color: COLORS.textMuted,
    fontWeight: '700',
    fontSize: 13,
  },
  proceedBtn: {
    flex: 1.5,
    backgroundColor: COLORS.secondary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  proceedBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
})

export default DuplicateModal
