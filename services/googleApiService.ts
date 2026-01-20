import { SurveyData, UploadedFile } from '../types';

const API_BASE_URL = import.meta.env.PROD ? '' : '';

interface SubmitSurveyResponse {
  success: boolean;
  message: string;
  spreadsheetUrl: string;
  spreadsheetId: string;
}

interface UploadFileResponse {
  success: boolean;
  message: string;
  fileId: string;
  fileUrl: string;
  folderUrl: string;
}

export async function submitSurveyToGoogleSheets(
  surveyData: Omit<SurveyData, 'uploadedFiles' | 'googleSheetUrl' | 'googleDriveUrl'>
): Promise<SubmitSurveyResponse> {
  const response = await fetch(`${API_BASE_URL}/api/submit-survey`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(surveyData),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to submit survey');
  }

  return response.json();
}

export async function uploadFileToGoogleDrive(
  file: File,
  folderName?: string
): Promise<UploadFileResponse> {
  const fileData = await fileToBase64(file);

  const response = await fetch(`${API_BASE_URL}/api/upload-file`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      fileData,
      mimeType: file.type,
      folderName,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to upload file');
  }

  return response.json();
}

export async function uploadMultipleFilesToGoogleDrive(
  files: File[],
  folderName?: string,
  onProgress?: (completed: number, total: number) => void
): Promise<UploadFileResponse[]> {
  const results: UploadFileResponse[] = [];
  
  for (let i = 0; i < files.length; i++) {
    const result = await uploadFileToGoogleDrive(files[i], folderName);
    results.push(result);
    onProgress?.(i + 1, files.length);
  }
  
  return results;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
