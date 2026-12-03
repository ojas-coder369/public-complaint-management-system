import React, { useState, useCallback } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import { StatCard } from '../../components/Badges'
import { COLORS } from '../../utils/theme'

const SuperAdminDashboardScreen = () => {
  const [data, setData] = useState(null)
  const [auditLogs, setAuditLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeSection, setActiveSection] = useState('cities') // 'cities' | 'audit'

  // Onboard City Modal
  const [showCityModal, setShowCityModal] = useState(false)
  const [cityName, setCityName] = useState('')
  const [cityState, setCityState] = useState('Haryana')
  const [cityLat, setCityLat] = useState('28.8955')
  const [cityLng, setCityLng] = useState('76.6066')
  const [savingCity, setSavingCity] = useState(false)

  const loadSuper = async () => {
    setLoading(true)
    try {
      const [dashRes, auditRes] = await Promise.all([
        api.get('/admin/super/dashboard'),
        api.get('/admin/super/audit-logs?per_page=20'),
      ])
      setData(dashRes.data)
      setAuditLogs(auditRes.data?.audit_logs || [])
    } catch (e) {
      console.warn(e)
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadSuper()
    }, [])
  )

  const handleOnboardCity = async () => {
    if (!cityName.trim() || !cityState.trim()) {
      Alert.alert('Required', 'City name and state are required.')
      return
    }
    const slug = cityName
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '')

    setSavingCity(true)
    try {
      await api.post('/cities', {
        name: cityName.trim(),
        slug,
        state: cityState.trim(),
        latitude: parseFloat(cityLat) || 28.6139,
        longitude: parseFloat(cityLng) || 77.209,
        boundary_radius_km: 25.0,
      })
      setShowCityModal(false)
      setCityName('')
      Alert.alert('Onboarded!', 'New municipality created with 5 default civic departments & SLA policies.')
      loadSuper()
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Could not onboard city.')
    } finally {
      setSavingCity(false)
    }
  }

  if (loading || !data) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    )
  }

  const stats = data.stats || {}

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>National Super Admin Console</Text>
          <Text style={styles.sub}>Multi-Tenant Governance & Audit Trail</Text>
        </View>
        <TouchableOpacity
          style={styles.onboardBtn}
          onPress={() => setShowCityModal(true)}
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={styles.onboardText}>1-Click City</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.statsGrid}>
          <StatCard style={{ minWidth: '46%' }} title="Active Cities" value={stats.active_cities || 0} icon="business" color={COLORS.primary} bg={COLORS.primaryLight} />
          <StatCard style={{ minWidth: '46%' }} title="Total Citizens" value={stats.total_citizens || 0} icon="people" color={COLORS.purple} bg={COLORS.purpleLight} />
          <StatCard style={{ minWidth: '46%' }} title="All Complaints" value={stats.total_complaints || 0} icon="documents" color={COLORS.warning} bg={COLORS.warningLight} />
          <StatCard style={{ minWidth: '46%' }} title="Resolution Rate" value={`${stats.global_resolution_rate || 0}%`} icon="trending-up" color={COLORS.success} bg={COLORS.successLight} />
        </View>

        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, activeSection === 'cities' && styles.tabActive]}
            onPress={() => setActiveSection('cities')}
          >
            <Text style={[styles.tabText, activeSection === 'cities' && styles.tabTextActive]}>
              Onboarded Municipalities ({(data.city_comparison || []).length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeSection === 'audit' && styles.tabActive]}
            onPress={() => setActiveSection('audit')}
          >
            <Text style={[styles.tabText, activeSection === 'audit' && styles.tabTextActive]}>
              Audit Logs ({auditLogs.length})
            </Text>
          </TouchableOpacity>
        </View>

        {activeSection === 'cities' ? (
          (data.city_comparison || []).map((c) => (
            <View key={c.id} style={styles.cityCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={styles.cityName}>{c.name}</Text>
                <View
                  style={[
                    styles.statusChip,
                    { backgroundColor: c.is_active ? COLORS.successLight : '#e2e8f0' },
                  ]}
                >
                  <Text style={{ fontSize: 10, fontWeight: '800', color: c.is_active ? '#047857' : COLORS.textMuted }}>
                    {c.is_active ? 'ACTIVE' : 'INACTIVE'}
                  </Text>
                </View>
              </View>
              <Text style={styles.citySub}>
                {c.state} • {c.departments_count} Depts • Resolution Rate: {c.resolution_rate}%
              </Text>
              <Text style={styles.citySub}>
                Cases: {c.total_complaints} | Resolved: {c.resolved_complaints} | Overdue: {c.overdue_complaints}
              </Text>
            </View>
          ))
        ) : (
          auditLogs.map((log) => (
            <View key={log.id} style={styles.auditCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.auditAction}>{log.action.toUpperCase()}</Text>
                <Text style={styles.auditTime}>
                  {new Date(log.created_at).toLocaleString()}
                </Text>
              </View>
              <Text style={styles.auditMeta}>
                {log.entity_type} #{log.entity_id} • User ID {log.user_id || 'System'}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      {/* 1-Click Municipality Onboard Modal */}
      <Modal visible={showCityModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>1-Click Municipality Onboarding</Text>
            <Text style={styles.modalSub}>
              Automatically seeds 5 municipal departments & statutory SLA policies.
            </Text>

            <Text style={styles.label}>City / Corporation Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Hisar Municipal Corporation"
              value={cityName}
              onChangeText={setCityName}
            />

            <Text style={styles.label}>State *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Haryana"
              value={cityState}
              onChangeText={setCityState}
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Center Latitude</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={cityLat}
                  onChangeText={setCityLat}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Center Longitude</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={cityLng}
                  onChangeText={setCityLng}
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowCityModal(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleOnboardCity}
                disabled={savingCity}
              >
                <Text style={styles.confirmText}>
                  {savingCity ? 'Provisioning...' : 'Onboard City'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  sub: { fontSize: 11, color: COLORS.textMuted },
  onboardBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  onboardText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  scroll: { padding: 14, paddingBottom: 30 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: COLORS.secondary, borderColor: COLORS.secondary },
  tabText: { fontSize: 11, fontWeight: '800', color: COLORS.textMuted },
  tabTextActive: { color: '#ffffff' },
  cityCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  cityName: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  statusChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  citySub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  auditCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  auditAction: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  auditTime: { fontSize: 10, color: COLORS.textMuted },
  auditMeta: { fontSize: 11, color: COLORS.textMuted, marginTop: 3 },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#ffffff', borderRadius: 18, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  modalSub: { fontSize: 12, color: COLORS.textMuted, marginBottom: 14, marginTop: 2 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    backgroundColor: '#f8fafc',
    marginBottom: 10,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  cancelText: { color: COLORS.textMuted, fontWeight: '700' },
  confirmBtn: {
    flex: 1.4,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  confirmText: { color: '#ffffff', fontWeight: '800' },
})

export default SuperAdminDashboardScreen
