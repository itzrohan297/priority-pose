export type Gender = "male" | "female" | "unisex";
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type CameraAngle = "front" | "side" | "three-quarter" | "overhead" | "low-angle";
export type CameraDistance = "close-up" | "medium" | "full-body" | "environmental";

export interface PoseCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  poseCount?: number;
}

export interface PoseLandmark {
  name: string;
  x: number; // normalized 0-1
  y: number; // normalized 0-1
  z?: number; // depth, normalized
  visibility?: number;
}

export interface PoseBodyInstructions {
  headDirection: string;
  shoulderPosition: string;
  armPosition: string;
  handPlacement: string;
  torsoPosition: string;
  hipPosition: string;
  legPosition: string;
  footPlacement: string;
  facialExpression: string;
  weightDistribution?: string;
}

export interface Pose {
  id: string;
  slug: string;
  name: string;
  description: string;
  gender: Gender;
  categories: string[];
  outfitTags: string[];
  occasion: string[];
  difficulty: Difficulty;
  cameraAngle: CameraAngle;
  cameraDistance: CameraDistance;
  lightingTips: string;
  backgroundSuggestions: string;
  bodyInstructions: PoseBodyInstructions;
  stepByStep: string[];
  commonMistakes: string[];
  photographerInstructions: string;
  tags: string[];
  featured: boolean;
  trending: boolean;
  svgIllustration?: string;
  imageUrl?: string;
  landmarks?: PoseLandmark[];
  similarPoseIds?: string[];
  viewCount?: number;
  saveCount?: number;
}

export interface PoseCollection {
  id: string;
  slug: string;
  name: string;
  description: string;
  coverImage?: string;
  poseCount: number;
  featured: boolean;
  tags: string[];
}

export interface OutfitFilter {
  topwear?: string;
  bottomwear?: string;
  style?: string;
  color?: string;
  occasion?: string;
}

export interface SearchFilters {
  query?: string;
  gender?: Gender | "";
  categories?: string[];
  difficulty?: Difficulty | "";
  occasion?: string[];
  outfitTags?: string[];
  cameraAngle?: CameraAngle | "";
  cameraDistance?: CameraDistance | "";
  featured?: boolean;
  trending?: boolean;
}

export interface AIRecommendationRequest {
  userQuery: string;
  filters?: SearchFilters;
  limit?: number;
}

export interface AIRecommendationResponse {
  poses: Pose[];
  reasoning: string;
  suggestedFilters: SearchFilters;
  aiAvailable: boolean;
  fallback?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName?: string;
  avatarUrl?: string;
  genderPreference?: Gender;
  outfitPreferences?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SavedPose {
  id: string;
  userId: string;
  poseId: string;
  pose?: Pose;
  createdAt: string;
}

export interface SearchHistoryItem {
  id: string;
  userId?: string;
  query: string;
  filters?: SearchFilters;
  resultCount: number;
  createdAt: string;
}

export interface PhotoSession {
  id: string;
  userId: string;
  poseId: string;
  pose?: Pose;
  photoUrl?: string;
  matchScore?: number;
  createdAt: string;
}

export interface PoseMatchResult {
  score: number; // 0-100
  feedback: PoseFeedback[];
  aligned: boolean;
}

export interface PoseFeedback {
  joint: string;
  instruction: string;
  severity: "info" | "warning" | "critical";
}

export interface CameraState {
  active: boolean;
  stream: MediaStream | null;
  facing: "user" | "environment";
  permission: "granted" | "denied" | "prompt" | "unknown";
  error: string | null;
}

// ─── Festival Types ────────────────────────────────────────────────────────────

export type FestivalRegion =
  | "india-north" | "india-south" | "india-east" | "india-west" | "india-central"
  | "south-asia" | "east-asia" | "southeast-asia" | "middle-east"
  | "europe" | "north-america" | "latin-america" | "africa" | "global";

export type FestivalCategory =
  | "religious" | "cultural" | "harvest" | "seasonal" | "national"
  | "lights" | "colours" | "music-dance" | "family" | "love";

export interface FestivalOutfitRecommendation {
  gender: "male" | "female" | "unisex";
  traditional: string[];
  modern: string[];
  colours: string[];
  accessories?: string[];
  notes?: string;
}

export interface FestivalPose {
  id: string;
  name: string;
  description: string;
  gender: "male" | "female" | "unisex" | "couple" | "group";
  props?: string[];
  background?: string;
  cameraAngle?: string;
  expression?: string;
  linkedPoseSlug?: string; // links to existing Pose record
}

export interface FestivalDateInfo {
  /** ISO date string for the current/next occurrence, or null if variable */
  date: string | null;
  /** true if this date changes yearly based on lunar/religious calendar */
  isVariable: boolean;
  /** Human-readable note about when it occurs */
  note: string;
  month?: number; // 1-12 typical Gregorian month
}

export interface Festival {
  id: string;
  slug: string;
  name: string;
  localName?: string;
  description: string;
  longDescription: string;
  region: FestivalRegion[];
  country: string[];
  category: FestivalCategory[];
  dateInfo: FestivalDateInfo;
  outfitRecommendations: FestivalOutfitRecommendation[];
  poses: FestivalPose[];
  photographyTips: string[];
  lightingTips: string;
  backgroundSuggestions: string[];
  cameraAngleSuggestions: string[];
  accessories: string[];
  tags: string[];
  featured: boolean;
  emoji?: string;
  coverColor?: string;
}
