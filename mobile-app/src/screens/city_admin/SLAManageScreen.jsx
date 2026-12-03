import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { COLORS } from '../../utils/theme'

const PRIORITY_CARDS = [
  { key: 'critical', title: 'CRITICAL PRIORITY', sub: 'Emergency Hazard', color: '#ef4444' },
  { key: 'high', title: 'HIGH PRIORITY', sub: 'Severe Disruption', color: '#f59e0b' },
  { key: 'medium', title: 'MEDIUM PRIORITY', sub: 'Standard Grievance', color: '#0284c7' },
  { key: 'low', title: 'LOW PRIORITY', sub: 'General Maintenance', color: '#10b981' },
]

const SLAManageScreen = ({ navigation }) => {
  const { user } = useAuth()
  const [policyForm, setPolicyForm] = useState({
    critical: { target: '12', esc: '8' },
    high: { target: '24', esc: '18' },
    medium: { target: '72', esc: '48' },
    low: { target: '120', esc: '96' },
  })
  const [escalations, setEscalations] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState(null)

  const loadPolicies = async () => {
    setLoading(true)
    try {
      const [slaRes, escRes] = await Promise.all([
        api.get('/admin/city/sla-policies'),
        api.get('/admin/city/escalations'),
      ])
      setEscalations(escRes.data?.escalations || [])
      const updated = { ...policyForm }
      ;(slaRes.data?.sla_policies || []).forEach((p) => {
        const k = (p.priority || '').toLowerCase()
        if (updated[k]) {
          updated[k] = {
            target: String(p.target_resolution_hours),
            esc: String(p.escalation_threshold_hours),
          }
        }
      })
      setPolicyForm(updated)
    } catch (e) {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPolicies()
  }, [])

  const handleSave = async (priorityKey) => {
    setSavingKey(priorityKey)
    try {
      const cfg = policyForm[priorityKey]
      await api.post('/admin/city/sla-policies', {
        priority: priorityKey,
        target_resolution_hours: parseInt(cfg.target, 10) || 24,
        escalation_threshold_hours: parseInt(cfg.esc, 10) || 18,
      })
      Alert.alert('Policy Saved', `${priorityKey.toUpperCase()} SLA updated successfully!`)
      loadPolicies()
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Could not save SLA policy.')
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
            <Ionicons name="arrow-back" size={22} color={COLORS.text} />
          </TouchableOpacity>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>SLA Policy Matrix Configuration</Text>
          <Text style={styles.sub}>{user?.city_name} • Statutory Redressal Limits</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {PRIORITY_CARDS.map((card) => (
            <View key={card.key} style={[styles.policyCard, { borderLeftColor: card.color }]}>
              <View style={styles.policyTop}>
                <View>
                  <Text style={[styles.policyBadge, { color: card.color }]}>{card.title}</Text>
                  <Text style={styles.policySub}>{card.sub}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.saveBtn, { backgroundColor: card.color }]}
                  onPress={() => handleSave(card.key)}
                  disabled={savingKey === card.key}
                >
                  <Text style={styles.saveBtnText}>
                    {savingKey === card.key ? 'Saving...' : 'Save Policy'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.inputRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Target Hours</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    value={policyForm[card.key].target}
                    onChangeText={(val) =>
                      setPolicyForm((prev) => ({
                        ...prev,
                        [card.key]: { ...prev[card.key], target: val },
                      }))
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Escalation Threshold (h)</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="number-pad"
                    value={policyForm[card.key].esc}
                    onChangeText={(val) =>
                      setPolicyForm((prev) => ({
                        ...prev,
                        [card.key]: { ...prev[card.key], esc: val },
                      }))
                    }
                  />
                </View>
              </View>
            </View>
          ))}

          <Text style={styles.escHeading}>
            Automatic Escalation Audit Log ({escalations.length})
          </Text>
          {escalations.length === 0 ? (
            <Text style={{ fontSize: 12, color: COLORS.textMuted }}>
              No SLA escalation events recorded yet.
            </Text>
          ) : (
            escalations.slice(0, 10).map((e) => (
              <View key={e.id} style={styles.escCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={styles.escLevel}>Level {e.level} Escalation</Text>
                  <Text style={styles.escDate}>
                    {new Date(e.created_at).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.escReason}>{e.reason}</Text>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  sub: { fontSize: 11, color: COLORS.textMuted },
  scroll: { padding: 14, paddingBottom: 30 },
  policyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 5,
    marginBottom: 12,
  },
  policyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  policyBadge: { fontSize: 12, fontWeight: '900' },
  policySub: { fontSize: 11, color: COLORS.textMuted },
  saveBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  saveBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
  inputRow: { flexDirection: 'row', gap: 10 },
  inputLabel: { fontSize: 11, color: COLORS.textMuted, marginBottom: 4, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 9,
    fontSize: 14,
    fontWeight: '700',
    backgroundColor: '#f8fafc',
  },
  escHeading: { fontSize: 14, fontWeight: '900', color: COLORS.text, marginTop: 8, marginBottom: 10 },
  escCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
    marginBottom: 8,
  },
  escLevel: { fontSize: 12, fontWeight: '800', color: COLORS.danger },
  escDate: { fontSize: 11, color: COLORS.textMuted },
  escReason: { fontSize: 12, color: COLORS.text, marginTop: 3 },
})

export default SLAManageScreen
