import type { VercelRequest, VercelResponse } from '@vercel/node';
import { google } from 'googleapis';

interface SurveyData {
  targetAudience: string;
  oneLineSlogan: string;
  companyPurpose: string;
  differentiators: string[];
  introItems: string[];
  businessCategoriesCount: string;
  businessDescription: string;
  teamIntroStyle: string;
  teamProfileStatus: string;
  brandIntroType: string;
  brandDetailLevel: string;
  top5Welfare: string[];
  welfareLayout: string;
  locations: string;
  locationDetails: string[];
  officePhotosCount: string;
  designTone: string;
  brandColors: string;
  photoStyle: string;
  interactionLevel: string;
  mobilePriority: string;
  copyStatus: string;
  forbiddenExpressions: string;
  languages: string[];
  hostingPreference: string;
  applyButtonType: string;
}

function getGoogleAuth() {
  const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY || '{}');
  
  return new google.auth.GoogleAuth({
    credentials,
    scopes: [
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/drive',
    ],
  });
}

async function createSpreadsheetWithData(data: SurveyData): Promise<{ spreadsheetUrl: string; spreadsheetId: string }> {
  const auth = getGoogleAuth();
  const sheets = google.sheets({ version: 'v4', auth });
  const drive = google.drive({ version: 'v3', auth });

  const timestamp = new Date().toISOString().split('T')[0];
  const title = `채용브랜드_설문결과_${data.oneLineSlogan?.slice(0, 20) || '무제'}_${timestamp}`;

  const spreadsheet = await sheets.spreadsheets.create({
    requestBody: {
      properties: { title },
      sheets: [{ properties: { title: '설문 결과' } }],
    },
  });

  const spreadsheetId = spreadsheet.data.spreadsheetId!;

  const headers = [
    '제출일시', '주요 타겟 지원자', '핵심 슬로건', '회사가 하는 일',
    '차별점 1위', '차별점 2위', '차별점 3위', '회사소개 필수 항목',
    '사업 카테고리 수', '사업 설명', '팀 소개 스타일', '팀 프로필 상태',
    '브랜드 소개 유형', '브랜드 상세 수준',
    '복지 1순위', '복지 2순위', '복지 3순위', '복지 4순위', '복지 5순위',
    '복지 레이아웃', '위치', '위치 상세', '사무실 사진 수',
    '디자인 톤', '브랜드 컬러', '사진 스타일', '인터랙션 레벨', '모바일 우선순위',
    '카피 상태', '금지 표현', '지원 언어', '호스팅 선호', '지원 버튼 유형',
  ];

  const values = [
    new Date().toLocaleString('ko-KR'),
    data.targetAudience,
    data.oneLineSlogan,
    data.companyPurpose,
    data.differentiators?.[0] || '',
    data.differentiators?.[1] || '',
    data.differentiators?.[2] || '',
    data.introItems?.join(', ') || '',
    data.businessCategoriesCount,
    data.businessDescription,
    data.teamIntroStyle,
    data.teamProfileStatus,
    data.brandIntroType,
    data.brandDetailLevel,
    data.top5Welfare?.[0] || '',
    data.top5Welfare?.[1] || '',
    data.top5Welfare?.[2] || '',
    data.top5Welfare?.[3] || '',
    data.top5Welfare?.[4] || '',
    data.welfareLayout,
    data.locations,
    data.locationDetails?.join(', ') || '',
    data.officePhotosCount,
    data.designTone,
    data.brandColors,
    data.photoStyle,
    data.interactionLevel,
    data.mobilePriority,
    data.copyStatus,
    data.forbiddenExpressions,
    data.languages?.join(', ') || '',
    data.hostingPreference,
    data.applyButtonType,
  ];

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: '설문 결과!A1',
    valueInputOption: 'RAW',
    requestBody: { values: [headers, values] },
  });

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        {
          repeatCell: {
            range: { sheetId: 0, startRowIndex: 0, endRowIndex: 1 },
            cell: {
              userEnteredFormat: {
                backgroundColor: { red: 0.2, green: 0.4, blue: 0.9 },
                textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
              },
            },
            fields: 'userEnteredFormat(backgroundColor,textFormat)',
          },
        },
        {
          autoResizeDimensions: {
            dimensions: { sheetId: 0, dimension: 'COLUMNS', startIndex: 0, endIndex: headers.length },
          },
        },
      ],
    },
  });

  if (process.env.GOOGLE_DRIVE_FOLDER_ID) {
    await drive.files.update({
      fileId: spreadsheetId,
      addParents: process.env.GOOGLE_DRIVE_FOLDER_ID,
      fields: 'id, parents',
    });
  }

  await drive.permissions.create({
    fileId: spreadsheetId,
    requestBody: { role: 'reader', type: 'anyone' },
  });

  return {
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}`,
    spreadsheetId,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const surveyData: SurveyData = req.body;

    if (!process.env.GOOGLE_SERVICE_ACCOUNT_KEY) {
      return res.status(500).json({ error: 'Google Service Account not configured' });
    }

    const result = await createSpreadsheetWithData(surveyData);

    return res.status(200).json({
      success: true,
      message: '설문 결과가 구글 시트에 저장되었습니다.',
      ...result,
    });
  } catch (error) {
    console.error('Survey submission error:', error);
    return res.status(500).json({
      error: 'Failed to save survey data',
      details: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
