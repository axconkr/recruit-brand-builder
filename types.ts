
export interface UploadedFile {
  name: string;
  size: number;
  type: string;
  lastModified: number;
}

export interface SurveyData {
  // 1. Goal
  targetAudience: string;
  oneLineSlogan: string;
  companyPurpose: string;
  differentiators: string[];
  
  // 2. Structure
  introItems: string[];
  businessCategoriesCount: string;
  businessDescription: string;
  teamIntroStyle: 'org' | 'people' | 'none';
  teamProfileStatus: string;
  brandIntroType: 'company' | 'product' | 'none';
  brandDetailLevel: string;
  top5Welfare: string[];
  welfareLayout: 'list' | 'category';
  locations: string;
  locationDetails: string[];
  officePhotosCount: string;
  uploadedFiles: UploadedFile[]; // Tracked files for Drive upload
  
  // 3. Tone & Design
  designTone: string;
  brandColors: string;
  photoStyle: string;
  interactionLevel: 'high' | 'low';
  mobilePriority: 'slogan' | 'image';
  
  // 4. Copy
  copyStatus: string;
  forbiddenExpressions: string;
  
  // 5. Logistics
  languages: string[];
  hostingPreference: string;
  applyButtonType: string;
  googleSheetUrl: string;
  googleDriveUrl: string;
}

export type StepKey = 'goal' | 'structure' | 'design' | 'copy' | 'logistics';

export interface StepConfig {
  id: StepKey;
  title: string;
  description: string;
}
