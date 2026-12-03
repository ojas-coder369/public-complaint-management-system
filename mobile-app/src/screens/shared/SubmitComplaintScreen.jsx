import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  Alert,
  Share,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as Location from 'expo-location'
import * as ImagePicker from 'expo-image-picker'
import api, { uploadAttachmentFile } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { analyzeComplaintUrgency } from '../../utils/aiTriage'
import LeafletMapWebView from '../../components/LeafletMapWebView'
import DuplicateModal from '../../components/DuplicateModal'
import { COLORS } from '../../utils/theme'

const SubmitComplaintScreen = ({ navigation, route, isAnonymousMode = false }) => {
  const { user, isAuthenticated } = useAuth()
  const anonymous = isAnonymousMode || route?.params?.anonymous || !isAuthenticated

  const [cities, setCities] = useState([])
  const [categories, setCategories] = useState([])
  const [cityId, setCityId] = useState(user?.city_id || null)
  const [categoryId, setCategoryId] = useState(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [landmark, setLandmark] = useState('')
  const [address, setAddress] = useState('')
  const [priority, setPriority] = useState('medium')
  const [visibility, setVisibility] = useState('public')
  const [latitude, setLatitude] = useState(22.7196)
  const [longitude, setLongitude] = useState(75.8577)

  const [photoAsset, setPhotoAsset] = useState(null)
  const [aiAlert, setAiAlert] = useState(null)
  const [duplicates, setDuplicates] = useState([])
  const [showDupModal, setShowDupModal] = useState(false)
  const [locating, setLocating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [anonResult, setAnonResult] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([api.get('/cities'), api.get('/categories')])
      .then(([cRes, catRes]) => {
        const cityList = cRes.data?.cities || []
        const catList = catRes.data?.categories || []
        setCities(cityList)
        setCategories(catList)
        if (cityList.length > 0) {
          const defCity =
            cityList.find((c) => c.id === user?.city_id) || cityList[0]
          setCityId(defCity.id)
          setLatitude(defCity.latitude)
          setLongitude(defCity.longitude)
        }
        if (catList.length > 0) {
          setCategoryId(catList[0].id)
        }
      })
      .catch(() => {})
  }, [])

  // Real-time AI Smart Triage check
  useEffect(() => {
    const res = analyzeComplaintUrgency(title, description)
    if (res.isEmergency) {
      setAiAlert(res)
      if (res.suggestedPriority) setPriority(res.suggestedPriority)
    } else {
      setAiAlert(null)
    }
  }, [title, description])

  const handleSelectCity = (cityObj) => {
    setCityId(cityObj.id)
    setLatitude(cityObj.latitude)
    setLongitude(cityObj.longitude)
  }

  const handleGetGps = async () => {
    setLocating(true)
    try {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is needed to fetch your current GPS coordinates.')
        return
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      setLatitude(pos.coords.latitude)
      setLongitude(pos.coords.longitude)
      Alert.alert(
        'GPS Captured',
        `Coordinates: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`
      )
    } catch (e) {
      Alert.alert('GPS Error', 'Unable to fetch device location right now. You can tap the map pin instead.')
    } finally {
      setLocating(false)
    }
  }

  const pickPhoto = async (useCamera = false) => {
    try {
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync()
        if (perm.status !== 'granted') {
          Alert.alert('Camera Permission', 'Camera access is needed to capture site photos.')
          return
        }
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        })
        if (!result.canceled && result.assets?.[0]) {
          setPhotoAsset(result.assets[0])
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
        if (perm.status !== 'granted') {
          Alert.alert('Gallery Permission', 'Photo library access is needed.')
          return
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        })
        if (!result.canceled && result.assets?.[0]) {
          setPhotoAsset(result.assets[0])
        }
      }
    } catch (e) {
      Alert.alert('Media Error', 'Could not open camera/gallery.')
    }
  }

  const handleSubmitAttempt = async () => {
    setError(null)
    if (!title.trim() || title.trim().length < 5) {
      setError('Complaint title must be at least 5 characters.')
      return
    }
    if (!description.trim() || description.trim().length < 10) {
      setError('Description must be at least 10 characters long.')
      return
    }
    if (!cityId || !categoryId) {
      setError('Please select City and Category.')
      return
    }

    // 1. Check Haversine Duplicates first
    try {
      const dupRes = await api.post('/complaints/check-duplicates', {
        city_id: cityId,
        category_id: categoryId,
        latitude: Number(latitude),
        longitude: Number(longitude),
        radius_meters: 1000,
      })
      if (dupRes.data?.count > 0) {
        setDuplicates(dupRes.data.potential_duplicates || [])
        setShowDupModal(true)
        return
      }
    } catch (e) {
      // non-blocking
    }

    await executeFinalSubmit()
  }

  const executeFinalSubmit = async () => {
    setShowDupModal(false)
    setSubmitting(true)
    setError(null)
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        city_id: cityId,
        category_id: categoryId,
        priority,
        visibility: anonymous ? 'public' : visibility,
        latitude: Number(latitude),
        longitude: Number(longitude),
        address: address.trim() || null,
        landmark: landmark.trim() || null,
      }

      const res = await api.post('/complaints', payload)
      const complaintId = res.data.complaint_id

      if (photoAsset && complaintId) {
        try {
          await uploadAttachmentFile(complaintId, photoAsset, false)
        } catch (uploadErr) {
          console.warn('Photo upload warning:', uploadErr)
        }
      }

      if (res.data.is_anonymous && res.data.tracking_token) {
        setAnonResult(res.data)
      } else {
        Alert.alert(
          'Grievance Registered!',
          `Tracking ID: ${res.data.complaint_number}\nSLA Target: ${res.data.sla_target_hours} Hours`,
          [
            {
              text: 'View Details & Receipt',
              onPress: () => navigation.replace('ComplaintDetail', { id: complaintId }),
            },
          ]
        )
      }
    } catch (err) {
      const d = err.response?.data
      if (d?.errors) {
        setError(Object.values(d.errors).flat().join(', '))
      } else {
        setError(d?.error || 'Failed to submit complaint.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (anonResult) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <View style={styles.anonSuccessCard}>
            <View style={styles.anonIcon}>
              <Ionicons name="shield-checkmark" size={38} color={COLORS.success} />
            </View>
            <Text style={styles.anonSuccessTitle}>Complaint Registered Anonymously</Text>
            <Text style={styles.anonSuccessSub}>
              No personal identity was stored. Save your 32-character secret token below — it will NEVER be shown again.
            </Text>

            <View style={styles.tokenBox}>
              <Text style={styles.tokenLabel}>COMPLAINT ID</Text>
              <Text style={styles.tokenId}>{anonResult.complaint_number}</Text>
              <Text style={[styles.tokenLabel, { marginTop: 10 }]}>32-CHAR SECRET TRACKING TOKEN</Text>
              <Text style={styles.tokenSecret} selectable>{anonResult.tracking_token}</Text>
            </View>

            <TouchableOpacity
              style={styles.shareTokenBtn}
              onPress={() =>
                Share.share({
                  message: `PCMS Anonymous Tracking\nComplaint ID: ${anonResult.complaint_number}\nSecret Token: ${anonResult.tracking_token}`,
                })
              }
            >
              <Ionicons name="share-outline" size={16} color="#ffffff" />
              <Text style={styles.shareTokenText}>Save / Share Credentials</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.trackGoBtn}
              onPress={() =>
                navigation.replace('AnonymousTrack', {
                  prefillNumber: anonResult.complaint_number,
                  prefillToken: anonResult.tracking_token,
                })
              }
            >
              <Text style={styles.trackGoText}>Open Token Tracker →</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>
            {anonymous ? 'Anonymous Whistleblower Report' : 'File Civic Grievance'}
          </Text>
          <Text style={styles.headerSub}>
            AI Smart Triage + Haversine Duplicate Check Active
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {error ? (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{error}</Text>
          </View>
        ) : null}

        {aiAlert ? (
          <View style={styles.aiBanner}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Ionicons name="flash" size={16} color="#dc2626" />
              <Text style={styles.aiTitle}>
                AI Triage Alert: {aiAlert.hazardType}
              </Text>
            </View>
            <Text style={styles.aiBody}>
              Keyword "{aiAlert.matchedKeyword}" detected! Priority auto-elevated to{' '}
              <Text style={{ fontWeight: '800' }}>{aiAlert.severity.toUpperCase()}</Text> ({aiAlert.suggestedSlaHours}h SLA).{' '}
              {aiAlert.reason}
            </Text>
          </View>
        ) : null}

        <Text style={styles.label}>1. Select Municipality *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {cities.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.pill, cityId === c.id && styles.pillActive]}
                onPress={() => handleSelectCity(c)}
              >
                <Text style={[styles.pillText, cityId === c.id && styles.pillTextActive]}>
                  {c.name.replace(' Municipal Corporation', '').replace(' Municipal Council', '')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <Text style={styles.label}>2. Grievance Category *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.pill, categoryId === cat.id && styles.pillActive]}
                onPress={() => setCategoryId(cat.id)}
              >
                <Text style={[styles.pillText, categoryId === cat.id && styles.pillTextActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <Text style={styles.label}>3. Issue Title * (Try typing "live wire" or "open manhole")</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Severe pothole cluster or sparking wire near school"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>4. Detailed Description *</Text>
        <TextInput
          style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
          placeholder="Describe exact severity, duration, and risk (min 10 chars)..."
          multiline
          value={description}
          onChangeText={setDescription}
        />

        <Text style={styles.label}>5. Priority Level</Text>
        <View style={styles.priorityRow}>
          {['critical', 'high', 'medium', 'low'].map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.prioBtn, priority === p && styles.prioBtnActive]}
              onPress={() => setPriority(p)}
            >
              <Text style={[styles.prioText, priority === p && styles.prioTextActive]}>
                {p.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>6. Nearby Landmark / Street</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Opposite Metro Pillar 142, Vijay Nagar"
          value={landmark}
          onChangeText={setLandmark}
        />

        {/* GPS & Interactive Map Picker */}
        <View style={styles.gpsHeader}>
          <Text style={styles.label}>7. Incident GPS Location</Text>
          <TouchableOpacity style={styles.gpsBtn} onPress={handleGetGps} disabled={locating}>
            <Ionicons name="locate" size={14} color="#ffffff" />
            <Text style={styles.gpsBtnText}>
              {locating ? 'Locating...' : 'Use My Live GPS'}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.coordHint}>
          Selected: {Number(latitude).toFixed(5)}°, {Number(longitude).toFixed(5)}° (Tap or drag pin)
        </Text>
        <LeafletMapWebView
          mode="picker"
          center={[latitude, longitude]}
          zoom={13}
          height={210}
          onPickLocation={(lat, lng) => {
            setLatitude(lat)
            setLongitude(lng)
          }}
        />

        {/* Camera & Gallery Photo Evidence */}
        <Text style={[styles.label, { marginTop: 14 }]}>8. Attach Site Photo (Camera / Gallery)</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          <TouchableOpacity style={styles.mediaBtn} onPress={() => pickPhoto(true)}>
            <Ionicons name="camera" size={18} color={COLORS.primary} />
            <Text style={styles.mediaBtnText}>Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.mediaBtn} onPress={() => pickPhoto(false)}>
            <Ionicons name="images" size={18} color={COLORS.primary} />
            <Text style={styles.mediaBtnText}>Choose Gallery</Text>
          </TouchableOpacity>
        </View>
        {photoAsset ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: photoAsset.uri }} style={styles.previewImg} />
            <TouchableOpacity
              style={styles.removeImgBtn}
              onPress={() => setPhotoAsset(null)}
            >
              <Ionicons name="trash" size={14} color="#fff" />
              <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Remove</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmitAttempt}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitBtnText}>
              {anonymous ? 'Submit Anonymously & Get Token' : 'Check Duplicates & Submit'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <DuplicateModal
        visible={showDupModal}
        duplicates={duplicates}
        onSupportExisting={async (dupId) => {
          setShowDupModal(false)
          if (isAuthenticated && user?.role === 'citizen') {
            try {
              await api.post(`/complaints/${dupId}/support`)
            } catch (e) {}
          }
          navigation.navigate('ComplaintDetail', { id: dupId })
        }}
        onProceedAnyway={executeFinalSubmit}
        onClose={() => setShowDupModal(false)}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  headerSub: { fontSize: 11, color: COLORS.textMuted },
  scroll: { padding: 16, paddingBottom: 40 },
  errBox: { backgroundColor: COLORS.dangerLight, padding: 10, borderRadius: 10, marginBottom: 12 },
  errText: { color: '#b91c1c', fontSize: 12, fontWeight: '700' },
  aiBanner: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  aiTitle: { fontSize: 13, fontWeight: '900', color: '#dc2626' },
  aiBody: { fontSize: 12, color: '#7f1d1d', lineHeight: 17 },
  label: { fontSize: 12, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 11,
    fontSize: 14,
    backgroundColor: '#ffffff',
    marginBottom: 12,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#ffffff',
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  pillTextActive: { color: '#ffffff' },
  priorityRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  prioBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  prioBtnActive: { backgroundColor: COLORS.secondary, borderColor: COLORS.secondary },
  prioText: { fontSize: 11, fontWeight: '800', color: COLORS.textMuted },
  prioTextActive: { color: '#ffffff' },
  gpsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  gpsBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  gpsBtnText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  coordHint: { fontSize: 11, color: COLORS.textMuted, marginBottom: 8 },
  mediaBtn: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  mediaBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  previewWrap: { position: 'relative', marginBottom: 14 },
  previewImg: { width: '100%', height: 170, borderRadius: 12 },
  removeImgBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(220,38,38,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 12,
  },
  submitBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  anonSuccessCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
  },
  anonIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  anonSuccessTitle: { fontSize: 19, fontWeight: '900', color: COLORS.text, textAlign: 'center' },
  anonSuccessSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
    lineHeight: 18,
  },
  tokenBox: {
    width: '100%',
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  tokenLabel: { fontSize: 10, fontWeight: '800', color: '#92400e' },
  tokenId: { fontSize: 16, fontWeight: '900', color: COLORS.primary, marginTop: 2 },
  tokenSecret: {
    fontSize: 13,
    fontWeight: '900',
    color: '#dc2626',
    marginTop: 2,
    fontFamily: 'monospace',
  },
  shareTokenBtn: {
    width: '100%',
    backgroundColor: COLORS.secondary,
    paddingVertical: 13,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  shareTokenText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  trackGoBtn: {
    width: '100%',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  trackGoText: { color: COLORS.primaryDark, fontWeight: '800', fontSize: 14 },
})

export default SubmitComplaintScreen
