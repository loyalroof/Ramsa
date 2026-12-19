export type CraftId =
  | 'al-sadu'
  | 'khoos'
  | 'liwa-dates'
  | 'kharas'
  | 'dallah'
  | 'tallie'
  | 'bukhoor'
  | 'al-burqa'
  | 'al-qirba'
  | 'falconry'
  | 'mukhallat'
  | 'al-mandoos';

export type WoolColorId = 'crimson' | 'black' | 'white' | 'terracotta';

export interface WoolThread {
  id: WoolColorId;
  name: string;
  arabicName: string;
  hex: string;
  darkHex: string;
  textOnSwatch: string;
  meaning: string;
}

export interface CraftStory {
  id: CraftId;
  title: string;
  shortLabel: string;
  shortLabelAr: string;
  arabicTitle: string;
  categoryLabel: string;
  festivalZone: string;
  festivalZoneAr: string;
  imageUrl: string;
  makerName: string;
  makerNameAr: string;
  makerFamilyRole: string;
  makerFamilyRoleAr: string;
  oasisOrigin: string;
  oasisOriginAr: string;
  generationLineage: string;
  generationLineageAr: string;
  materials: string;
  materialsAr: string;
  storyParagraphs: string[];
  storyParagraphsAr: string[];
  heritageQuote: string;
  heritageQuoteAr: string;
  gameTitle: string;
  gameTitleAr: string;
  weavingChallengeTitle: string;
  weavingSequence: WoolColorId[];
  makerWhatsapp: string;
  audioUrl?: string;
}

export interface CraftHeritageTerm {
  termEn: string;
  termAr: string;
  meaningEn: string;
  meaningAr: string;
}

export interface CraftQuizQuestion {
  id: string;
  questionEn: string;
  questionAr: string;
  options: {
    id: string;
    labelEn: string;
    labelAr: string;
  }[];
  correctOptionId: string;
  explanationEn: string;
  explanationAr: string;
}

export interface CraftHeritageEnrichment {
  contextTitleEn: string;
  contextTitleAr: string;
  culturalContextEn: string;
  culturalContextAr: string;
  keyTerms: CraftHeritageTerm[];
  quiz: CraftQuizQuestion[];
}

export type DestinationCategory =
  | 'forts-heritage'
  | 'oases-farms'
  | 'coastal-islands'
  | 'desert-camping';

export interface RegionalDestination {
  id: string;
  category: DestinationCategory;
  title: string;
  arabicTitle: string;
  regionTag: string;
  regionTagAr: string;
  distanceFromLiwa: string;
  distanceFromLiwaAr: string;
  driveDuration: string;
  driveDurationAr: string;
  mapsQuery: string;
  description: string;
  descriptionAr: string;
  familyHighlight: string;
  familyHighlightAr: string;
  imageUrl?: string;
  lat?: number;
  lng?: number;
  mapX?: number;
  mapY?: number;
  mapRegionType?: 'island' | 'coast' | 'oasis' | 'desert';
}

export type BusinessCategory =
  | 'Al-Sadu & Textiles'
  | 'Dates & Date Pots'
  | 'Khoos Palm Craft'
  | 'Tallie Embroidery'
  | 'Dallah & Majlis'
  | 'Bukhoor & Oud'
  | 'Burqa & Leathercraft'
  | 'Falconry & Desert Gear'
  | 'Mandoos & Perfumery';

export const RAMSA_PRIVACY_POLICY_VERSION = '1.0';

export interface PrivacyConsentMetadata {
  privacyConsent: boolean;
  privacyPolicyVersion: string;
  consentTimestamp: string;
  language: 'en' | 'ar';
}

export type BusinessVerificationStatus = 'verified' | 'pending' | 'declined' | 'unverified';

export interface BusinessProduct {
  name: string;
  nameEn?: string;
  nameAr?: string;
  price: string;
  image?: string;
}

export interface BusinessContactChannels {
  phone?: string;
  whatsapp?: string;
  website?: string;
}

export interface PendingBusinessUpdate {
  businessName: string;
  arabicName?: string;
  familyOwner: string;
  town: string;
  category: BusinessCategory;
  offerings: string;
  products?: BusinessProduct[];
  photos?: string[];
  contact: string;
  contactChannels?: BusinessContactChannels;
  submittedAt: string;
  language?: 'en' | 'ar';
}

