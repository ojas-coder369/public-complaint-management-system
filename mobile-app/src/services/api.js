import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import { Platform } from 'react-native'

export const TOKEN_STORAGE_KEY = 'pcms_mobile_token'
export const USER_STORAGE_KEY = 'pcms_mobile_user'
export const API_URL_STORAGE_KEY = 'pcms_mobile_api_url'

// Default deployed Render cloud backend URL (configurable anytime inside the app)
export const CLOUD_API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://pcms-backend-api-6sj4.onrender.com/api'

export function detectDefaultApiUrl() {
  if (CLOUD_API_URL && CLOUD_API_URL.trim()) {
    return CLOUD_API_URL.trim().replace(/\/$/, '')
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest?.debuggerHost

  if (hostUri) {
    const ip = hostUri.split(':')[0]
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:5001/api`
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5001/api'
  }
  return 'http://127.0.0.1:5001/api'
}

let activeBaseUrl = detectDefaultApiUrl()

export function getApiBaseUrl() {
  return activeBaseUrl
}

export function getBackendOrigin() {
  return activeBaseUrl.replace(/\/api\/?$/, '')
}

export function getAttachmentFullUrl(downloadUrl) {
  if (!downloadUrl) return null
  if (downloadUrl.startsWith('http://') || downloadUrl.startsWith('https://')) {
    return downloadUrl
  }
  return `${getBackendOrigin()}${downloadUrl.startsWith('/') ? '' : '/'}${downloadUrl}`
}

export async function initializeApiUrl() {
  try {
    const saved = await AsyncStorage.getItem(API_URL_STORAGE_KEY)
    if (saved && saved.trim()) {
      activeBaseUrl = saved.trim().replace(/\/$/, '')
    } else {
      activeBaseUrl = detectDefaultApiUrl()
    }
  } catch (e) {
    activeBaseUrl = detectDefaultApiUrl()
  }
  api.defaults.baseURL = activeBaseUrl
  return activeBaseUrl
}

export async function setCustomApiUrl(url) {
  const cleaned = url.trim().replace(/\/$/, '')
  const finalUrl = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`
  activeBaseUrl = finalUrl
  api.defaults.baseURL = finalUrl
  await AsyncStorage.setItem(API_URL_STORAGE_KEY, finalUrl)
  return finalUrl
}

export async function resetApiUrlToAuto() {
  await AsyncStorage.removeItem(API_URL_STORAGE_KEY)
  activeBaseUrl = detectDefaultApiUrl()
  api.defaults.baseURL = activeBaseUrl
  return activeBaseUrl
}

const api = axios.create({
  baseURL: activeBaseUrl,
  timeout: 65000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  async (config) => {
    config.baseURL = activeBaseUrl
    const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

/**
 * Uploads an expo-image-picker asset cleanly via fetch FormData
 */
export async function uploadAttachmentFile(complaintId, asset, isResolutionEvidence = false) {
  if (!asset || !asset.uri) return null
  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY)
  const formData = new FormData()
  const uri = asset.uri
  const ext = uri.split('.').pop()?.toLowerCase() || 'jpg'
  const fileName = asset.fileName || `evidence_${Date.now()}.${ext}`
  const mimeType = asset.mimeType || (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg')

  formData.append('file', {
    uri,
    name: fileName,
    type: mimeType,
  })
  formData.append('is_resolution_evidence', isResolutionEvidence ? 'true' : 'false')
  formData.append('is_public', 'true')

  const response = await fetch(`${activeBaseUrl}/complaints/${complaintId}/attachments`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Failed to upload image attachment')
  }
  return data
}

export default api
