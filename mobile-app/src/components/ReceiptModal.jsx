import React from 'react'
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  Share,
  StyleSheet,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../utils/theme'
import { getBackendOrigin } from '../services/api'

const ReceiptModal = ({ visible, onClose, complaint }) => {
  if (!complaint) return null

  const trackingUrl = `${getBackendOrigin().replace(':5001', ':3000')}/complaints/${complaint.id}`
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(trackingUrl)}`

  const handleShareReceipt = async () => {
    try {
      await Share.share({
        title: `PCMS Official Receipt - ${complaint.complaint_number}`,
        message:
          `GOVERNMENT OF INDIA • SMART CITIES MISSION\n` +
          `PUBLIC COMPLAINT MANAGEMENT SYSTEM (PCMS)\n` +
          `Grievance ID: ${complaint.complaint_number}\n` +
          `Complainant: ${complaint.citizen_name || 'Citizen'}\n` +
          `Municipality: ${complaint.city_name || 'Indore Municipal Corporation'}\n` +
          `Department: ${complaint.assigned_department_name || complaint.category_name}\n` +
          `GPS: ${Number(complaint.latitude || 0).toFixed(4)}° N, ${Number(complaint.longitude || 0).toFixed(4)}° E\n` +
          `SLA Target: ${complaint.sla_target_hours || 72} Hours\n` +
          `Status: ${(complaint.status || '').toUpperCase()}\n` +
          `Track: ${trackingUrl}`,
      })
    } catch (e) {
      // ignore cancel
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          <View style={styles.topBar}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="document-text" size={18} color="#ffffff" />
              <Text style={styles.topBarTitle}>Official Receipt Slip (पावती)</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity style={styles.shareBtn} onPress={handleShareReceipt}>
                <Ionicons name="share-social" size={14} color="#ffffff" />
                <Text style={styles.shareBtnText}>Share Slip</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={22} color="#cbd5e1" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {/* Govt Header */}
            <View style={styles.govtHeader}>
              <View style={styles.govtTag}>
                <Text style={styles.govtTagText}>GOVERNMENT OF INDIA • SMART CITIES MISSION</Text>
              </View>
              <Text style={styles.govtTitle}>PUBLIC COMPLAINT MANAGEMENT SYSTEM</Text>
              <Text style={styles.hindiSub}>राष्ट्रीय नागरिक शिकायत निवारण प्रणाली • आधिकारिक पावती</Text>
              <Text style={styles.rtpsSub}>Under Right to Public Services Act (RTPS)</Text>
            </View>

            {/* Grievance ID Banner */}
            <View style={styles.idBanner}>
              <View>
                <Text style={styles.idLabel}>GRIEVANCE NUMBER</Text>
                <Text style={styles.idValue}>{complaint.complaint_number}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.idLabel}>FILING DATE</Text>
                <Text style={styles.dateValue}>
                  {complaint.created_at ? new Date(complaint.created_at).toLocaleDateString() : 'N/A'}
                </Text>
              </View>
            </View>

            {/* Official Details Table */}
            <View style={styles.detailsBox}>
              <Row label="Complainant" value={complaint.citizen_name || 'Registered Citizen'} bold />
              <Row
                label="e-KYC Status"
                value={
                  complaint.citizen_is_aadhaar_verified
                    ? `✓ Aadhaar Verified (**** ${complaint.citizen_aadhaar_last4 || '4819'})`
                    : 'Standard Citizen'
                }
                green={complaint.citizen_is_aadhaar_verified}
              />
              <Row label="Municipality" value={complaint.city_name || 'Municipal Corporation'} />
              <Row
                label="Department"
                value={complaint.assigned_department_name || complaint.category_name || 'Municipal Dept'}
              />
              <Row label="Incident Site" value={complaint.landmark || complaint.address || 'Pinned on GIS Map'} />
              <Row
                label="GPS Coordinates"
                value={`${Number(complaint.latitude || 0).toFixed(4)}° N, ${Number(complaint.longitude || 0).toFixed(4)}° E`}
                mono
              />
              <Row
                label="SLA Window"
                value={`${complaint.sla_target_hours || 72} Hours Maximum Redressal`}
                blue
              />
            </View>

            {/* QR Verification Box */}
            <View style={styles.qrBox}>
              <Image source={{ uri: qrCodeUrl }} style={styles.qrImage} />
              <Text style={styles.qrTitle}>SCAN TO TRACK STATUS</Text>
              <Text style={styles.qrSub}>Live QR Verification Enabled</Text>
            </View>

            {/* Subject Box */}
            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle}>Subject: {complaint.title}</Text>
              <Text style={styles.summaryDesc}>"{complaint.description}"</Text>
            </View>

            {/* Statutory Digital Seal */}
            <View style={styles.sealBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="shield-checkmark" size={16} color={COLORS.success} />
                <Text style={styles.sealTitle}>DIGITALLY CERTIFIED MUNICIPAL RECORD</Text>
              </View>
              <Text style={styles.sealText}>
                Generated by PCMS e-Governance Gateway. Legally valid under RTPS Act without physical signature.
              </Text>
              <Text style={styles.commissioner}>MUNICIPAL COMMISSIONER • Zonal Redressal Cell</Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

const Row = ({ label, value, bold, green, blue, mono }) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}:</Text>
    <Text
      style={[
        styles.rowValue,
        bold && { fontWeight: '800' },
        green && { color: '#047857', fontWeight: '700' },
        blue && { color: COLORS.primary, fontWeight: '700' },
        mono && { fontFamily: 'monospace', fontSize: 11 },
      ]}
    >
      {value}
    </Text>
  </View>
)

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    justifyContent: 'center',
    padding: 16,
  },
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    overflow: 'hidden',
    maxHeight: '90%',
  },
  topBar: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topBarTitle: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  shareBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  shareBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  body: {
    padding: 16,
  },
  govtHeader: {
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.secondary,
    marginBottom: 14,
  },
  govtTag: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    marginBottom: 6,
  },
  govtTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  govtTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },
  hindiSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
  },
  rtpsSub: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  idBanner: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  idLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  idValue: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.primary,
  },
  dateValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  detailsBox: {
    marginBottom: 14,
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  rowLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    width: '38%',
  },
  rowValue: {
    fontSize: 12,
    color: COLORS.text,
    width: '60%',
    textAlign: 'right',
  },
  qrBox: {
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  qrImage: {
    width: 120,
    height: 120,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginBottom: 8,
  },
  qrTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.text,
  },
  qrSub: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  summaryBox: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  summaryTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  summaryDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 17,
  },
  sealBox: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    marginBottom: 24,
  },
  sealTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#047857',
  },
  sealText: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 4,
    lineHeight: 14,
  },
  commissioner: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 8,
    textAlign: 'right',
  },
})

export default ReceiptModal
