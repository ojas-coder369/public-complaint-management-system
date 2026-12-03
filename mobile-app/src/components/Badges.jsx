import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS, STATUS_META, PRIORITY_META } from '../utils/theme'

export const StatusBadge = ({ status }) => {
  const meta = STATUS_META[status] || {
    label: status || 'Unknown',
    bg: '#f1f5f9',
    text: '#475569',
    dot: '#64748b',
  }
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }]}>
      <View style={[styles.dot, { backgroundColor: meta.dot }]} />
      <Text style={[styles.badgeText, { color: meta.text }]}>{meta.label}</Text>
    </View>
  )
}

export const PriorityBadge = ({ priority }) => {
  const key = (priority || 'medium').toLowerCase()
  const meta = PRIORITY_META[key] || PRIORITY_META.medium
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: meta.bg,
          borderWidth: 1,
          borderColor: meta.border,
        },
      ]}
    >
      <Text style={[styles.badgeText, { color: meta.text }]}>{meta.label}</Text>
    </View>
  )
}

export const StatCard = ({ title, value, icon, color = COLORS.primary, bg = COLORS.primaryLight, subtitle, style }) => (
  <View style={[styles.statCard, style]}>
    <View style={[styles.statIconWrap, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={20} color={color} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statTitle} numberOfLines={1}>{title}</Text>
    {subtitle ? <Text style={styles.statSub}>{subtitle}</Text> : null}
  </View>
)

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  statTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  statSub: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
})
