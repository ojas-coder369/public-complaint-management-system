import React, { useState, useCallback } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Linking,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useFocusEffect } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import { StatCard, StatusBadge, PriorityBadge } from '../../components/Badges'
import ReceiptModal from '../../components/ReceiptModal'
import ServerConfigModal from '../../components/ServerConfigModal'
import { COLORS } from '../../utils/theme'

const HomeHubScreen = ({ navigation }) => {
  const { user, isAuthenticated, t, lang, toggleLanguage } = useAuth()
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [receiptComplaint, setReceiptComplaint] = useState(null)
  const [showServerModal, setShowServerModal] = useState(false)

  const loadData = async () => {
    try {
      if (isAuthenticated && user?.role === 'citizen') {
        const [dashRes, notifRes] = await Promise.all([
          api.get('/citizen/dashboard'),
          api.get('/notifications'),
        ])
        setStats(dashRes.data?.stats || null)
        setRecent(dashRes.data?.recent_complaints || [])
        setUnreadCount(notifRes.data?.unread_count || 0)
      } else {
        const feedRes = await api.get('/complaints/public?per_page=5')
        setRecent(feedRes.data?.complaints || [])
        if (isAuthenticated) {
          const notifRes = await api.get('/notifications')
          setUnreadCount(notifRes.data?.unread_count || 0)
        }
      }
    } catch (e) {
      // keep silent on offline
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadData()
    }, [isAuthenticated, user?.id])
  )

  const onRefresh = async () => {
    setRefreshing(true)
    await loadData()
    setRefreshing(false)
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top App Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={styles.headerIcon}>
            <Ionicons name="shield-checkmark" size={20} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.headerTitle}>{t.appName}</Text>
            <Text style={styles.headerSub}>
              {user?.city_name || 'Smart Cities Mission • India'}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity style={styles.langBtn} onPress={toggleLanguage}>
            <Text style={styles.langBtnText}>{lang === 'en' ? 'हिंदी' : 'EN'}</Text>
          </TouchableOpacity>
          {isAuthenticated ? (
            <TouchableOpacity
              style={styles.bellBtn}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Ionicons name="notifications" size={20} color="#ffffff" />
              {unreadCount > 0 ? (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>{unreadCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.bellBtn}
              onPress={() => setShowServerModal(true)}
            >
              <Ionicons name="server-outline" size={18} color="#ffffff" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Citizen Greeting Card */}
        <View style={styles.greetingCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingSmall}>{t.welcome}</Text>
            <Text style={styles.greetingName}>
              {user ? `${user.full_name} 🇮🇳` : 'Nagrik Guest User 🇮🇳'}
            </Text>
            <Text style={styles.greetingMeta}>
              {user?.is_aadhaar_verified
                ? `✓ DigiLocker Verified (**** ${user.aadhaar_last4 || '4819'})`
                : isAuthenticated
                ? `Role: ${(user.role || '').toUpperCase()}`
                : 'Sign in or report grievances anonymously'}
            </Text>
          </View>
          {user?.is_aadhaar_verified ? (
            <View style={styles.trustPill}>
              <Text style={styles.trustText}>Trust: 98%</Text>
            </View>
          ) : !isAuthenticated ? (
            <TouchableOpacity
              style={styles.signInPill}
              onPress={() => navigation.navigate('Login')}
            >
              <Text style={styles.signInPillText}>Sign In</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Emergency SOS Banner */}
        <TouchableOpacity
          style={styles.sosBanner}
          activeOpacity={0.9}
          onPress={() =>
            navigation.navigate(isAuthenticated ? 'SubmitComplaint' : 'AnonymousSubmit')
          }
        >
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 }}>
              <Ionicons name="flash" size={14} color="#fde68a" />
              <Text style={styles.sosTag}>AI TRIAGE • 6h EMERGENCY SLA</Text>
            </View>
            <Text style={styles.sosTitle}>Report Urgent Civic Hazard</Text>
            <Text style={styles.sosSub}>
              Live electric wire, open manhole, pipeline burst or hospital blockage
            </Text>
          </View>
          <View style={styles.sosBtn}>
            <Text style={styles.sosBtnText}>Report SOS</Text>
          </View>
        </TouchableOpacity>

        {/* Citizen KPI Stats */}
        {stats ? (
          <View style={styles.statsRow}>
            <StatCard
              title="Total Filed"
              value={stats.total_complaints || 0}
              icon="document-text"
              color={COLORS.primary}
              bg={COLORS.primaryLight}
            />
            <StatCard
              title="In Progress"
              value={(stats.pending || 0) + (stats.in_progress || 0)}
              icon="time"
              color={COLORS.warning}
              bg={COLORS.warningLight}
            />
            <StatCard
              title="Resolved"
              value={stats.resolved || 0}
              icon="checkmark-circle"
              color={COLORS.success}
              bg={COLORS.successLight}
            />
          </View>
        ) : null}

        {/* Quick Services Grid */}
        <Text style={styles.sectionHeading}>Quick Civic Services</Text>
        <View style={styles.grid}>
          <ServiceTile
            icon="camera"
            color={COLORS.primary}
            bg={COLORS.primaryLight}
            title={t.fileComplaint}
            sub="AI Triage + GPS + Photo"
            onPress={() =>
              navigation.navigate(isAuthenticated ? 'SubmitComplaint' : 'AnonymousSubmit')
            }
          />
          <ServiceTile
            icon="map"
            color="#059669"
            bg="#d1fae5"
            title={t.publicMap}
            sub="OpenStreetMap GIS Pins"
            onPress={() => navigation.navigate('PublicMap')}
          />
          <ServiceTile
            icon="eye-off"
            color="#7c3aed"
            bg="#ede9fe"
            title={t.reportAnon}
            sub="32-Char Secret Token"
            onPress={() => navigation.navigate('AnonymousSubmit')}
          />
          <ServiceTile
            icon="key"
            color="#d97706"
            bg="#fef3c7"
            title={t.trackAnon}
            sub="Token Verification"
            onPress={() => navigation.navigate('AnonymousTrack')}
          />
          <ServiceTile
            icon="megaphone"
            color="#0284c7"
            bg="#e0f2fe"
            title={t.publicFeed}
            sub="Upvote Nearby Issues"
            onPress={() => navigation.navigate('PublicFeed')}
          />
          <ServiceTile
            icon="call"
            color="#dc2626"
            bg="#fee2e2"
            title={t.helpline}
            sub="24x7 Toll-Free Call"
            onPress={() => Linking.openURL('tel:181')}
          />
        </View>

        {/* Recent Grievances */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeading}>
            {isAuthenticated && user?.role === 'citizen'
              ? 'My Recent Grievances'
              : 'Live City Transparency Feed'}
          </Text>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate(
                isAuthenticated && user?.role === 'citizen' ? 'MyComplaints' : 'PublicFeed'
              )
            }
          >
            <Text style={styles.viewAllLink}>View All →</Text>
          </TouchableOpacity>
        </View>

        {recent.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No complaints loaded yet. Pull down to refresh.</Text>
          </View>
        ) : (
          recent.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.complaintCard}
              onPress={() => navigation.navigate('ComplaintDetail', { id: item.id })}
            >
              <View style={styles.cardTop}>
                <Text style={styles.compNum}>{item.complaint_number}</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <PriorityBadge priority={item.priority} />
                  <StatusBadge status={item.status} />
                </View>
              </View>
              <Text style={styles.compTitle}>{item.title}</Text>
              <Text style={styles.compMeta}>
                📍 {item.landmark || item.city_name || 'Municipal Zone'} • 👍 {item.support_count || 0}
              </Text>
              <View style={styles.cardBottom}>
                <Text style={styles.compTime}>
                  {item.created_at ? new Date(item.created_at).toLocaleDateString() : ''}
                </Text>
                <TouchableOpacity
                  style={styles.receiptBtn}
                  onPress={() => setReceiptComplaint(item)}
                >
                  <Ionicons name="qr-code-outline" size={13} color={COLORS.primary} />
                  <Text style={styles.receiptBtnText}>Official Receipt</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <ReceiptModal
        visible={!!receiptComplaint}
        complaint={receiptComplaint}
        onClose={() => setReceiptComplaint(null)}
      />
      <ServerConfigModal
        visible={showServerModal}
        onClose={() => setShowServerModal(false)}
      />
    </SafeAreaView>
  )
}

