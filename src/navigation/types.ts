import type { LiveCardInput } from '../components/home/livePay';

export type ShiftsSegment = 'find' | 'live' | 'booked';

export type MainTabParamList = {
  Shifts: { segment?: ShiftsSegment } | undefined;
  Money: undefined;
  Profile: undefined;
};

export type CompanyTabParamList = {
  CompanyDashboard: undefined;
  PostShift: undefined;
  CompanyApplicants: undefined;
  CompanyMessages: undefined;
  CompanyProfile: undefined;
};

export type RootStackParamList = {
  MainTabs:
    | { screen?: keyof MainTabParamList; params?: { segment?: ShiftsSegment } }
    | undefined;
  CompanyTabs: { screen?: keyof CompanyTabParamList } | undefined;
  ShiftDetail: { shiftId: string };
  CompanyPublic: { companyName: string };
  ProfilePage: { page: 'personal' | 'language' | 'work' | 'identity' | 'certificates' | 'documents' | 'preview' | 'iban' };
  Legal: { page: 'terms' | 'privacy' };
  HomeInbox: undefined;
  Messages: undefined;
  ChatDetail: { threadId: string };
  SupportChat: { conversationId: string; language?: 'en' | 'nl' };
  AdminInbox: undefined;
  Notifications: undefined;
  NotificationDetail: { noticeId: string };
  ContractExplainer: undefined;
  InstantPayHelp: undefined;
  Faq: undefined;
  HomeShift: { shiftId: string };
  ContractPreview: { shiftId: string };
  JoinOnboarding: { shiftId?: string };
  YoureIn: { shiftId: string; applicationId: string };
  CheckIn: { shiftId: string; applicationId: string };
  SafetyBriefing: { shiftId: string; applicationId: string };
  ActiveShift: { shiftId: string; applicationId: string };
  CertificateGuide: { cert: string };
  FullTimeDetail: { jobId: string };
  PaySheet: { card: LiveCardInput };
  JumpIn: { card: LiveCardInput };
};
