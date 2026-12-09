export type MainTabParamList = {
  Discover: undefined;
  Schedule: undefined;
  Earnings: undefined;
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
  MainTabs: { screen?: keyof MainTabParamList } | undefined;
  CompanyTabs: { screen?: keyof CompanyTabParamList } | undefined;
  ShiftDetail: { shiftId: string };
  Messages: undefined;
  ChatDetail: { threadId: string };
};