const ServiceTile = ({ icon, color, bg, title, sub, onPress }) => (
  <TouchableOpacity style={styles.tile} onPress={onPress} activeOpacity={0.8}>
    <View style={[styles.tileIcon, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={20} color={color} />
    </View>
    <Text style={styles.tileTitle} numberOfLines={1}>{title}</Text>
    <Text style={styles.tileSub} numberOfLines={1}>{sub}</Text>
  </TouchableOpacity>
)

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#ffffff', fontWeight: '900', fontSize: 16 },
  headerSub: { color: '#e0f2fe', fontSize: 11 },
  langBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  langBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
  bellBtn: { padding: 4, position: 'relative' },
  bellBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: COLORS.danger,
    borderRadius: 99,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  scroll: { padding: 16, paddingBottom: 32 },
  greetingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  greetingSmall: { fontSize: 11, color: COLORS.textMuted },
  greetingName: { fontSize: 17, fontWeight: '900', color: COLORS.text },
  greetingMeta: { fontSize: 11, color: COLORS.primaryDark, marginTop: 2, fontWeight: '600' },
  trustPill: {
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  trustText: { fontSize: 11, fontWeight: '800', color: '#047857' },
  signInPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  signInPillText: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
  sosBanner: {
    backgroundColor: '#dc2626',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  sosTag: { color: '#fde68a', fontSize: 10, fontWeight: '800' },
  sosTitle: { color: '#ffffff', fontSize: 16, fontWeight: '900' },
  sosSub: { color: '#fee2e2', fontSize: 11, marginTop: 2 },
  sosBtn: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  sosBtnText: { color: '#dc2626', fontWeight: '900', fontSize: 12 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  viewAllLink: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginBottom: 10 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 16,
  },
  tile: {
    width: '48.3%',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
  },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  tileTitle: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  tileSub: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 12, color: COLORS.textMuted },
  complaintCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  compNum: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  compTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  compMeta: { fontSize: 11, color: COLORS.textMuted, marginBottom: 8 },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
  },
  compTime: { fontSize: 11, color: COLORS.textMuted },
  receiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  receiptBtnText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },
})

export default HomeHubScreen
