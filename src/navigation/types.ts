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
  HomeInbox: undefined;
  Messages: undefined;
  ChatDetail: { threadId: string };
};
