import React, { useState, useCallback } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { StatCard, StatusBadge, PriorityBadge } from '../../components/Badges'
import { COLORS } from '../../utils/theme'

const CityAdminDashboardScreen = ({ navigation }) => {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [checkingSla, setCheckingSla] = useState(false)

  const loadCityAdmin = async () => {
    setLoading(true)
    try {
      const [dashRes, compRes] = await Promise.all([
        api.get('/admin/city/dashboard'),
        api.get('/admin/city/complaints'),
      ])
      setData(dashRes.data)
      setComplaints((compRes.data?.complaints || []).slice(0, 15))
    } catch (e) {
      console.warn(e)
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadCityAdmin()
    }, [])
  )

  const handleRunSlaCheck = async () => {
    setCheckingSla(true)
    try {
      const res = await api.post('/admin/city/run-sla-check')
      Alert.alert('SLA Audit Complete', res.data?.message || 'SLA check executed.')
      loadCityAdmin()
    } catch (err) {
      Alert.alert('Error', 'Could not trigger SLA check.')
    } finally {
      setCheckingSla(false)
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
  const city = data.city || {}

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{city.name || 'Municipal Dashboard'}</Text>
          <Text style={styles.sub}>
            Commissioner: {user?.full_name} • Helpline: {city.helpline_number || '181'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.slaCheckBtn}
          onPress={handleRunSlaCheck}
          disabled={checkingSla}
        >
          <Ionicons name="play" size={13} color="#ffffff" />
          <Text style={styles.slaCheckText}>
            {checkingSla ? 'Checking...' : 'Run SLA Check'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.statsGrid}>
          <StatCard style={{ minWidth: '46%' }} title="Total Grievances" value={stats.total_complaints || 0} icon="layers" color={COLORS.primary} bg={COLORS.primaryLight} />
          <StatCard style={{ minWidth: '46%' }} title="Pending Assign" value={stats.pending || 0} icon="time" color={COLORS.warning} bg={COLORS.warningLight} />
          <StatCard style={{ minWidth: '46%' }} title="Resolved" value={stats.resolved || 0} icon="checkmark-done" color={COLORS.success} bg={COLORS.successLight} />
          <StatCard style={{ minWidth: '46%' }} title="Overdue SLA" value={stats.overdue || 0} icon="warning" color={COLORS.danger} bg={COLORS.dangerLight} />
        </View>

        <TouchableOpacity
          style={styles.slaBannerBtn}
          onPress={() => navigation.navigate('SLAManage')}
        >
          <Ionicons name="settings" size={18} color="#ffffff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.slaBannerTitle}>Configure SLA Policy Matrix</Text>
            <Text style={styles.slaBannerSub}>
              Adjust Critical (12h), High (24h), Medium (72h), Low (120h) targets & Escalation Audit
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#ffffff" />
        </TouchableOpacity>

        {/* Department Breakdown */}
        <Text style={styles.sectionTitle}>Department Workload Breakdown</Text>
        {(data.department_stats || []).map((d) => (
          <View key={d.id} style={styles.deptRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.deptName}>{d.name} ({d.code})</Text>
              <Text style={styles.deptSub}>{d.staff_count} Engineers Assigned</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.deptMetric}>
                {d.resolved_complaints}/{d.total_complaints} Resolved
              </Text>
              {d.overdue_complaints > 0 ? (
                <Text style={{ fontSize: 11, color: COLORS.danger, fontWeight: '700' }}>
                  {d.overdue_complaints} Overdue
                </Text>
              ) : null}
            </View>
          </View>
        ))}

        {/* Incoming Complaints List */}
        <Text style={[styles.sectionTitle, { marginTop: 14 }]}>
          City Complaints (Tap to Assign Dept/Staff)
        </Text>
        {complaints.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={styles.compCard}
            onPress={() => navigation.navigate('ComplaintDetail', { id: c.id })}
          >
            <View style={styles.topRow}>
              <Text style={styles.compId}>{c.complaint_number}</Text>
              <View style={{ flexDirection: 'row', gap: 5 }}>
                <PriorityBadge priority={c.priority} />
                <StatusBadge status={c.status} />
              </View>
            </View>
            <Text style={styles.compTitle}>{c.title}</Text>
            <Text style={styles.compMeta}>
              Dept: {c.assigned_department_name || 'Unassigned'} • Tap to Dispatch →
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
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
    gap: 10,
  },
  title: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  sub: { fontSize: 11, color: COLORS.textMuted },
  slaCheckBtn: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  slaCheckText: { color: '#ffffff', fontWeight: '800', fontSize: 11 },
  scroll: { padding: 14, paddingBottom: 30 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  slaBannerBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  slaBannerTitle: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  slaBannerSub: { color: '#cbd5e1', fontSize: 11, marginTop: 2 },
  sectionTitle: { fontSize: 14, fontWeight: '900', color: COLORS.text, marginBottom: 10 },
  deptRow: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  deptName: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  deptSub: { fontSize: 11, color: COLORS.textMuted },
  deptMetric: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  compCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  compId: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  compTitle: { fontSize: 13, fontWeight: '800', color: COLORS.text, marginBottom: 3 },
  compMeta: { fontSize: 11, color: COLORS.textMuted },
})

export default CityAdminDashboardScreen
