import React from 'react'
import { View, ActivityIndicator } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../context/AuthContext'
import { COLORS } from '../utils/theme'

// Auth & Public Screens
import LoginScreen from '../screens/auth/LoginScreen'
import RegisterScreen from '../screens/auth/RegisterScreen'
import HomeHubScreen from '../screens/public/HomeHubScreen'
import PublicMapScreen from '../screens/public/PublicMapScreen'
import PublicFeedScreen from '../screens/public/PublicFeedScreen'
import AnonymousSubmitScreen from '../screens/public/AnonymousSubmitScreen'
import AnonymousTrackScreen from '../screens/public/AnonymousTrackScreen'

// Shared & Role Screens
import SubmitComplaintScreen from '../screens/shared/SubmitComplaintScreen'
import ComplaintDetailScreen from '../screens/shared/ComplaintDetailScreen'
import NotificationsScreen from '../screens/shared/NotificationsScreen'
import ProfileScreen from '../screens/shared/ProfileScreen'
import MyComplaintsScreen from '../screens/citizen/MyComplaintsScreen'
import StaffQueueScreen from '../screens/staff/StaffQueueScreen'
import CityAdminDashboardScreen from '../screens/city_admin/CityAdminDashboardScreen'
import SLAManageScreen from '../screens/city_admin/SLAManageScreen'
import SuperAdminDashboardScreen from '../screens/super_admin/SuperAdminDashboardScreen'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()

const MainTabs = () => {
  const { user, isAuthenticated } = useAuth()
  const insets = useSafeAreaInsets()
  const role = user?.role

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#e2e8f0',
          height: 58 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarIcon: ({ color, size }) => {
          let iconName = 'home'
          if (route.name === 'HomeTab') iconName = 'home'
          else if (route.name === 'MyCasesTab') iconName = 'document-text'
          else if (route.name === 'StaffQueueTab') iconName = 'construct'
          else if (route.name === 'CityAdminTab') iconName = 'analytics'
          else if (route.name === 'SlaTab') iconName = 'time'
          else if (route.name === 'SuperAdminTab') iconName = 'globe'
          else if (route.name === 'MapTab') iconName = 'map'
          else if (route.name === 'FeedTab') iconName = 'megaphone'
          else if (route.name === 'ProfileTab') iconName = 'person'
          else if (route.name === 'LoginTab') iconName = 'log-in'
          return <Ionicons name={iconName} size={size} color={color} />
        },
      })}
    >
      {!isAuthenticated && (
        <>
          <Tab.Screen name="HomeTab" component={HomeHubScreen} options={{ title: 'Home' }} />
          <Tab.Screen name="MapTab" component={PublicMapScreen} options={{ title: 'GIS Map' }} />
          <Tab.Screen name="FeedTab" component={PublicFeedScreen} options={{ title: 'Feed' }} />
          <Tab.Screen name="LoginTab" component={LoginScreen} options={{ title: 'Sign In' }} />
        </>
      )}

      {isAuthenticated && role === 'citizen' && (
        <>
          <Tab.Screen name="HomeTab" component={HomeHubScreen} options={{ title: 'Home' }} />
          <Tab.Screen name="MyCasesTab" component={MyComplaintsScreen} options={{ title: 'My Cases' }} />
          <Tab.Screen name="MapTab" component={PublicMapScreen} options={{ title: 'GIS Map' }} />
          <Tab.Screen name="FeedTab" component={PublicFeedScreen} options={{ title: 'Feed' }} />
          <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
        </>
      )}

      {isAuthenticated && role === 'staff' && (
        <>
          <Tab.Screen name="StaffQueueTab" component={StaffQueueScreen} options={{ title: 'Work Queue' }} />
          <Tab.Screen name="MapTab" component={PublicMapScreen} options={{ title: 'GIS Map' }} />
          <Tab.Screen name="FeedTab" component={PublicFeedScreen} options={{ title: 'Feed' }} />
          <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
        </>
      )}

      {isAuthenticated && role === 'city_admin' && (
        <>
          <Tab.Screen name="CityAdminTab" component={CityAdminDashboardScreen} options={{ title: 'Dashboard' }} />
          <Tab.Screen name="SlaTab" component={SLAManageScreen} options={{ title: 'SLA Matrix' }} />
          <Tab.Screen name="MapTab" component={PublicMapScreen} options={{ title: 'GIS Map' }} />
          <Tab.Screen name="FeedTab" component={PublicFeedScreen} options={{ title: 'Feed' }} />
          <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
        </>
      )}

      {isAuthenticated && role === 'super_admin' && (
        <>
          <Tab.Screen name="SuperAdminTab" component={SuperAdminDashboardScreen} options={{ title: 'National' }} />
          <Tab.Screen name="MapTab" component={PublicMapScreen} options={{ title: 'GIS Map' }} />
          <Tab.Screen name="FeedTab" component={PublicFeedScreen} options={{ title: 'Feed' }} />
          <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
        </>
      )}
    </Tab.Navigator>
  )
}

const AppNavigator = () => {
  const { loading, isAuthenticated } = useAuth()

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    )
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        {!isAuthenticated && (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
        <Stack.Screen name="SubmitComplaint" component={SubmitComplaintScreen} />
        <Stack.Screen name="AnonymousSubmit" component={AnonymousSubmitScreen} />
        <Stack.Screen name="AnonymousTrack" component={AnonymousTrackScreen} />
        <Stack.Screen name="ComplaintDetail" component={ComplaintDetailScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="PublicMap" component={PublicMapScreen} />
        <Stack.Screen name="PublicFeed" component={PublicFeedScreen} />
        <Stack.Screen name="MyComplaints" component={MyComplaintsScreen} />
        <Stack.Screen name="SLAManage" component={SLAManageScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}

export default AppNavigator
