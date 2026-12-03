import React, { useState, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import { StatusBadge, PriorityBadge } from '../../components/Badges'
import { COLORS } from '../../utils/theme'

const MyComplaintsScreen = ({ navigation }) => {
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchMine = async () => {
    setLoading(true)
    try {
      const res = await api.get('/citizen/complaints')
      setComplaints(res.data?.complaints || [])
    } catch (e) {
      console.warn(e)
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchMine()
    }, [])
  )

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>My Filed Grievances</Text>
          <Text style={styles.sub}>{complaints.length} Total Submissions</Text>
        </View>
        <TouchableOpacity
          style={styles.newBtn}
          onPress={() => navigation.navigate('SubmitComplaint')}
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={styles.newBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={complaints}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14 }}
          onRefresh={fetchMine}
          refreshing={loading}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ color: COLORS.textMuted, fontSize: 13 }}>
                No complaints filed yet.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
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
                {item.category_name} • SLA {item.sla_target_hours}h • {new Date(item.created_at).toLocaleDateString()}
              </Text>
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
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 17, fontWeight: '900', color: COLORS.text },
  sub: { fontSize: 11, color: COLORS.textMuted },
  newBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  newBtnText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { padding: 30, alignItems: 'center' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  id: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  meta: { fontSize: 11, color: COLORS.textMuted },
})

export default MyComplaintsScreen
