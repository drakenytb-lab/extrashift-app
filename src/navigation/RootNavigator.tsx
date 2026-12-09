import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ExtraShiftLogo } from '../components/ExtraShiftLogo';
import { useApp } from '../state/AppContext';
import { theme } from '../theme/tokens';
import { WelcomeAuthScreen } from '../screens/WelcomeAuthScreen';
import { ShiftsScreen } from '../screens/ShiftsScreen';
import { ShiftDetailScreen } from '../screens/ShiftDetailScreen';
import { ScheduleScreen } from '../screens/ScheduleScreen';
import { EarningsScreen } from '../screens/EarningsScreen';
import { MessagesScreen } from '../screens/MessagesScreen';
import { ChatDetailScreen } from '../screens/ChatDetailScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { CompanyDashboardScreen } from '../screens/company/CompanyDashboardScreen';
import { PostShiftScreen } from '../screens/company/PostShiftScreen';
import { CompanyApplicantsScreen } from '../screens/company/CompanyApplicantsScreen';
import { CompanyProfileScreen } from '../screens/company/CompanyProfileScreen';
import type {
  CompanyTabParamList,
  MainTabParamList,
  RootStackParamList,
} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const WorkerTab = createBottomTabNavigator<MainTabParamList>();
const CompanyTab = createBottomTabNavigator<CompanyTabParamList>();

const MainTabs: React.FC = () => {
  const { state, t } = useApp();
  const insets = useSafeAreaInsets();

  const activeShiftCount = state.applications.filter(
    (a) => a.status === 'selected' || a.status === 'confirmed' || a.status === 'checked_in'
  ).length;

  return (
    <WorkerTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.inkMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          height: 62 + Math.max(insets.bottom, 8),
          paddingTop: 7,
          paddingBottom: Math.max(insets.bottom, 8),
          shadowColor: '#111827',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.04,
          shadowRadius: 12,
          elevation: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginTop: 2,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'compass-outline';
          if (route.name === 'Discover') {
            iconName = focused ? 'compass' : 'compass-outline';
          } else if (route.name === 'Schedule') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'Earnings') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <WorkerTab.Screen
        name="Discover"
        component={ShiftsScreen}
        options={{ tabBarLabel: t.tabs.discover }}
      />
      <WorkerTab.Screen
        name="Schedule"
        component={ScheduleScreen}
        options={{
          tabBarLabel: t.tabs.schedule,
          tabBarBadge: activeShiftCount > 0 ? activeShiftCount : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.primary, fontSize: 10 },
        }}
      />
      <WorkerTab.Screen
        name="Earnings"
        component={EarningsScreen}
        options={{ tabBarLabel: t.tabs.earnings }}
      />
      <WorkerTab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarLabel: t.tabs.profile }}
      />
    </WorkerTab.Navigator>
  );
};

const CompanyTabs: React.FC = () => {
  const { state, t } = useApp();
  const insets = useSafeAreaInsets();

  const actionNeededCount = state.companyApplicants.filter(
    (a) => a.status === 'pending' || a.status === 'hours_submitted'
  ).length;
  const unreadMessages = state.threads.reduce((acc, th) => acc + th.unreadCount, 0);

  return (
    <CompanyTab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.inkMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          height: 62 + Math.max(insets.bottom, 8),
          paddingTop: 7,
          paddingBottom: Math.max(insets.bottom, 8),
          shadowColor: '#111827',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.04,
          shadowRadius: 12,
          elevation: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginTop: 2,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'grid-outline';
          if (route.name === 'CompanyDashboard') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'PostShift') {
            iconName = focused ? 'add-circle' : 'add-circle-outline';
          } else if (route.name === 'CompanyApplicants') {
            iconName = focused ? 'people' : 'people-outline';
          } else if (route.name === 'CompanyMessages') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'CompanyProfile') {
            iconName = focused ? 'business' : 'business-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <CompanyTab.Screen
        name="CompanyDashboard"
        component={CompanyDashboardScreen}
        options={{ tabBarLabel: t.companyTabs.overview }}
      />
      <CompanyTab.Screen
        name="PostShift"
        component={PostShiftScreen}
        options={{ tabBarLabel: t.companyTabs.postShift }}
      />
      <CompanyTab.Screen
        name="CompanyApplicants"
        component={CompanyApplicantsScreen}
        options={{
          tabBarLabel: t.companyTabs.applicants,
          tabBarBadge: actionNeededCount > 0 ? actionNeededCount : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.primary, fontSize: 10 },
        }}
      />
      <CompanyTab.Screen
        name="CompanyMessages"
        component={MessagesScreen}
        options={{
          tabBarLabel: t.companyTabs.messages,
          tabBarBadge: unreadMessages > 0 ? unreadMessages : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.colors.danger, fontSize: 10 },
        }}
      />
      <CompanyTab.Screen
        name="CompanyProfile"
        component={CompanyProfileScreen}
        options={{ tabBarLabel: t.companyTabs.company }}
      />
    </CompanyTab.Navigator>
  );
};

export const RootNavigator: React.FC = () => {
  const { hydrated, state } = useApp();

  if (!hydrated) {
    return (
      <LinearGradient colors={theme.gradients.whiteSplash} style={styles.loadingRoot}>
        <View style={styles.loadingLogo}>
          <ExtraShiftLogo variant="light" size="lg" />
        </View>
      </LinearGradient>
    );
  }

  if (!state.onboardingComplete) {
    return <WelcomeAuthScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {state.activeRole === 'company' ? (
          <Stack.Screen name="CompanyTabs" component={CompanyTabs} />
        ) : (
          <Stack.Screen name="MainTabs" component={MainTabs} />
        )}
        <Stack.Screen name="ShiftDetail" component={ShiftDetailScreen} />
        <Stack.Screen name="Messages" component={MessagesScreen} />
        <Stack.Screen name="ChatDetail" component={ChatDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingLogo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