export interface PreviousApprovedBusinessData {
  businessName: string;
  arabicName?: string;
  businessNameEn?: string;
  familyOwner: string;
  familyOwnerAr?: string;
  familyOwnerEn?: string;
  town: string;
  category: BusinessCategory;
  offerings: string;
  offeringsAr?: string;
  offeringsEn?: string;
  products?: BusinessProduct[];
  photos?: string[];
  contact: string;
  contactChannels?: BusinessContactChannels;
  language?: 'en' | 'ar';
  moderatedAt?: string;
}

export interface FamilyBusiness {
  id: string;
  submissionId?: string;
  businessName: string;
  arabicName?: string;
  businessNameEn?: string;
  familyOwner: string;
  familyOwnerAr?: string;
  familyOwnerEn?: string;
  town: string;
  category: BusinessCategory;
  offerings: string;
  offeringsAr?: string;
  offeringsEn?: string;
  products?: BusinessProduct[];
  photos?: string[];
  contact: string;
  contactChannels?: BusinessContactChannels;
  verificationStatus?: BusinessVerificationStatus;
  verified?: boolean;
  hasPendingUpdate?: boolean;
  pendingUpdate?: PendingBusinessUpdate;
  previousApprovedData?: PreviousApprovedBusinessData;
  declineNote?: string;
  moderatedAt?: string;
  updatedAt?: string;
  createdAt: string;
  privacyConsent?: boolean;
  privacyPolicyVersion?: string;
  consentTimestamp?: string;
  language?: 'en' | 'ar';
  sellerPasscode?: string;
  hasSellerPasscode?: boolean;
}

export interface BusinessStatusLookupResult {
  businessName: string;
  arabicName?: string;
  familyOwner: string;
  town: string;
  category: BusinessCategory;
  offerings?: string;
  products?: BusinessProduct[];
  contact?: string;
  contactChannels?: BusinessContactChannels;
  submissionId?: string;
  verificationStatus: 'verified' | 'pending' | 'declined';
  verified: boolean;
  hasPendingUpdate?: boolean;
  pendingUpdate?: PendingBusinessUpdate;
  hasPreviousApprovedData?: boolean;
  declineNote?: string;
  createdAt: string;
  moderatedAt?: string;
  updatedAt?: string;
  hasSellerPasscode?: boolean;
}

export interface VisitorSignup {
  id: string;
  name: string;
  contact: string;
  interests: string[];
  createdAt: string;
  sourceCraft?: string;
  moderationStatus?: 'pending' | 'approved' | 'rejected';
  privacyConsent?: boolean;
  privacyPolicyVersion?: string;
  consentTimestamp?: string;
  language?: 'en' | 'ar';
}

export interface ScanLog {
  id: string;
  craftId: CraftId;
  craftTitle: string;
  method: 'camera' | 'simulation';
  observedDetails?: string;
  createdAt: string;
}

export interface CraftBadgeMeta {
  craftId: CraftId;
  title: string;
  arabicTitle: string;
  subtitle: string;
  arabicSubtitle: string;
  description: string;
  arabicDescription: string;
  accentHex: string;
  darkAccentHex: string;
}

export interface MakerInteractionStats {
  profileViews: number;
}

export type MilestoneTier = 4 | 8 | 12;

export type CraftCursorId = 'default' | 'dallah' | 'al-sadu' | 'khoos' | 'mabkhara';

export interface MilestoneUnlockCounts {
  tier4: number;
  tier8: number;
  tier12: number;
}

export interface CertificateRecipient {
  id: string;
  displayName: string;
  completionDateIso: string;
  milestoneStatus: string;
  milestonesCompleted: number;
  totalMilestones: number;
  exploredCraftsCount: number;
  savedRoutesCount: number;
  language?: 'en' | 'ar';
  theme?: 'light' | 'dark';
  consentGiven?: boolean;
}

