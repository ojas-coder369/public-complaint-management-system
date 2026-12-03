import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import ServerConfigModal from '../../components/ServerConfigModal'
import { COLORS } from '../../utils/theme'

const DEMO_ACCOUNTS = [
  { label: 'Citizen (Sonika)', email: 'citizen.sonika@example.com', pass: 'Citizen@123', color: '#0284c7' },
  { label: 'PWD Staff', email: 'pwd.staff@indore.gov.in', pass: 'Staff@123', color: '#f59e0b' },
  { label: 'City Admin (Indore)', email: 'admin.indore@pcms.gov.in', pass: 'Admin@123', color: '#7c3aed' },
  { label: 'Super Admin', email: 'superadmin@pcms.gov.in', pass: 'Admin@123', color: '#0f172a' },
]

const LoginScreen = ({ navigation }) => {
  const { login, loginWithOtp, apiUrl } = useAuth()
  const [mode, setMode] = useState('password') // 'password' | 'otp'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSentInfo, setOtpSentInfo] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showServerModal, setShowServerModal] = useState(false)

  const handlePasswordLogin = async (overrideEmail, overridePass) => {
    const targetEmail = (overrideEmail ?? email).trim()
    const targetPass = overridePass ?? password
    if (!targetEmail || !targetPass) {
      setError('Please enter both email and password.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      await login(targetEmail, targetPass)
    } catch (err) {
      setError(
        err.response?.data?.error ||
          `Login failed (${err.message || 'Network Error'}). Check Server URL below or wait ~40s if Render free server is waking up.`
      )
    } finally {
      setLoading(false)
    }
  }

  const handleSendOtp = async () => {
    if (!identifier.trim()) {
      setError('Enter your registered email or 10-digit mobile number.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const res = await api.post('/auth/send-otp', { identifier: identifier.trim() })
      setOtpSentInfo(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send OTP.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async () => {
    if (!otp.trim()) {
      setError('Enter the 6-digit OTP.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      await loginWithOtp(identifier.trim(), otp.trim())
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Brand Header */}
          <View style={styles.brandBox}>
            <View style={styles.logoCircle}>
              <Ionicons name="shield-checkmark" size={32} color="#ffffff" />
            </View>
            <Text style={styles.brandTitle}>PCMS Nagrik</Text>
            <Text style={styles.brandSub}>Smart Municipal Grievance Portal • भारत</Text>
          </View>

          {/* Main Card */}
          <View style={styles.card}>
            {/* Mode Switcher */}
            <View style={styles.tabRow}>
              <TouchableOpacity
                style={[styles.tabBtn, mode === 'password' && styles.tabBtnActive]}
                onPress={() => {
                  setMode('password')
                  setError(null)
                }}
              >
                <Text style={[styles.tabText, mode === 'password' && styles.tabTextActive]}>
                  Password Login
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabBtn, mode === 'otp' && styles.tabBtnActive]}
                onPress={() => {
                  setMode('otp')
                  setError(null)
                }}
              >
                <Text style={[styles.tabText, mode === 'otp' && styles.tabTextActive]}>
                  Instant OTP
                </Text>
              </TouchableOpacity>
            </View>

            {error ? (
              <View style={styles.errBox}>
                <Ionicons name="alert-circle" size={16} color="#b91c1c" />
                <Text style={styles.errText}>{error}</Text>
              </View>
            ) : null}

            {mode === 'password' ? (
              <View>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.input}
                  placeholder="citizen.sonika@example.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />

                <Text style={styles.label}>Password</Text>
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />

                <TouchableOpacity
                  style={styles.loginBtn}
                  onPress={() => handlePasswordLogin()}
                  disabled={loading}
                >
                  {loading ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ActivityIndicator color="#ffffff" />
                      <Text style={styles.loginBtnText}>Connecting to Cloud...</Text>
                    </View>
                  ) : (
                    <Text style={styles.loginBtnText}>Sign In to Portal</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <Text style={styles.label}>Mobile Number or Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. citizen.sonika@example.com or 9876543210"
                  autoCapitalize="none"
                  value={identifier}
                  onChangeText={setIdentifier}
                />

                {!otpSentInfo ? (
                  <TouchableOpacity
                    style={styles.loginBtn}
                    onPress={handleSendOtp}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.loginBtnText}>Send Verification OTP</Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View>
                    <View style={styles.otpBanner}>
                      <Text style={styles.otpBannerText}>
                        Demo OTP: <Text style={{ fontWeight: '900' }}>{otpSentInfo.demo_otp}</Text> (or universal 123456)
                      </Text>
                    </View>
                    <Text style={styles.label}>Enter 6-Digit OTP</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="123456"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={otp}
                      onChangeText={setOtp}
                    />
                    <TouchableOpacity
                      style={[styles.loginBtn, { backgroundColor: COLORS.success }]}
                      onPress={handleVerifyOtp}
                      disabled={loading}
                    >
                      {loading ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text style={styles.loginBtnText}>Verify OTP & Login</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity
              style={styles.regLink}
              onPress={() => navigation.navigate('Register')}
            >
              <Text style={styles.regLinkText}>
                New Citizen? <Text style={{ color: COLORS.primary, fontWeight: '800' }}>Register Account →</Text>
              </Text>
            </TouchableOpacity>
          </View>

          {/* 1-Tap Quick Demo Credentials */}
          <View style={styles.demoCard}>
            <Text style={styles.demoTitle}>⚡ Quick Demo Logins (1-Tap for Viva / Demo)</Text>
            <View style={styles.demoGrid}>
              {DEMO_ACCOUNTS.map((acc) => (
                <TouchableOpacity
                  key={acc.email}
                  style={[styles.demoBtn, { borderLeftColor: acc.color, borderLeftWidth: 4 }]}
                  onPress={() => {
                    setEmail(acc.email)
                    setPassword(acc.pass)
                    handlePasswordLogin(acc.email, acc.pass)
                  }}
                >
                  <Text style={styles.demoBtnLabel}>{acc.label}</Text>
                  <Text style={styles.demoBtnSub} numberOfLines={1}>
                    {acc.email}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Anonymous Shortcut & Server Config */}
          <View style={styles.bottomActions}>
            <TouchableOpacity
              style={styles.anonBtn}
              onPress={() => navigation.navigate('AnonymousSubmit')}
            >
              <Ionicons name="eye-off" size={15} color={COLORS.text} />
              <Text style={styles.anonBtnText}>Report Anonymously</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.anonBtn}
              onPress={() => navigation.navigate('AnonymousTrack')}
            >
              <Ionicons name="key" size={15} color={COLORS.primary} />
              <Text style={styles.anonBtnText}>Track Secret Token</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.serverBar}
            onPress={() => setShowServerModal(true)}
          >
            <Ionicons name="server-outline" size={14} color={COLORS.textMuted} />
            <Text style={styles.serverBarText} numberOfLines={1}>
              API: {apiUrl || 'Auto'} (Tap to change Server IP)
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <ServerConfigModal visible={showServerModal} onClose={() => setShowServerModal(false)} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 18, paddingBottom: 32 },
  brandBox: { alignItems: 'center', marginVertical: 14 },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  brandTitle: { fontSize: 22, fontWeight: '900', color: COLORS.text },
  brandSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    padding: 4,
    marginBottom: 14,
  },
  tabBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  tabBtnActive: { backgroundColor: '#ffffff' },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.textMuted },
  tabTextActive: { color: COLORS.primary },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  errText: { color: '#b91c1c', fontSize: 12, fontWeight: '600', flex: 1 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    backgroundColor: '#f8fafc',
    marginBottom: 12,
  },
  loginBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  loginBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  otpBanner: {
    backgroundColor: COLORS.primaryLight,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  otpBannerText: { fontSize: 12, color: COLORS.primaryDark },
  regLink: { alignItems: 'center', marginTop: 14 },
  regLinkText: { fontSize: 13, color: COLORS.textMuted },
  demoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  demoTitle: { fontSize: 12, fontWeight: '800', color: COLORS.text, marginBottom: 10 },
  demoGrid: { gap: 8 },
  demoBtn: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
  },
  demoBtnLabel: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  demoBtnSub: { fontSize: 11, color: COLORS.textMuted },
  bottomActions: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  anonBtn: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  anonBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  serverBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  serverBarText: { fontSize: 11, color: COLORS.textMuted },
})

export default LoginScreen
