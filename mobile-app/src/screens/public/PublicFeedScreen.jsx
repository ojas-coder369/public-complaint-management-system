import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { StatusBadge, PriorityBadge } from '../../components/Badges'
import { COLORS } from '../../utils/theme'

const PublicFeedScreen = ({ navigation }) => {
  const { isAuthenticated, user } = useAuth()
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const fetchFeed = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('per_page', '25')
      if (statusFilter) params.append('status', statusFilter)
      if (search.trim()) params.append('search', search.trim())

      const res = await api.get(`/complaints/public?${params.toString()}`)
      setComplaints(res.data?.complaints || [])
    } catch (err) {
      console.warn(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFeed()
  }, [statusFilter])

  const handleSupport = async (id) => {
    if (!isAuthenticated || user?.role !== 'citizen') {
      Alert.alert('Citizen Login Required', 'Please sign in as a citizen to upvote community complaints.')
      return
    }
    try {
      const res = await api.post(`/complaints/${id}/support`)
      setComplaints((prev) =>
        prev.map((c) => (c.id === id ? { ...c, support_count: res.data.support_count } : c))
      )
    } catch (err) {
      Alert.alert('Note', err.response?.data?.error || 'Could not support complaint.')
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Public Transparency Feed</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by ID, title, landmark..."
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={fetchFeed}
            returnKeyType="search"
          />
        </View>
        <View style={styles.filterRow}>
          {[
            { label: 'All', val: '' },
            { label: 'Submitted', val: 'submitted' },
            { label: 'In Progress', val: 'in_progress' },
            { label: 'Resolved', val: 'resolved' },
          ].map((f) => (
            <TouchableOpacity
              key={f.label}
              style={[styles.filterPill, statusFilter === f.val && styles.filterPillActive]}
              onPress={() => setStatusFilter(f.val)}
            >
              <Text
                style={[styles.filterText, statusFilter === f.val && styles.filterTextActive]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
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
          onRefresh={fetchFeed}
          refreshing={loading}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('ComplaintDetail', { id: item.id })}
            >
              <View style={styles.cardTop}>
                <Text style={styles.compNum}>{item.complaint_number}</Text>
                <View style={{ flexDirection: 'row', gap: 5 }}>
                  <PriorityBadge priority={item.priority} />
                  <StatusBadge status={item.status} />
                </View>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardDesc} numberOfLines={2}>
                {item.description}
              </Text>
              <View style={styles.cardFooter}>
                <Text style={styles.metaText} numberOfLines={1}>
                  🏙 {item.city_name?.split(' ')[0]} • 📍 {item.landmark || item.category_name}
                </Text>
                <TouchableOpacity
                  style={styles.upvoteBtn}
                  onPress={() => handleSupport(item.id)}
                >
                  <Ionicons name="thumbs-up" size={13} color={COLORS.primary} />
                  <Text style={styles.upvoteText}>{item.support_count || 0}</Text>
                </TouchableOpacity>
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
  },
  title: { fontSize: 17, fontWeight: '900', color: COLORS.text, marginBottom: 10 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  searchInput: { flex: 1, paddingVertical: 8, paddingHorizontal: 8, fontSize: 13 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  filterTextActive: { color: '#ffffff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  compNum: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  cardDesc: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17, marginBottom: 8 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
  },
  metaText: { fontSize: 11, color: COLORS.textMuted, flex: 1, marginRight: 8 },
  upvoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  upvoteText: { fontSize: 12, fontWeight: '800', color: COLORS.primaryDark },
})

export default PublicFeedScreen
