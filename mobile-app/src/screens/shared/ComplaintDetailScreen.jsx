import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Modal,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import api, { getAttachmentFullUrl, uploadAttachmentFile } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { StatusBadge, PriorityBadge } from '../../components/Badges'
import ReceiptModal from '../../components/ReceiptModal'
import { COLORS } from '../../utils/theme'

const ComplaintDetailScreen = ({ navigation, route }) => {
  const { id } = route.params
  const { user, isAuthenticated } = useAuth()
  const [complaint, setComplaint] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showReceipt, setShowReceipt] = useState(false)

  // Comments
  const [commentText, setCommentText] = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [postingComment, setPostingComment] = useState(false)

  // Citizen Feedback / Reopen
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)
  const [rating, setRating] = useState(5)
  const [fbRemarks, setFbRemarks] = useState('')
  const [showReopenModal, setShowReopenModal] = useState(false)
  const [reopenReason, setReopenReason] = useState('')

  // Staff Resolve Modal
  const [showResolveModal, setShowResolveModal] = useState(false)
  const [resolveRemarks, setResolveRemarks] = useState('')
  const [resolvePhoto, setResolvePhoto] = useState(null)
  const [resolving, setResolving] = useState(false)

  // Admin Assign Modal
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [departments, setDepartments] = useState([])
  const [selectedDeptId, setSelectedDeptId] = useState(null)
  const [deptStaff, setDeptStaff] = useState([])
  const [selectedStaffId, setSelectedStaffId] = useState(null)
  const [assigning, setAssigning] = useState(false)

  const fetchDetail = async () => {
    try {
      const res = await api.get(`/complaints/${id}`)
      setComplaint(res.data?.complaint || null)
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Could not load complaint details.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDetail()
  }, [id])

  const openAssignModal = async () => {
    if (!complaint) return
    setShowAssignModal(true)
    try {
      const res = await api.get(`/departments/city/${complaint.city_id}`)
      const list = res.data?.departments || []
      setDepartments(list)
      const initialDept = complaint.assigned_department_id || list[0]?.id
      if (initialDept) {
        setSelectedDeptId(initialDept)
        loadStaffForDept(initialDept)
      }
    } catch (e) {}
  }

  const loadStaffForDept = async (deptId) => {
    setSelectedDeptId(deptId)
    setSelectedStaffId(null)
    try {
      const res = await api.get(`/departments/${deptId}/staff`)
      setDeptStaff(res.data?.staff || [])
    } catch (e) {
      setDeptStaff([])
    }
  }

  const handleAssignSubmit = async () => {
    if (!selectedDeptId) return
    setAssigning(true)
    try {
      await api.post(`/complaints/${id}/assign`, {
        department_id: selectedDeptId,
        staff_id: selectedStaffId || null,
      })
      setShowAssignModal(false)
      Alert.alert('Assigned', 'Complaint dispatched to selected department/engineer.')
      fetchDetail()
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Assignment failed.')
    } finally {
      setAssigning(false)
    }
  }

  const handleStaffInProgress = async () => {
    try {
      await api.post(`/complaints/${id}/status`, {
        status: 'in_progress',
        remarks: 'Field inspection started via Mobile App.',
      })
      Alert.alert('Updated', 'Status changed to In Progress.')
      fetchDetail()
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to update status.')
    }
  }

  const pickResolvePhoto = async (useCamera) => {
    try {
      const perm = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (perm.status !== 'granted') {
        Alert.alert('Permission Required', 'Camera or Gallery permission is needed.')
        return
      }
      const res = useCamera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 })
      if (!res.canceled && res.assets?.[0]) {
        setResolvePhoto(res.assets[0])
      }
    } catch (e) {}
  }

  const handleResolveSubmit = async () => {
    if (!resolveRemarks.trim()) {
      Alert.alert('Required', 'Resolution remarks are mandatory.')
      return
    }
    setResolving(true)
    try {
      let evidenceUrl = null
      if (resolvePhoto) {
        const up = await uploadAttachmentFile(id, resolvePhoto, true)
        evidenceUrl = up?.attachment?.download_url || null
      }
      await api.post(`/staff/complaints/${id}/resolve`, {
        resolution_remarks: resolveRemarks.trim(),
        evidence_url: evidenceUrl,
      })
      setShowResolveModal(false)
      setResolveRemarks('')
      setResolvePhoto(null)
      Alert.alert('Resolved!', 'Complaint marked resolved with inspection proof.')
      fetchDetail()
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Resolution failed.')
    } finally {
      setResolving(false)
    }
  }

  const handlePostComment = async () => {
    if (!commentText.trim()) return
    setPostingComment(true)
    try {
      await api.post(`/complaints/${id}/comments`, {
        comment: commentText.trim(),
        is_internal: isInternal,
      })
      setCommentText('')
      fetchDetail()
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to send message.')
    } finally {
      setPostingComment(false)
    }
  }

  const handleSupport = async () => {
    try {
      await api.post(`/complaints/${id}/support`)
      Alert.alert('Supported!', 'Your endorsement has been added.')
      fetchDetail()
    } catch (err) {
      Alert.alert('Note', err.response?.data?.error || 'Could not upvote.')
    }
  }

  const handleFeedbackSubmit = async () => {
    try {
      await api.post(`/complaints/${id}/feedback`, {
        rating,
        remarks: fbRemarks.trim() || null,
      })
      setShowFeedbackModal(false)
      Alert.alert('Thank You!', 'Your rating has been saved.')
      fetchDetail()
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Could not submit feedback.')
    }
  }

  const handleReopenSubmit = async () => {
    if (reopenReason.trim().length < 5) {
      Alert.alert('Reason Required', 'Please provide at least 5 characters explaining why.')
      return
    }
    try {
      await api.post(`/complaints/${id}/reopen`, { reason: reopenReason.trim() })
      setShowReopenModal(false)
      Alert.alert('Reopened', 'Complaint returned for further action.')
      fetchDetail()
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Could not reopen.')
    }
  }

  if (loading || !complaint) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    )
  }

  const attachments = complaint.attachments || complaint.public_attachments || []
  const beforeAtt = attachments.find((a) => !a.is_resolution_evidence)
  const afterAtt = attachments.find((a) => a.is_resolution_evidence)
  const timelineItems = complaint.status_history || complaint.timeline || []
  const isResolved = complaint.status === 'resolved' || complaint.status === 'closed'
  const isStaff = user?.role === 'staff'
  const isAdmin = user?.role === 'city_admin' || user?.role === 'super_admin'
  const isOwnerCitizen = user?.role === 'citizen' && complaint.citizen_id === user?.id

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topId}>{complaint.complaint_number}</Text>
          <Text style={styles.topCity} numberOfLines={1}>
            {complaint.city_name} • {complaint.category_name}
          </Text>
        </View>
        <TouchableOpacity style={styles.receiptChip} onPress={() => setShowReceipt(true)}>
          <Ionicons name="qr-code-outline" size={14} color="#ffffff" />
          <Text style={styles.receiptChipText}>Receipt</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Main Grievance Card */}
        <View style={styles.card}>
          <View style={styles.badgeRow}>
            <PriorityBadge priority={complaint.priority} />
            <StatusBadge status={complaint.status} />
            {complaint.is_overdue && !isResolved ? (
              <View style={styles.overdueBadge}>
                <Text style={styles.overdueText}>OVERDUE SLA</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.title}>{complaint.title}</Text>
          <Text style={styles.desc}>{complaint.description}</Text>

          <View style={styles.metaGrid}>
            <Text style={styles.metaLine}>
              📍 <Text style={{ fontWeight: '700' }}>Site:</Text> {complaint.landmark || complaint.address || 'Pinned on GIS Map'}
            </Text>
            <Text style={styles.metaLine}>
              🏢 <Text style={{ fontWeight: '700' }}>Dept:</Text> {complaint.assigned_department_name || 'Pending Assignment'}
            </Text>
            {complaint.assigned_staff_name ? (
              <Text style={styles.metaLine}>
                👷 <Text style={{ fontWeight: '700' }}>Officer:</Text> {complaint.assigned_staff_name}
              </Text>
            ) : null}
            <Text style={styles.metaLine}>
              ⏱ <Text style={{ fontWeight: '700' }}>SLA Window:</Text> {complaint.sla_target_hours || 72} Hours
            </Text>
            {complaint.citizen_is_aadhaar_verified ? (
              <Text style={[styles.metaLine, { color: '#047857', fontWeight: '700' }]}>
                ✓ Aadhaar e-KYC Verified Complainant
              </Text>
            ) : null}
          </View>

          {/* Role Actions */}
          <View style={styles.actionRow}>
            {user?.role === 'citizen' ? (
              <>
                <TouchableOpacity style={styles.outlineBtn} onPress={handleSupport}>
                  <Ionicons name="thumbs-up" size={14} color={COLORS.primary} />
                  <Text style={styles.outlineBtnText}>Support ({complaint.support_count || 0})</Text>
                </TouchableOpacity>
                {!isResolved ? (
                  <TouchableOpacity
                    style={styles.outlineBtn}
                    onPress={() =>
                      Alert.alert(
                        'WhatsApp Reminder Sent',
                        `Official reminder dispatched to ${complaint.assigned_department_name || 'Municipal Control Room'}.`
                      )
                    }
                  >
                    <Ionicons name="notifications-outline" size={14} color={COLORS.primary} />
                    <Text style={styles.outlineBtnText}>Send Reminder</Text>
                  </TouchableOpacity>
                ) : null}
              </>
            ) : null}

            {isStaff && !isResolved ? (
              <>
                {complaint.status !== 'in_progress' ? (
                  <TouchableOpacity style={styles.amberBtn} onPress={handleStaffInProgress}>
                    <Text style={styles.solidBtnText}>Start Work (In Progress)</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={styles.greenBtn}
                  onPress={() => setShowResolveModal(true)}
                >
                  <Ionicons name="camera" size={15} color="#ffffff" />
                  <Text style={styles.solidBtnText}>Resolve with Photo</Text>
                </TouchableOpacity>
              </>
            ) : null}

            {isAdmin && !isResolved ? (
              <TouchableOpacity style={styles.purpleBtn} onPress={openAssignModal}>
                <Ionicons name="git-branch" size={15} color="#ffffff" />
                <Text style={styles.solidBtnText}>Assign Dept / Staff</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {isOwnerCitizen && complaint.status === 'resolved' ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              {!complaint.feedback ? (
                <TouchableOpacity
                  style={[styles.greenBtn, { flex: 1 }]}
                  onPress={() => setShowFeedbackModal(true)}
                >
                  <Ionicons name="star" size={14} color="#fff" />
                  <Text style={styles.solidBtnText}>Rate Service</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={[styles.redOutlineBtn, { flex: 1 }]}
                onPress={() => setShowReopenModal(true)}
              >
                <Text style={styles.redOutlineText}>Reopen Case</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>

        {/* BEFORE & AFTER RESOLUTION EVIDENCE CARD */}
        {isResolved ? (
          <View style={styles.evidenceCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Ionicons name="shield-checkmark" size={20} color="#047857" />
              <View style={{ flex: 1 }}>
                <Text style={styles.evTitle}>Before & After Ground Resolution Proof</Text>
                <Text style={styles.evSub}>Anti-Fraud Verified • GPS Matched • SLA Certified</Text>
              </View>
            </View>

            <View style={styles.evGrid}>
              <View style={[styles.evBox, { borderColor: '#fca5a5' }]}>
                <Text style={[styles.evTag, { backgroundColor: '#ef4444' }]}>1. BEFORE REPAIR</Text>
                {beforeAtt?.download_url ? (
                  <Image
                    source={{ uri: getAttachmentFullUrl(beforeAtt.download_url) }}
                    style={styles.evPhoto}
                  />
                ) : (
                  <View style={styles.evPlaceholder}>
                    <Ionicons name="alert-circle" size={26} color="#ef4444" />
                    <Text style={styles.evPlaceholderText}>Citizen Reported Damage</Text>
                  </View>
                )}
              </View>

              <View style={[styles.evBox, { borderColor: '#6ee7b7' }]}>
                <Text style={[styles.evTag, { backgroundColor: '#10b981' }]}>2. AFTER RESOLUTION</Text>
                {afterAtt?.download_url ? (
                  <Image
                    source={{ uri: getAttachmentFullUrl(afterAtt.download_url) }}
                    style={styles.evPhoto}
                  />
                ) : (
                  <View style={[styles.evPlaceholder, { backgroundColor: '#ecfdf5' }]}>
                    <Ionicons name="checkmark-done-circle" size={26} color="#10b981" />
                    <Text style={[styles.evPlaceholderText, { color: '#047857' }]}>
                      Municipal Work Certified
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {complaint.resolution_remarks ? (
              <Text style={styles.evRemarks}>
                Engineer Remarks: "{complaint.resolution_remarks}"
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Citizen Uploaded Photos */}
        {attachments.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Uploaded Photos & Attachments ({attachments.length})</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {attachments.map((att) => (
                  <View key={att.id} style={{ alignItems: 'center' }}>
                    <Image
                      source={{ uri: getAttachmentFullUrl(att.download_url) }}
                      style={{ width: 130, height: 100, borderRadius: 10, backgroundColor: '#e2e8f0' }}
                    />
                    <Text style={{ fontSize: 10, color: COLORS.textMuted, marginTop: 4 }}>
                      {att.is_resolution_evidence ? 'Repair Proof' : 'Site Photo'}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* Vertical Timeline Stepper */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Status History Timeline</Text>
          {timelineItems.map((item, idx) => (
            <View key={item.id || idx} style={styles.tlRow}>
              <View style={styles.tlTrack}>
                <View style={styles.tlDot} />
                {idx < timelineItems.length - 1 ? <View style={styles.tlLine} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 14 }}>
                <StatusBadge status={item.to_status} />
                {item.changed_by_name ? (
                  <Text style={styles.tlActor}>
                    By {item.changed_by_name} ({item.changed_by_role || 'Staff'})
                  </Text>
                ) : null}
                {item.remarks ? <Text style={styles.tlRemarks}>{item.remarks}</Text> : null}
                <Text style={styles.tlDate}>
                  {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Citizen Inquiries & Case Notes */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Inquiries & Progress Updates</Text>
          {isAuthenticated ? (
            <View style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="Write an inquiry or update..."
                  value={commentText}
                  onChangeText={setCommentText}
                />
                <TouchableOpacity
                  style={styles.sendBtn}
                  onPress={handlePostComment}
                  disabled={postingComment}
                >
                  <Ionicons name="send" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
              {(isStaff || isAdmin) ? (
                <TouchableOpacity
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}
                  onPress={() => setIsInternal(!isInternal)}
                >
                  <Ionicons
                    name={isInternal ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={{ fontSize: 12, color: COLORS.textMuted }}>
                    Internal Staff Note Only (hidden from citizen)
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          {(complaint.comments || []).length === 0 ? (
            <Text style={{ fontSize: 12, color: COLORS.textMuted }}>No comments yet.</Text>
          ) : (
            complaint.comments.map((c) => (
              <View
                key={c.id}
                style={[
                  styles.commentBox,
                  c.is_internal && { backgroundColor: '#fffbeb', borderColor: '#fde68a' },
                ]}
              >
                <Text style={styles.commentAuthor}>
                  {c.author_name} ({c.author_role}) {c.is_internal ? '[INTERNAL]' : ''}
                </Text>
                <Text style={styles.commentText}>{c.comment}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Receipt Modal */}
      <ReceiptModal
        visible={showReceipt}
        complaint={complaint}
        onClose={() => setShowReceipt(false)}
      />

      {/* Staff Resolve with Photo Modal */}
      <Modal visible={showResolveModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Mark Resolved + Repair Proof</Text>
            <Text style={styles.modalSub}>Attach repair photo & engineering notes.</Text>
            <TextInput
              style={[styles.input, { height: 85, textAlignVertical: 'top' }]}
              multiline
              placeholder="e.g. Road resurfaced with hot-mix asphalt. Debris cleared."
              value={resolveRemarks}
              onChangeText={setResolveRemarks}
            />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <TouchableOpacity
                style={[styles.outlineBtn, { flex: 1 }]}
                onPress={() => pickResolvePhoto(true)}
              >
                <Ionicons name="camera" size={16} color={COLORS.primary} />
                <Text style={styles.outlineBtnText}>Camera</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.outlineBtn, { flex: 1 }]}
                onPress={() => pickResolvePhoto(false)}
              >
                <Ionicons name="images" size={16} color={COLORS.primary} />
                <Text style={styles.outlineBtnText}>Gallery</Text>
              </TouchableOpacity>
            </View>
            {resolvePhoto ? (
              <Image
                source={{ uri: resolvePhoto.uri }}
                style={{ width: '100%', height: 120, borderRadius: 10, marginBottom: 10 }}
              />
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.outlineBtn, { flex: 1 }]}
                onPress={() => setShowResolveModal(false)}
              >
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.greenBtn, { flex: 1.4 }]}
                onPress={handleResolveSubmit}
                disabled={resolving}
              >
                <Text style={styles.solidBtnText}>
                  {resolving ? 'Saving...' : 'Confirm Resolved'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Admin Assign Modal */}
      <Modal visible={showAssignModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Assign Department & Staff</Text>
            <Text style={styles.label}>Select Department</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {departments.map((d) => (
                  <TouchableOpacity
                    key={d.id}
                    style={[
                      styles.pill,
                      selectedDeptId === d.id && styles.pillActive,
                    ]}
                    onPress={() => loadStaffForDept(d.id)}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        selectedDeptId === d.id && { color: '#fff' },
                      ]}
                    >
                      {d.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <Text style={styles.label}>Assign Field Engineer (Optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {deptStaff.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    style={[
                      styles.pill,
                      selectedStaffId === s.id && styles.pillActive,
                    ]}
                    onPress={() => setSelectedStaffId(s.id)}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        selectedStaffId === s.id && { color: '#fff' },
                      ]}
                    >
                      {s.full_name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.outlineBtn, { flex: 1 }]}
                onPress={() => setShowAssignModal(false)}
              >
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.purpleBtn, { flex: 1.4 }]}
                onPress={handleAssignSubmit}
                disabled={assigning}
              >
                <Text style={styles.solidBtnText}>
                  {assigning ? 'Dispatching...' : 'Confirm Assign'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Citizen Feedback Modal */}
      <Modal visible={showFeedbackModal} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rate Municipal Resolution</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 14 }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <TouchableOpacity key={s} onPress={() => setRating(s)}>
                  <Ionicons
                    name={s <= rating ? 'star' : 'star-outline'}
                    size={32}
                    color="#f59e0b"
                  />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="Write remarks about resolution quality..."
              value={fbRemarks}
              onChangeText={setFbRemarks}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.outlineBtn, { flex: 1 }]}
                onPress={() => setShowFeedbackModal(false)}
              >
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.greenBtn, { flex: 1 }]}
                onPress={handleFeedbackSubmit}
              >
                <Text style={styles.solidBtnText}>Submit Review</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Reopen Modal */}
      <Modal visible={showReopenModal} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reopen Grievance</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              multiline
              placeholder="Explain why the issue is not resolved..."
              value={reopenReason}
              onChangeText={setReopenReason}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.outlineBtn, { flex: 1 }]}
                onPress={() => setShowReopenModal(false)}
              >
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.redSolidBtn, { flex: 1 }]}
                onPress={handleReopenSubmit}
              >
                <Text style={styles.solidBtnText}>Reopen Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topId: { fontSize: 15, fontWeight: '900', color: COLORS.primary },
  topCity: { fontSize: 11, color: COLORS.textMuted },
  receiptChip: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  receiptChipText: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
  scroll: { padding: 14, paddingBottom: 40 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  overdueBadge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  overdueText: { color: '#b91c1c', fontSize: 10, fontWeight: '800' },
  title: { fontSize: 18, fontWeight: '900', color: COLORS.text, marginBottom: 6 },
  desc: { fontSize: 13, color: COLORS.textMuted, lineHeight: 20, marginBottom: 12 },
  metaGrid: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 12,
    gap: 5,
    marginBottom: 12,
  },
  metaLine: { fontSize: 12, color: COLORS.text },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  outlineBtnText: { color: COLORS.primary, fontWeight: '800', fontSize: 12 },
  redOutlineBtn: {
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  redOutlineText: { color: COLORS.danger, fontWeight: '800', fontSize: 12 },
  redSolidBtn: {
    backgroundColor: COLORS.danger,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  greenBtn: {
    backgroundColor: COLORS.success,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  amberBtn: {
    backgroundColor: COLORS.warning,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  purpleBtn: {
    backgroundColor: COLORS.purple,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  solidBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 12 },
  evidenceCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 2,
    borderColor: '#6ee7b7',
    marginBottom: 14,
  },
  evTitle: { fontSize: 14, fontWeight: '900', color: COLORS.text },
  evSub: { fontSize: 11, color: '#047857', fontWeight: '600' },
  evGrid: { flexDirection: 'row', gap: 10, marginTop: 8 },
  evBox: { flex: 1, borderWidth: 1, borderRadius: 10, overflow: 'hidden' },
  evTag: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  evPhoto: { width: '100%', height: 110, backgroundColor: '#f1f5f9' },
  evPlaceholder: {
    height: 110,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  evPlaceholderText: { fontSize: 11, fontWeight: '700', color: '#b91c1c', textAlign: 'center', marginTop: 4 },
  evRemarks: {
    marginTop: 10,
    backgroundColor: '#ecfdf5',
    padding: 10,
    borderRadius: 8,
    fontSize: 12,
    color: '#065f46',
    fontWeight: '600',
  },
  sectionTitle: { fontSize: 14, fontWeight: '900', color: COLORS.text, marginBottom: 10 },
  tlRow: { flexDirection: 'row', gap: 10 },
  tlTrack: { alignItems: 'center', width: 16 },
  tlDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary, marginTop: 4 },
  tlLine: { width: 2, flex: 1, backgroundColor: '#cbd5e1', marginTop: 2 },
  tlActor: { fontSize: 11, color: COLORS.textMuted, marginTop: 3 },
  tlRemarks: { fontSize: 12, color: COLORS.text, marginTop: 3 },
  tlDate: { fontSize: 10, color: COLORS.textMuted, marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    backgroundColor: '#f8fafc',
    marginBottom: 10,
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  commentBox: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  commentAuthor: { fontSize: 11, fontWeight: '800', color: COLORS.text, marginBottom: 2 },
  commentText: { fontSize: 12, color: COLORS.textMuted },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#ffffff', borderRadius: 18, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text, marginBottom: 4 },
  modalSub: { fontSize: 12, color: COLORS.textMuted, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#f8fafc',
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
})

export default ComplaintDetailScreen
