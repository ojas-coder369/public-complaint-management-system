import React, { useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { StatCard, StatusBadge, PriorityBadge } from '../../components/Badges'
import { COLORS } from '../../utils/theme'

const StaffQueueScreen = ({ navigation }) => {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [complaints, setComplaints] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [overdueOnly, setOverdueOnly] = useState(false)
  const [loading, setLoading] = useState(true)

  const loadQueue = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter) params.append('status', statusFilter)
      if (overdueOnly) params.append('overdue', 'true')

      const [dashRes, qRes] = await Promise.all([
        api.get('/staff/dashboard'),
        api.get(`/staff/complaints?${params.toString()}`),
      ])
      setStats(dashRes.data?.stats || null)
      setComplaints(qRes.data?.complaints || [])
    } catch (e) {
      console.warn(e)
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadQueue()
    }, [statusFilter, overdueOnly])
  )

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={{ flex: 1, marginRight: 10 }}>
          <Text style={styles.title}>Field Staff Work Queue</Text>
          <Text style={styles.sub} numberOfLines={2}>
            {user?.department_name || 'Municipal Dept'} • {user?.city_name}
          </Text>
        </View>
        <View style={styles.overdueToggle}>
          <Text style={styles.overdueLabel}>Overdue</Text>
          <Switch
            value={overdueOnly}
            onValueChange={setOverdueOnly}
            trackColor={{ true: '#fca5a5', false: '#cbd5e1' }}
            thumbColor={overdueOnly ? COLORS.danger : '#f8fafc'}
          />
        </View>
      </View>

      {stats ? (
        <View style={styles.statsRow}>
          <StatCard title="Assigned" value={stats.total_assigned || 0} icon="briefcase" color={COLORS.primary} bg={COLORS.primaryLight} />
          <StatCard title="In Progress" value={stats.in_progress || 0} icon="construct" color={COLORS.warning} bg={COLORS.warningLight} />
          <StatCard title="Overdue SLA" value={stats.overdue || 0} icon="alert-circle" color={COLORS.danger} bg={COLORS.dangerLight} />
        </View>
      ) : null}

      <View style={styles.filterRow}>
        {[
          { label: 'All', val: '' },
          { label: 'Assigned', val: 'assigned' },
          { label: 'In Progress', val: 'in_progress' },
          { label: 'Resolved', val: 'resolved' },
        ].map((f) => (
          <TouchableOpacity
            key={f.label}
            style={[styles.pill, statusFilter === f.val && styles.pillActive]}
            onPress={() => setStatusFilter(f.val)}
          >
            <Text style={[styles.pillText, statusFilter === f.val && styles.pillTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={complaints}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
          onRefresh={loadQueue}
          refreshing={loading}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, item.is_overdue && item.status !== 'resolved' && styles.overdueCard]}
              onPress={() => navigation.navigate('ComplaintDetail', { id: item.id })}
            >
              <View style={styles.topRow}>
                <Text style={styles.id}>{item.complaint_number}</Text>
                <View style={{ flexDirection: 'row', gap: 5 }}>
                  <PriorityBadge priority={item.priority} />
                  <StatusBadge status={item.status} />
                </View>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.meta}>
                📍 {item.landmark || item.address || 'Site GPS Available'}
              </Text>
              <View style={styles.cardFoot}>
                <Text style={[styles.slaText, item.is_overdue && { color: COLORS.danger, fontWeight: '800' }]}>
                  {item.is_overdue ? '⚠ OVERDUE SLA' : `⏱ ${item.sla_target_hours}h SLA Target`}
                </Text>
                <View style={styles.actionPill}>
                  <Text style={styles.actionPillText}>Inspect / Resolve →</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  sub: { fontSize: 11, color: COLORS.textMuted },
  overdueToggle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  overdueLabel: { fontSize: 11, fontWeight: '800', color: COLORS.danger },
  statsRow: { flexDirection: 'row', gap: 8, padding: 14, paddingBottom: 6 },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingVertical: 8 },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#ffffff',
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  pillTextActive: { color: '#ffffff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  overdueCard: { borderLeftWidth: 4, borderLeftColor: COLORS.danger },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  id: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  meta: { fontSize: 11, color: COLORS.textMuted, marginBottom: 8 },
  cardFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
  },
  slaText: { fontSize: 11, color: COLORS.textMuted },
  actionPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  actionPillText: { fontSize: 11, fontWeight: '800', color: COLORS.primaryDark },
})

export default StaffQueueScreen
