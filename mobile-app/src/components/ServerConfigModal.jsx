import React, { useState, useEffect } from 'react'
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
import api, {
  getApiBaseUrl,
  setCustomApiUrl,
  resetApiUrlToAuto,
  detectDefaultApiUrl,
} from '../services/api'
import { useAuth } from '../context/AuthContext'
import { COLORS } from '../utils/theme'

const ServerConfigModal = ({ visible, onClose }) => {
  const { setApiUrl } = useAuth()
  const [urlInput, setUrlInput] = useState(getApiBaseUrl())
  const [statusMsg, setStatusMsg] = useState(null)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    if (visible) {
      setUrlInput(getApiBaseUrl())
      setStatusMsg(null)
    }
  }, [visible])

  const testAndSave = async () => {
    setTesting(true)
    setStatusMsg(null)
    try {
      const saved = await setCustomApiUrl(urlInput)
      setApiUrl(saved)
      const res = await api.get('/health', { timeout: 6000 })
      setStatusMsg({
        ok: true,
        text: `Connected! ${res.data?.service || 'PCMS API'} (${saved})`,
      })
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: `Cannot reach server at ${urlInput}. Ensure Flask backend runs on port 5001 and phone + laptop share the same Wi-Fi.`,
      })
    } finally {
      setTesting(false)
    }
  }

  const handleAutoDetect = async () => {
    const auto = await resetApiUrlToAuto()
    setUrlInput(auto)
    setApiUrl(auto)
    setStatusMsg({ ok: true, text: `Auto-detected URL: ${auto}` })
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Ionicons name="server" size={20} color={COLORS.primary} />
            <Text style={styles.title}>Backend Server URL</Text>
            <TouchableOpacity onPress={onClose} style={{ marginLeft: 'auto' }}>
              <Ionicons name="close" size={22} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <Text style={styles.hint}>
            Auto-detected URL: {detectDefaultApiUrl()}.{'\n'}
            If phone is on Wi-Fi, use your laptop LAN IP (e.g. http://192.168.1.10:5001/api).
          </Text>

          <TextInput
            style={styles.input}
            value={urlInput}
            onChangeText={setUrlInput}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="http://192.168.x.x:5001/api"
          />

          {statusMsg ? (
            <View
              style={[
                styles.statusBox,
                { backgroundColor: statusMsg.ok ? COLORS.successLight : COLORS.dangerLight },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: statusMsg.ok ? '#047857' : '#b91c1c',
                }}
              >
                {statusMsg.text}
              </Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.autoBtn} onPress={handleAutoDetect}>
              <Text style={styles.autoBtnText}>Auto Detect</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={testAndSave}
              disabled={testing}
            >
              {testing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveBtnText}>Test & Save</Text>
              )}
            </TouchableOpacity>
          </View>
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
    borderRadius: 18,
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  hint: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 12,
    lineHeight: 17,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 11,
    fontSize: 13,
    backgroundColor: '#f8fafc',
    marginBottom: 12,
  },
  statusBox: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  autoBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  autoBtnText: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 13,
  },
  saveBtn: {
    flex: 1.4,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
})

export default ServerConfigModal
