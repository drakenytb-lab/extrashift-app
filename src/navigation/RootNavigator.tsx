import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FloatingTabBar } from '../components/FloatingTabBar';
import { ExtraShiftLogo } from '../components/ExtraShiftLogo';
import { useApp } from '../state/AppContext';
import { theme } from '../theme/tokens';
import { WelcomeAuthScreen } from '../screens/WelcomeAuthScreen';
import { HomeInboxScreen } from '../screens/HomeMockScreen';
import {
  ActiveShiftScreen,
  CertificateGuideScreen,
  CheckInScreen,
  ContractExplainerScreen,
  ContractPreviewScreen,
  FaqScreen,
  FullTimeDetailScreen,
  HomeShiftScreen,
  InstantPayHelpScreen,
  JoinOnboardingScreen,
  NotificationDetailScreen,
  NotificationsScreen,
  SafetyBriefingScreen,
  YoureInScreen,
} from '../screens/home/FlowScreens';
import { ShiftsHomeScreen } from '../screens/ShiftsHomeScreen';
import { ShiftDetailScreen } from '../screens/ShiftDetailScreen';
import { EarningsScreen } from '../screens/EarningsScreen';
import { MessagesScreen } from '../screens/MessagesScreen';
import { SupportChatScreen } from '../screens/SupportChatScreen';
import { AdminInboxScreen } from '../screens/AdminInboxScreen';
import { ChatDetailScreen } from '../screens/ChatDetailScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { CompanyDashboardScreen } from '../screens/company/CompanyDashboardScreen';
import { PostShiftScreen } from '../screens/company/PostShiftScreen';
import { CompanyApplicantsScreen } from '../screens/company/CompanyApplicantsScreen';
import { CompanyProfileScreen } from '../screens/company/CompanyProfileScreen';
import { CompanyPublicScreen } from '../screens/CompanyPublicScreen';
import { ProfilePageScreen } from '../screens/ProfilePageScreen';
import { LegalScreen } from '../screens/LegalScreen';
import { PaySheetScreen } from '../components/home/PayDetailsSheet';
import { JumpInSheetScreen } from '../components/home/ShiftExperience';
import type {
  CompanyTabParamList,
  MainTabParamList,
  RootStackParamList,
} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

const formSheetOptions = {
  presentation: 'transparentModal' as const,
  headerShown: false,
  animation: 'none' as const,
  contentStyle: { backgroundColor: 'transparent' },
};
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
      initialRouteName={state.landOnProfile ? 'Profile' : 'Shifts'}
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: { position: 'absolute' },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.inkMuted,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'briefcase-outline';
          if (route.name === 'Shifts') {
            iconName = focused ? 'briefcase' : 'briefcase-outline';
          } else if (route.name === 'Money') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <WorkerTab.Screen
        name="Shifts"
        component={ShiftsHomeScreen}
        options={{ tabBarLabel: state.language === 'nl' ? 'Diensten' : 'Shifts' }}
      />
      <WorkerTab.Screen
        name="Money"
        component={EarningsScreen}
        options={{ tabBarLabel: state.language === 'nl' ? 'Geld' : 'Money' }}
      />
      <WorkerTab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarLabel: state.language === 'nl' ? 'Profiel' : 'Profile' }}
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
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: { position: 'absolute' },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.inkMuted,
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
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          headerLargeTitle: false,
          headerTransparent: false,
          contentStyle: { backgroundColor: 'transparent' },
        }}
      >
        {state.activeRole === 'company' ? (
          <Stack.Screen name="CompanyTabs" component={CompanyTabs} />
        ) : (
          <Stack.Screen name="MainTabs" component={MainTabs} />
        )}
        <Stack.Screen name="ShiftDetail" component={ShiftDetailScreen} />
        <Stack.Screen name="CompanyPublic" component={CompanyPublicScreen} />
        <Stack.Screen name="ProfilePage" component={ProfilePageScreen} />
        <Stack.Screen name="Legal" component={LegalScreen} />
        <Stack.Screen name="HomeInbox" component={HomeInboxScreen} />
        <Stack.Screen name="Messages" component={MessagesScreen} />
        <Stack.Screen name="ChatDetail" component={ChatDetailScreen} />
        <Stack.Screen name="SupportChat" component={SupportChatScreen} />
        <Stack.Screen name="AdminInbox" component={AdminInboxScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="NotificationDetail" component={NotificationDetailScreen} />
        <Stack.Screen name="ContractExplainer" component={ContractExplainerScreen} />
        <Stack.Screen name="InstantPayHelp" component={InstantPayHelpScreen} />
        <Stack.Screen name="Faq" component={FaqScreen} />
        <Stack.Screen name="HomeShift" component={HomeShiftScreen} />
        <Stack.Screen name="ContractPreview" component={ContractPreviewScreen} />
        <Stack.Screen name="JoinOnboarding" component={JoinOnboardingScreen} />
        <Stack.Screen name="YoureIn" component={YoureInScreen} />
        <Stack.Screen name="CheckIn" component={CheckInScreen} />
        <Stack.Screen name="SafetyBriefing" component={SafetyBriefingScreen} />
        <Stack.Screen name="ActiveShift" component={ActiveShiftScreen} />
        <Stack.Screen name="CertificateGuide" component={CertificateGuideScreen} />
        <Stack.Screen name="FullTimeDetail" component={FullTimeDetailScreen} />
        <Stack.Screen name="PaySheet" component={PaySheetScreen} options={formSheetOptions} />
        <Stack.Screen name="JumpIn" component={JumpInSheetScreen} options={formSheetOptions} />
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
