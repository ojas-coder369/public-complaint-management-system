import React, { createContext, useState, useEffect, useContext } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import api, {
  initializeApiUrl,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../services/api'
import { STRINGS } from '../utils/i18n'

const LANG_STORAGE_KEY = 'pcms_mobile_lang'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [lang, setLang] = useState('en')
  const [apiUrl, setApiUrl] = useState('')

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const resolvedUrl = await initializeApiUrl()
        setApiUrl(resolvedUrl)

        const [savedToken, savedUser, savedLang] = await Promise.all([
          AsyncStorage.getItem(TOKEN_STORAGE_KEY),
          AsyncStorage.getItem(USER_STORAGE_KEY),
          AsyncStorage.getItem(LANG_STORAGE_KEY),
        ])

        if (savedLang === 'hi' || savedLang === 'en') {
          setLang(savedLang)
        }

        if (savedToken && savedUser) {
          setToken(savedToken)
          setUser(JSON.parse(savedUser))
          try {
            const meRes = await api.get('/auth/me')
            if (meRes.data?.user) {
              setUser(meRes.data.user)
              await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(meRes.data.user))
            }
          } catch (err) {
            if (err?.response?.status === 401) {
              await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY])
              setToken(null)
              setUser(null)
            }
          }
        }
      } catch (e) {
        console.warn('Bootstrap error:', e)
      } finally {
        setLoading(false)
      }
    }

    bootstrap()
  }, [])

  const saveSession = async (accessToken, userData) => {
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, accessToken)
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData))
    setToken(accessToken)
    setUser(userData)
  }

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    await saveSession(res.data.access_token, res.data.user)
    return res.data.user
  }

  const loginWithOtp = async (identifier, otp) => {
    const res = await api.post('/auth/verify-otp', { identifier, otp })
    await saveSession(res.data.access_token, res.data.user)
    return res.data.user
  }

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload)
    await saveSession(res.data.access_token, res.data.user)
    return res.data.user
  }

  const refreshProfile = async () => {
    const res = await api.get('/auth/me')
    if (res.data?.user) {
      setUser(res.data.user)
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.data.user))
    }
    return res.data?.user
  }

  const logout = async () => {
    await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY])
    setToken(null)
    setUser(null)
  }

  const toggleLanguage = async () => {
    const next = lang === 'en' ? 'hi' : 'en'
    setLang(next)
    await AsyncStorage.setItem(LANG_STORAGE_KEY, next)
  }

  const t = STRINGS[lang] || STRINGS.en

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token && !!user,
        lang,
        t,
        apiUrl,
        setApiUrl,
        toggleLanguage,
        login,
        loginWithOtp,
        register,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
