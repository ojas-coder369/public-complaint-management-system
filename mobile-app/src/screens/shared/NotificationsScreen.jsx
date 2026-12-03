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
import { COLORS } from '../../utils/theme'

const NotificationsScreen = ({ navigation }) => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const loadNotifications = async () => {
    setLoading(true)
    try {
      const res = await api.get('/notifications')
      setItems(res.data?.notifications || [])
    } catch (e) {
    } finally {
      setLoading(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadNotifications()
    }, [])
  )

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all')
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    } catch (e) {}
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        <TouchableOpacity onPress={markAllRead} style={{ marginLeft: 'auto' }}>
          <Text style={styles.readAll}>Mark All Read</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 14 }}
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', color: COLORS.textMuted, marginTop: 30 }}>
              No notifications yet.
            </Text>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, !item.is_read && styles.unreadCard]}
              onPress={async () => {
                if (!item.is_read) {
                  api.patch(`/notifications/${item.id}/read`).catch(() => {})
                }
                if (item.complaint_id) {
                  navigation.navigate('ComplaintDetail', { id: item.complaint_id })
                }
              }}
            >
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMsg}>{item.message}</Text>
              <Text style={styles.cardTime}>
                {new Date(item.created_at).toLocaleString()}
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  readAll: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  unreadCard: { borderLeftWidth: 4, borderLeftColor: COLORS.primary, backgroundColor: '#f0f9ff' },
  cardTitle: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  cardMsg: { fontSize: 12, color: COLORS.textMuted, marginTop: 3 },
  cardTime: { fontSize: 10, color: COLORS.textMuted, marginTop: 4 },
})

export default NotificationsScreen