export interface DashboardState {
  totalScans: number;
  traditionalSouqScans?: number;
  traditionalCraftViews?: number;
  totalBadgesEarned: number;
  earnedBadgeIds: CraftId[];
  savedCraftIds: CraftId[];
  craftScanCounts: Record<CraftId, number>;
  savedRouteIds: string[];
  savedBusinessIds?: string[];
  routeSaveCounts: Record<string, number>;
  recentSignups: VisitorSignup[];
  recentScans: ScanLog[];
  familyBusinesses: FamilyBusiness[];
  dismissedBusinessKeys?: string[];
  makerProfileViews?: number;
  makerStats?: Record<string, MakerInteractionStats>;
  ramsaYouthCount?: number;
  totalYouthTasksCompleted?: number;
  totalVolunteeringHours?: number;
  milestoneUnlockCounts?: MilestoneUnlockCounts;
  certificateRecipients?: CertificateRecipient[];
}

export interface IdentifyCraftResponse {
  recognized: boolean;
  craftId: CraftId | null;
  confidence: string;
  observedDetails: string;
  dashboard: DashboardState;
}

export type MemoryCraftTag =
  | 'Al-Sadu'
  | 'Khoos'
  | 'Arabic Coffee'
  | 'Liwa Dates'
  | 'Tallie'
  | 'Al-Mandoos'
  | 'Bukhoor & Mabkhara'
  | 'General Heritage';

export interface HeritageMemory {
  id: string;
  authorName: string;
  town: string;
  craftTag: MemoryCraftTag;
  language: 'ar' | 'en';
  text: string;
  hearts: number;
  reports: number;
  approved: boolean;
  createdAt: string;
  privacyConsent?: boolean;
  privacyPolicyVersion?: string;
  consentTimestamp?: string;
  consentLanguage?: 'en' | 'ar';
}

export type YouthHeritageIconId =
  | 'sadu-star'
  | 'brass-dallah'
  | 'palm-frond'
  | 'desert-dune'
  | 'heritage-lantern'
  | 'woven-loom';

export type YouthSchoolLevel =
  | 'middle-school'
  | 'high-school'
  | 'university'
  | 'community-youth';

export type YouthTaskFrequency = 'weekly' | 'daily';

export interface YouthAmbassador {
  docId?: string;
  ambassadorId: string;
  displayName: string;
  email?: string;
  schoolLevel: YouthSchoolLevel;
  heritageIcon: YouthHeritageIconId;
  pin: string;
  coins: number;
  tasksCompleted: number;
  volunteeringHours?: number;
  certificateDisplayName?: string;
  certificateNameLocked?: boolean;
  certificateClaimedAt?: string;
  claimedTaskCycles: Record<string, string>;
  weeklySubmissions?: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export type YouthRequestCategory =
  | 'craft-info'
  | 'souq-navigation'
  | 'maker-story'
  | 'general-guide';

export type YouthRequestStatus =
  | 'pending_review'
  | 'open'
  | 'answered'
  | 'rejected'
  | 'flagged';

export interface YouthHelpRequest {
  id: string;
  category: YouthRequestCategory;
  questionText: string;
  requesterName: string;
  language: 'en' | 'ar';
  status: YouthRequestStatus;
  flagsCount: number;
  approvedResponseCount: number;
  createdAt: string;
  updatedAt: string;
}

export type YouthSubmissionStatus =
  | 'pending_review'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'flagged';
export type YouthSubmissionType =
  | 'request-response'
  | 'heritage-contribution'
  | 'verified-tip';

export interface YouthSubmission {
  id: string;
  ambassadorId: string;
  ambassadorName: string;
  ambassadorIcon: YouthHeritageIconId;
  submissionType: YouthSubmissionType;
  requestId?: string;
  requestCategory?: YouthRequestCategory;
  requestExcerpt?: string;
  craftId?: CraftId;
  cycleKey?: string;
  responseText: string;
  weekKey: string;
  coinReward: number;
  status: YouthSubmissionStatus;
  flagsCount: number;
  coinsAwarded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface YouthRedemptionRecord {
  id: string;
  ambassadorId: string;
  ambassadorName: string;
  redemptionType: 'volunteering-hours';
  rewardTitle: string;
  hoursCredited: number;
  coinsSpent: number;
  status: 'logged';
  createdAt: string;
}

export interface YouthCertificateRequestRecord {
  id: string;
  ambassadorId: string;
  displayName: string;
  email: string;
  volunteeringHours: number;
  status: 'pending' | 'issued';
  certificateNameLocked?: boolean;
  certificateNameKey?: string;
  lockedAt?: string;
  createdAt: string;
}

