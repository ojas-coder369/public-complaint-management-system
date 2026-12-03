import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import api from '../../services/api'
import LeafletMapWebView from '../../components/LeafletMapWebView'
import { COLORS } from '../../utils/theme'

const PublicMapScreen = ({ navigation }) => {
  const [pins, setPins] = useState([])
  const [cities, setCities] = useState([])
  const [selectedCity, setSelectedCity] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [center, setCenter] = useState([22.7196, 75.8577])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/cities')
      .then((res) => setCities(res.data?.cities || []))
      .catch(() => {})
  }, [])

  const fetchPins = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (selectedCity) params.append('city_id', selectedCity)
      if (selectedStatus) params.append('status', selectedStatus)

      const res = await api.get(`/complaints/public-map?${params.toString()}`)
      setPins(res.data?.pins || [])

      if (selectedCity) {
        const cityObj = cities.find((c) => c.id === Number(selectedCity))
        if (cityObj) {
          setCenter([cityObj.latitude, cityObj.longitude])
        }
      }
    } catch (err) {
      console.warn(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPins()
  }, [selectedCity, selectedStatus])

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="map" size={20} color={COLORS.primary} />
          <View>
            <Text style={styles.title}>Civic GIS Grievance Map</Text>
            <Text style={styles.sub}>{pins.length} OpenStreetMap Pins Loaded</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={fetchPins}>
          <Ionicons name="refresh" size={18} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* City Filter Bar */}
      <View style={styles.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 14 }}>
            <TouchableOpacity
              style={[styles.pill, selectedCity === '' && styles.pillActive]}
              onPress={() => setSelectedCity('')}
            >
              <Text style={[styles.pillText, selectedCity === '' && styles.pillTextActive]}>
                All Cities
              </Text>
            </TouchableOpacity>
            {cities.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.pill, String(selectedCity) === String(c.id) && styles.pillActive]}
                onPress={() => setSelectedCity(String(c.id))}
              >
                <Text
                  style={[
                    styles.pillText,
                    String(selectedCity) === String(c.id) && styles.pillTextActive,
                  ]}
                >
                  {c.name.replace(' Municipal Corporation', '').replace(' Municipal Council', '')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Priority Legend */}
      <View style={styles.legendRow}>
        <LegendDot color="#ef4444" label="Critical" />
        <LegendDot color="#f59e0b" label="In Progress" />
        <LegendDot color="#0284c7" label="Assigned" />
        <LegendDot color="#10b981" label="Resolved" />
      </View>

      <View style={styles.mapWrap}>
        {loading ? (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={{ fontSize: 12, color: COLORS.textMuted, marginTop: 8 }}>
              Loading OpenStreetMap GIS Tiles...
            </Text>
          </View>
        ) : (
          <LeafletMapWebView
            mode="feed"
            pins={pins}
            center={center}
            zoom={12}
            height={480}
            onSelectPin={(id) => navigation.navigate('ComplaintDetail', { id })}
          />
        )}
      </View>
    </SafeAreaView>
  )
}

const LegendDot = ({ color, label }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} />
    <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.textMuted }}>{label}</Text>
  </View>
)

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  sub: { fontSize: 11, color: COLORS.textMuted },
  refreshBtn: {
    backgroundColor: COLORS.primaryLight,
    padding: 8,
    borderRadius: 10,
  },
  filterWrap: { paddingVertical: 10, backgroundColor: '#ffffff' },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#f8fafc',
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  pillTextActive: { color: '#ffffff' },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  mapWrap: { flex: 1, padding: 12 },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
  },
})

export default PublicMapScreen
