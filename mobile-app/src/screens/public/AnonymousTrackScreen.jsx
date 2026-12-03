import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import { StatusBadge, PriorityBadge } from '../../components/Badges'
import { COLORS } from '../../utils/theme'

const AnonymousTrackScreen = ({ navigation, route }) => {
  const [complaintNumber, setComplaintNumber] = useState(route?.params?.prefillNumber || '')
  const [trackingToken, setTrackingToken] = useState(route?.params?.prefillToken || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const handleTrack = async (numOverride, tokOverride) => {
    const num = (numOverride ?? complaintNumber).trim()
    const tok = (tokOverride ?? trackingToken).trim()
    if (!num || !tok) {
      setError('Both Complaint Number and Secret Token are required.')
      return
    }
    setError(null)
    setResult(null)
    setLoading(true)
    try {
      const res = await api.post('/complaints/anonymous-track', {
        complaint_number: num,
        tracking_token: tok,
      })
      setResult(res.data?.complaint || null)
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid complaint ID or secret token.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (route?.params?.prefillNumber && route?.params?.prefillToken) {
      handleTrack(route.params.prefillNumber, route.params.prefillToken)
    }
  }, [route?.params?.prefillNumber])

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Anonymous Secret Token Tracker</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.sub}>
            Enter your Complaint ID and 32-character cryptographic token issued at submission.
          </Text>

          {error ? (
            <View style={styles.errBox}>
              <Text style={styles.errText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Complaint Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. CMP-2026-000004"
            autoCapitalize="characters"
            value={complaintNumber}
            onChangeText={setComplaintNumber}
          />

          <Text style={styles.label}>32-Character Secret Token</Text>
          <TextInput
            style={styles.input}
            placeholder="Paste secret tracking token..."
            autoCapitalize="none"
            value={trackingToken}
            onChangeText={setTrackingToken}
          />

          <TouchableOpacity
            style={styles.trackBtn}
            onPress={() => handleTrack()}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.trackBtnText}>Verify Salted Hash & Track</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.demoBtn}
            onPress={() => {
              setComplaintNumber('CMP-2026-000004')
              setTrackingToken('DEMO-ANON-TOKEN-2026')
              setError(null)
            }}
          >
            <Text style={styles.demoBtnText}>
              ⚡ Autofill Sample Anonymous Case (CMP-2026-000004)
            </Text>
          </TouchableOpacity>
        </View>

        {result ? (
          <View style={styles.resultCard}>
            <View style={styles.resTop}>
              <Text style={styles.resId}>{result.complaint_number}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <PriorityBadge priority={result.priority} />
                <StatusBadge status={result.status} />
              </View>
            </View>
            <Text style={styles.resTitle}>{result.title}</Text>
            <Text style={styles.resMeta}>
              {result.city_name} • {result.category_name} • SLA {result.sla_target_hours}h
            </Text>
            <Text style={styles.resDesc}>{result.description}</Text>

            {result.resolution_remarks ? (
              <View style={styles.resRemarks}>
                <Text style={{ fontWeight: '800', color: '#047857', fontSize: 12 }}>
                  Resolution Remarks:
                </Text>
                <Text style={{ color: '#065f46', fontSize: 12, marginTop: 2 }}>
                  {result.resolution_remarks}
                </Text>
              </View>
            ) : null}

            <Text style={styles.tlHeading}>Status History Stepper</Text>
            {(result.status_history || []).map((h, i) => (
              <View key={h.id || i} style={styles.tlItem}>
                <View style={styles.tlDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.tlStatus}>{(h.to_status || '').toUpperCase()}</Text>
                  {h.remarks ? <Text style={styles.tlRemarks}>{h.remarks}</Text> : null}
                  <Text style={styles.tlTime}>
                    {h.created_at ? new Date(h.created_at).toLocaleString() : ''}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  scroll: { padding: 16 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  sub: { fontSize: 12, color: COLORS.textMuted, marginBottom: 14, lineHeight: 17 },
  errBox: { backgroundColor: COLORS.dangerLight, padding: 10, borderRadius: 8, marginBottom: 12 },
  errText: { color: '#b91c1c', fontSize: 12, fontWeight: '700' },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 11,
    fontSize: 13,
    backgroundColor: '#f8fafc',
    marginBottom: 12,
  },
  trackBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: 10,
  },
  trackBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  demoBtn: { alignItems: 'center', paddingVertical: 6 },
  demoBtnText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  resultCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  resTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  resId: { fontSize: 13, fontWeight: '900', color: COLORS.primary },
  resTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  resMeta: { fontSize: 11, color: COLORS.textMuted, marginBottom: 8 },
  resDesc: { fontSize: 13, color: COLORS.text, lineHeight: 19, marginBottom: 12 },
  resRemarks: {
    backgroundColor: COLORS.successLight,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  tlHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  tlItem: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  tlDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary, marginTop: 4 },
  tlStatus: { fontSize: 12, fontWeight: '800', color: COLORS.text },
  tlRemarks: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  tlTime: { fontSize: 10, color: COLORS.textMuted, marginTop: 2 },
})

export default AnonymousTrackScreen
