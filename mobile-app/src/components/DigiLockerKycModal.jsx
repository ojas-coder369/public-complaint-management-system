import React, { useState } from 'react'
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import api from '../services/api'
import { COLORS } from '../utils/theme'

const DigiLockerKycModal = ({ visible, onClose, onVerified }) => {
  const [step, setStep] = useState(1)
  const [aadhaar, setAadhaar] = useState('')
  const [otp, setOtp] = useState('')
  const [demoOtp, setDemoOtp] = useState('')
  const [last4, setLast4] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSendOtp = async () => {
    setError(null)
    const digits = aadhaar.replace(/\D/g, '')
    if (digits.length !== 12) {
      setError('Please enter a valid 12-digit Aadhaar number.')
      return
    }
    setLoading(true)
    try {
      const res = await api.post('/auth/aadhaar-send-otp', { aadhaar_number: digits })
      setDemoOtp(res.data.demo_otp || '123456')
      setLast4(res.data.aadhaar_last4 || digits.slice(-4))
      setStep(2)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to dispatch UIDAI OTP.')
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOtp = async () => {
    setError(null)
    if (!otp.trim()) {
      setError('Enter the 6-digit OTP code.')
      return
    }
    setLoading(true)
    try {
      await api.post('/auth/aadhaar-verify-otp', { otp: otp.trim() })
      if (onVerified) await onVerified()
      setStep(1)
      setAadhaar('')
      setOtp('')
      onClose()
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP entered.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.iconBox}>
              <Ionicons name="shield-checkmark" size={22} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>DigiLocker Aadhaar e-KYC</Text>
              <Text style={styles.sub}>UIDAI Sandbox Identity Verification</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.errBox}>
              <Text style={styles.errText}>{error}</Text>
            </View>
          ) : null}

          {step === 1 ? (
            <View>
              <Text style={styles.label}>Enter 12-Digit Aadhaar Number</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 4291 8810 4819"
                keyboardType="number-pad"
                maxLength={14}
                value={aadhaar}
                onChangeText={setAadhaar}
              />
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleSendOtp}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.btnText}>Send UIDAI Verification OTP</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View>
              <View style={styles.otpHint}>
                <Text style={styles.otpHintText}>
                  OTP dispatched for Aadhaar ending in **** {last4}.{'\n'}
                  Demo OTP: <Text style={{ fontWeight: '900' }}>{demoOtp}</Text> (or use 123456)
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
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={() => setStep(1)}
                >
                  <Text style={styles.secondaryBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryBtn, { flex: 2, backgroundColor: COLORS.success }]}
                  onPress={handleVerifyOtp}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.btnText}>Verify & Grant Badge</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  sub: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  errBox: {
    backgroundColor: COLORS.dangerLight,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  errText: {
    color: '#b91c1c',
    fontSize: 12,
    fontWeight: '600',
  },
  otpHint: {
    backgroundColor: COLORS.primaryLight,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  otpHintText: {
    color: COLORS.primaryDark,
    fontSize: 12,
    lineHeight: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    backgroundColor: '#f8fafc',
    marginBottom: 14,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: COLORS.textMuted,
    fontWeight: '700',
  },
})

export default DigiLockerKycModal
