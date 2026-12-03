import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../../context/AuthContext'
import DigiLockerKycModal from '../../components/DigiLockerKycModal'
import ServerConfigModal from '../../components/ServerConfigModal'
import { COLORS } from '../../utils/theme'

const ProfileScreen = ({ navigation }) => {
  const { user, logout, refreshProfile, lang, toggleLanguage, apiUrl, t } = useAuth()
  const [showKycModal, setShowKycModal] = useState(false)
  const [showServerModal, setShowServerModal] = useState(false)

  if (!user) return null

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={34} color={COLORS.primary} />
          </View>
          <Text style={styles.name}>{user.full_name}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{(user.role || '').replace('_', ' ').toUpperCase()}</Text>
          </View>

          {user.role === 'citizen' ? (
            user.is_aadhaar_verified ? (
              <View style={styles.verifiedPill}>
                <Ionicons name="shield-checkmark" size={14} color="#047857" />
                <Text style={styles.verifiedText}>
                  UIDAI Aadhaar Verified (**** {user.aadhaar_last4 || '4819'})
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.verifyBtn}
                onPress={() => setShowKycModal(true)}
              >
                <Ionicons name="finger-print" size={16} color="#ffffff" />
                <Text style={styles.verifyBtnText}>Verify DigiLocker Aadhaar e-KYC</Text>
              </TouchableOpacity>
            )
          ) : null}
        </View>

        <View style={styles.infoCard}>
          <Row label="Municipality" value={user.city_name || 'National / All Cities'} />
          {user.department_name ? (
            <Row label="Department" value={user.department_name} />
          ) : null}
          <Row label="Language" value={lang === 'hi' ? 'हिंदी (Hindi)' : 'English'} />
          <Row label="Server API" value={apiUrl} />
        </View>

        <TouchableOpacity style={styles.menuBtn} onPress={toggleLanguage}>
          <Ionicons name="language" size={18} color={COLORS.primary} />
          <Text style={styles.menuBtnText}>
            Switch Language ({lang === 'en' ? 'Switch to हिंदी' : 'Switch to English'})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuBtn} onPress={() => navigation.navigate('Notifications')}>
          <Ionicons name="notifications-outline" size={18} color={COLORS.primary} />
          <Text style={styles.menuBtnText}>View Notifications Inbox</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuBtn} onPress={() => setShowServerModal(true)}>
          <Ionicons name="server-outline" size={18} color={COLORS.primary} />
          <Text style={styles.menuBtnText}>Configure Backend Server IP</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={18} color="#ffffff" />
          <Text style={styles.logoutText}>{t.logout}</Text>
        </TouchableOpacity>
      </ScrollView>

      <DigiLockerKycModal
        visible={showKycModal}
        onClose={() => setShowKycModal(false)}
        onVerified={refreshProfile}
      />
      <ServerConfigModal
        visible={showServerModal}
        onClose={() => setShowServerModal(false)}
      />
    </SafeAreaView>
  )
}

const Row = ({ label, value }) => (
  <View style={styles.row}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue} numberOfLines={1}>{value}</Text>
  </View>
)

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16 },
  hero: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  name: { fontSize: 19, fontWeight: '900', color: COLORS.text },
  email: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  roleBadge: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 8,
  },
  roleText: { color: '#ffffff', fontSize: 10, fontWeight: '800' },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 10,
  },
  verifiedText: { color: '#047857', fontSize: 11, fontWeight: '800' },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 12,
  },
  verifyBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 8,
  },
  rowLabel: { fontSize: 12, color: COLORS.textMuted },
  rowValue: { fontSize: 12, fontWeight: '700', color: COLORS.text, maxWidth: '62%' },
  menuBtn: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  menuBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  logoutBtn: {
    backgroundColor: COLORS.danger,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  logoutText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
})

export default ProfileScreen
