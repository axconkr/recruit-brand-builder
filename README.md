# Recruit Brand Builder

채용 브랜드 사이트 구축을 위한 설문 앱입니다. 고객에게 소크라테스식 질문을 통해 홈페이지 제작에 필요한 정보를 수집합니다.

## 주요 기능

- 5단계 설문 (목표수립 → 정보구조 → 톤&디자인 → 카피라이팅 → 운영환경)
- Gemini AI를 활용한 문장 다듬기
- 설문 결과 자동으로 Google Sheets에 저장
- 업로드 파일 자동으로 Google Drive에 저장

## 로컬 실행

```bash
npm install
npm run dev
```

## 환경변수 설정

`.env.local` 파일 생성:

```env
GEMINI_API_KEY=your_gemini_api_key
GOOGLE_SERVICE_ACCOUNT_KEY={"type":"service_account",...}
GOOGLE_DRIVE_FOLDER_ID=optional_parent_folder_id
```

## Google Cloud 설정

1. [Google Cloud Console](https://console.cloud.google.com/)에서 프로젝트 생성
2. Google Sheets API, Google Drive API 활성화
3. Service Account 생성 → JSON 키 다운로드
4. JSON 키 내용을 `GOOGLE_SERVICE_ACCOUNT_KEY` 환경변수에 설정

## Vercel 배포

1. GitHub에 푸시
2. Vercel에서 Import
3. Environment Variables 설정:
   - `GEMINI_API_KEY`
   - `GOOGLE_SERVICE_ACCOUNT_KEY`
   - `GOOGLE_DRIVE_FOLDER_ID` (선택사항)

## 기술 스택

- React 19 + TypeScript
- Vite
- Tailwind CSS (CDN)
- Vercel Serverless Functions
- Google APIs (Sheets, Drive)
