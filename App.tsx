import React, { useState, useRef } from 'react';
import { SurveyData, UploadedFile } from './types';
import { STEPS, INTRO_ITEM_OPTIONS } from './constants';
import StepLayout from './components/StepLayout';
import InputGroup from './components/InputGroup';
import { submitSurveyToGoogleSheets, uploadFileToGoogleDrive } from './services/googleApiService';

interface RealFile extends UploadedFile {
  file?: File;
}

const App: React.FC = () => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  
  const [resultUrls, setResultUrls] = useState<{
    spreadsheetUrl: string;
    driveUrl: string;
  } | null>(null);

  const pendingFilesRef = useRef<File[]>([]);
  
  const [formData, setFormData] = useState<SurveyData>({
    targetAudience: '',
    oneLineSlogan: '',
    companyPurpose: '',
    differentiators: ['', '', ''],
    introItems: [],
    businessCategoriesCount: '1',
    businessDescription: '',
    teamIntroStyle: 'none',
    teamProfileStatus: '',
    brandIntroType: 'none',
    brandDetailLevel: '',
    top5Welfare: ['', '', '', '', ''],
    welfareLayout: 'category',
    locations: '',
    locationDetails: [],
    officePhotosCount: '0',
    uploadedFiles: [],
    designTone: 'minimal',
    brandColors: '',
    photoStyle: 'friendly',
    interactionLevel: 'low',
    mobilePriority: 'slogan',
    copyStatus: 'none',
    forbiddenExpressions: '',
    languages: ['ko'],
    hostingPreference: 'vercel',
    applyButtonType: 'link',
    googleSheetUrl: '',
    googleDriveUrl: ''
  });

  const updateField = (field: keyof SurveyData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFilesSelected = (files: File[]) => {
    pendingFilesRef.current = [...pendingFilesRef.current, ...files];
    const uploadedFiles: UploadedFile[] = files.map(file => ({
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified
    }));
    updateField('uploadedFiles', [...formData.uploadedFiles, ...uploadedFiles]);
  };

  const handleRemoveFile = (index: number) => {
    pendingFilesRef.current = pendingFilesRef.current.filter((_, i) => i !== index);
    updateField('uploadedFiles', formData.uploadedFiles.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const folderName = `채용브랜드_${formData.oneLineSlogan?.slice(0, 20) || '무제'}_${new Date().toISOString().split('T')[0]}`;
      
      let driveUrl = '';
      if (pendingFilesRef.current.length > 0) {
        setUploadProgress({ current: 0, total: pendingFilesRef.current.length });
        
        for (let i = 0; i < pendingFilesRef.current.length; i++) {
          const result = await uploadFileToGoogleDrive(pendingFilesRef.current[i], folderName);
          driveUrl = result.folderUrl;
          setUploadProgress({ current: i + 1, total: pendingFilesRef.current.length });
        }
      }

      const { uploadedFiles, googleSheetUrl, googleDriveUrl, ...surveyDataToSubmit } = formData;
      const sheetResult = await submitSurveyToGoogleSheets(surveyDataToSubmit);

      setResultUrls({
        spreadsheetUrl: sheetResult.spreadsheetUrl,
        driveUrl: driveUrl || ''
      });

      setIsSubmitted(true);
    } catch (error) {
      console.error('Submit error:', error);
      setSubmitError(error instanceof Error ? error.message : '제출 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  const handleNext = () => {
    if (currentStepIndex < STEPS.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
      window.scrollTo(0, 0);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
      window.scrollTo(0, 0);
    }
  };

  const downloadCSV = () => {
    const headers = Object.keys(formData).join(',');
    const values = Object.values(formData).map(v => 
      Array.isArray(v) ? `"${JSON.stringify(v).replace(/"/g, '""')}"` : `"${v}"`
    ).join(',');
    
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + headers + "\n" + values;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `recruit_survey_${formData.oneLineSlogan.slice(0,10) || 'result'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = () => {
    const text = JSON.stringify(formData, null, 2);
    navigator.clipboard.writeText(text).then(() => {
      setCopyFeedback('JSON 복사 완료');
      setTimeout(() => setCopyFeedback(null), 2000);
    });
  };

  const renderFileUploader = () => {
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);

    const formatSize = (bytes: number) => {
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    return (
      <div className="flex flex-col gap-3">
        <label className="text-sm font-semibold text-gray-700">4. 사내환경 및 브랜드 사진</label>
        <p className="text-xs text-gray-400 -mt-1">추천: 사내 공간, 팀워크 활동, 브랜드 로고 등 (제출 시 자동으로 구글 드라이브에 업로드됩니다)</p>
        
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files) {
              handleFilesSelected(Array.from(e.dataTransfer.files));
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer ${
            isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-indigo-400 bg-white'
          }`}
        >
          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={(e) => {
              if (e.target.files) {
                handleFilesSelected(Array.from(e.target.files));
              }
            }}
            className="hidden"
          />
          <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mb-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <p className="text-sm font-medium text-gray-700">파일을 드래그하거나 클릭하여 추가</p>
          <p className="text-xs text-gray-400 mt-1">이미지, 로고, 팀 사진 등 (최대 20MB/개)</p>
        </div>

        {formData.uploadedFiles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
            {formData.uploadedFiles.map((file, idx) => (
              <div key={`${file.name}-${idx}`} className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl shadow-sm group">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="flex-shrink-0 w-8 h-8 bg-gray-50 rounded flex items-center justify-center text-gray-400">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"/></svg>
                  </div>
                  <div className="flex flex-col overflow-hidden">
                    <span className="text-xs font-semibold text-gray-700 truncate">{file.name}</span>
                    <span className="text-[10px] text-gray-400">{formatSize(file.size)}</span>
                  </div>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); handleRemoveFile(idx); }}
                  className="p-1 hover:text-red-500 text-gray-300 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderStepContent = () => {
    const step = STEPS[currentStepIndex];

    switch (step.id) {
      case 'goal':
        return (
          <StepLayout title={step.title} description={step.description}>
            <InputGroup
              label="1. 주요 타겟 지원자"
              placeholder="예: 3년차 이상의 시니어 개발자 및 신입 UI/UX 디자이너"
              value={formData.targetAudience}
              onChange={(val) => updateField('targetAudience', val)}
              helpText="신입/경력 중 어디가 중심인지 명확히 해주세요."
            />
            <InputGroup
              label="2. 핵심 슬로건 (10초 기억 유발)"
              placeholder="예: 세상을 더 가치 있게 만드는 기술, OO테크"
              value={formData.oneLineSlogan}
              onChange={(val) => updateField('oneLineSlogan', val)}
              aiContext="기업 미션/슬로건"
            />
            <InputGroup
              label="3. 우리 회사가 하는 일 (한 문장)"
              placeholder="예: 데이터를 통해 소상공인의 성장을 돕는 이커머스 솔루션"
              value={formData.companyPurpose}
              onChange={(val) => updateField('companyPurpose', val)}
              type="textarea"
              aiContext="기업 소개"
            />
            <div className="flex flex-col gap-3">
              <label className="text-sm font-semibold text-gray-700">4. 우리만의 차별점 Top 3</label>
              {formData.differentiators.map((diff, idx) => (
                <input
                  key={idx}
                  type="text"
                  placeholder={`${idx + 1}위 차별점`}
                  value={diff}
                  onChange={(e) => {
                    const newDiffs = [...formData.differentiators];
                    newDiffs[idx] = e.target.value;
                    updateField('differentiators', newDiffs);
                  }}
                  className="px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white transition-all"
                />
              ))}
            </div>
          </StepLayout>
        );

      case 'structure':
        return (
          <StepLayout title={step.title} description={step.description}>
            <div className="space-y-4">
              <label className="text-sm font-semibold text-gray-700 block">1. 회사소개 필수 항목</label>
              <div className="grid grid-cols-2 gap-3">
                {INTRO_ITEM_OPTIONS.map((item) => (
                  <label key={item} className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all ${formData.introItems.includes(item) ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-gray-100 hover:border-gray-300'}`}>
                    <input
                      type="checkbox"
                      className="hidden"
                      checked={formData.introItems.includes(item)}
                      onChange={() => {
                        const newItems = formData.introItems.includes(item)
                          ? formData.introItems.filter(i => i !== item)
                          : [...formData.introItems, item];
                        updateField('introItems', newItems);
                      }}
                    />
                    <span className={`w-4 h-4 rounded-sm border-2 flex items-center justify-center ${formData.introItems.includes(item) ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300'}`}>
                      {formData.introItems.includes(item) && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" d="M5 13l4 4L19 7" /></svg>}
                    </span>
                    <span className="text-sm font-medium">{item}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-sm font-semibold text-gray-700 block">2. 팀 소개 스타일</label>
              <div className="grid grid-cols-3 gap-3">
                {['org', 'people', 'none'].map((style) => (
                  <button
                    key={style}
                    onClick={() => updateField('teamIntroStyle', style)}
                    className={`p-4 rounded-xl border text-sm font-medium transition-all ${formData.teamIntroStyle === style ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-gray-100 text-gray-600'}`}
                  >
                    {style === 'org' ? '조직도 중심' : style === 'people' ? '사람(리더) 중심' : '준비 중'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-sm font-semibold text-gray-700">3. 복지 혜택 Top 5</label>
              {formData.top5Welfare.map((welfare, idx) => (
                <input
                  key={idx}
                  type="text"
                  placeholder={`${idx + 1}순위 복지`}
                  value={welfare}
                  onChange={(e) => {
                    const newWelfare = [...formData.top5Welfare];
                    newWelfare[idx] = e.target.value;
                    updateField('top5Welfare', newWelfare);
                  }}
                  className="px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white transition-all"
                />
              ))}
            </div>

            <div className="pt-6 border-t border-gray-100">
              {renderFileUploader()}
            </div>
          </StepLayout>
        );

      case 'design':
        return (
          <StepLayout title={step.title} description={step.description}>
            <div className="space-y-6">
              <label className="text-sm font-semibold text-gray-700 block">1. 디자인 톤앤매너</label>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { id: 'minimal', label: '미니멀 & 큰 이미지', desc: '레퍼런스와 유사한 깔끔한 느낌' },
                  { id: 'tech', label: '테크 & 사이버', desc: '강력한 기술력을 보여주는 느낌' },
                  { id: 'warm', label: '따뜻함 & 감성', desc: '사람 중심의 친근한 느낌' },
                  { id: 'clean', label: '정돈 & 정적', desc: '공공기관 수준의 신뢰감 있는 느낌' }
                ].map((tone) => (
                  <button
                    key={tone.id}
                    onClick={() => updateField('designTone', tone.id)}
                    className={`text-left p-4 rounded-xl border transition-all ${formData.designTone === tone.id ? 'border-indigo-600 ring-1 ring-indigo-600 bg-indigo-50' : 'border-gray-100 bg-white hover:border-gray-300'}`}
                  >
                    <div className="font-bold text-gray-900 mb-1">{tone.label}</div>
                    <div className="text-xs text-gray-500">{tone.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <InputGroup
              label="2. 메인 컬러 (혹은 업종 느낌)"
              placeholder="예: 네이비, 화이트, 딥블루 혹은 기업 CI 컬러"
              value={formData.brandColors}
              onChange={(val) => updateField('brandColors', val)}
            />

            <div className="space-y-4">
              <label className="text-sm font-semibold text-gray-700 block">3. 애니메이션/스크롤 인터랙션</label>
              <div className="flex gap-4">
                <button
                  onClick={() => updateField('interactionLevel', 'high')}
                  className={`flex-1 py-3 rounded-xl border text-sm font-medium transition-all ${formData.interactionLevel === 'high' ? 'bg-indigo-600 text-white' : 'bg-white border-gray-100'}`}
                >
                  감성적이고 동적임
                </button>
                <button
                  onClick={() => updateField('interactionLevel', 'low')}
                  className={`flex-1 py-3 rounded-xl border text-sm font-medium transition-all ${formData.interactionLevel === 'low' ? 'bg-indigo-600 text-white' : 'bg-white border-gray-100'}`}
                >
                  차분하고 정돈됨
                </button>
              </div>
            </div>
          </StepLayout>
        );

      case 'copy':
        return (
          <StepLayout title={step.title} description={step.description}>
             <div className="space-y-4">
              <label className="text-sm font-semibold text-gray-700 block">1. 문구(카피) 준비 상태</label>
              <div className="space-y-2">
                {[
                  { id: 'ready', label: '이미 초안이 모두 있음' },
                  { id: 'need_help', label: '질문을 통해 정리 및 카피라이팅 희망' },
                  { id: 'none', label: '백지 상태 (기획부터 필요)' }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => updateField('copyStatus', opt.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${formData.copyStatus === opt.id ? 'border-indigo-600 bg-indigo-50' : 'border-gray-100 bg-white'}`}
                  >
                    <span className="text-sm font-medium">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <InputGroup
              label="2. 금지/주의 표현"
              placeholder="예: 매출액 비공개, 특정 고객사 이름 노출 금지 등"
              type="textarea"
              value={formData.forbiddenExpressions}
              onChange={(val) => updateField('forbiddenExpressions', val)}
            />
          </StepLayout>
        );

      case 'logistics':
        return (
          <StepLayout title={step.title} description={step.description}>
            <div className="space-y-8">
              <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-3xl shadow-sm">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-indigo-900 mb-1">자동 저장 기능</h4>
                    <p className="text-xs text-indigo-700 leading-relaxed">
                      설문 완료 시 결과가 <b>새로운 구글 시트</b>로 자동 생성되고, 
                      업로드한 파일은 <b>구글 드라이브 폴더</b>에 자동 저장됩니다.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-gray-100">
                <label className="text-sm font-semibold text-gray-700 block">지원 언어 선택</label>
                <div className="flex gap-4">
                  {['한국어 전용', '영문 병기 (다국어)'].map((lang, idx) => (
                    <button
                      key={lang}
                      onClick={() => updateField('languages', idx === 0 ? ['ko'] : ['ko', 'en'])}
                      className={`flex-1 py-4 rounded-xl border text-sm font-medium transition-all ${formData.languages.length === (idx + 1) ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'bg-white border-gray-100'}`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-semibold text-gray-700 block">최종 지원 버튼 연결</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: 'link', label: '채용 공고 링크' },
                    { id: 'email', label: '이메일 접수' },
                    { id: 'chat', label: '오픈채팅/카톡' },
                    { id: 'none', label: '안내만 제공' }
                  ].map((btn) => (
                    <button
                      key={btn.id}
                      onClick={() => updateField('applyButtonType', btn.id)}
                      className={`py-3 px-4 rounded-xl border text-sm font-medium transition-all ${formData.applyButtonType === btn.id ? 'border-indigo-600 bg-indigo-50' : 'border-gray-100 bg-white'}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </StepLayout>
        );

      default:
        return null;
    }
  };

  if (isSubmitted && resultUrls) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 pb-24">
        <div className="max-w-2xl w-full">
          <div className="text-center mb-12">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-3xl font-extrabold text-gray-900 mb-3">설문 제출 완료!</h1>
            <p className="text-gray-500">모든 답변이 구글 시트에 저장되었습니다.</p>
          </div>

          <div className="space-y-6">
            {resultUrls.driveUrl && (
              <div className="bg-indigo-600 rounded-3xl p-8 text-white shadow-xl shadow-indigo-100 overflow-hidden relative">
                <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                  <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                </div>
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-white/20 text-xs">1</span>
                  에셋 업로드 완료
                </h3>
                <p className="text-sm text-indigo-100 leading-relaxed mb-6">
                  {formData.uploadedFiles.length}개의 파일이 구글 드라이브에 업로드되었습니다.
                </p>
                <a 
                  href={resultUrls.driveUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-white text-indigo-600 px-6 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-all shadow-lg active:scale-95"
                >
                  구글 드라이브 폴더 열기
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                </a>
              </div>
            )}

            <div className="bg-gray-50 rounded-3xl p-8 border border-gray-100">
               <h3 className="text-gray-900 font-bold mb-4 flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-200 text-xs">{resultUrls.driveUrl ? '2' : '1'}</span>
                설문 결과 확인
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <button onClick={downloadCSV} className="flex flex-col items-start gap-1 p-4 bg-white border border-gray-200 rounded-2xl hover:border-indigo-400 transition-all group">
                   <span className="text-xs font-bold text-gray-400 group-hover:text-indigo-600 transition-colors uppercase tracking-widest">Local Backup</span>
                   <span className="text-sm font-bold text-gray-700">CSV 데이터 다운로드</span>
                </button>
                <button onClick={copyToClipboard} className="flex flex-col items-start gap-1 p-4 bg-white border border-gray-200 rounded-2xl hover:border-indigo-400 transition-all group">
                   <span className="text-xs font-bold text-gray-400 group-hover:text-indigo-600 transition-colors uppercase tracking-widest">Raw Data</span>
                   <span className="text-sm font-bold text-gray-700">{copyFeedback || 'JSON 결과값 복사'}</span>
                </button>
              </div>
              
              <div className="p-4 bg-white border border-gray-100 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-50 text-green-600 rounded flex items-center justify-center">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zM6 20V4h7v5h5v11H6z"/></svg>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-tighter">Google Sheet</span>
                    <span className="text-sm font-medium text-gray-700 truncate max-w-[200px]">설문 결과</span>
                  </div>
                </div>
                <a href={resultUrls.spreadsheetUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-indigo-600 hover:underline">시트 열기</a>
              </div>
            </div>
          </div>
          
          <div className="mt-12 text-center">
            <button 
              onClick={() => window.location.reload()}
              className="text-gray-400 text-sm font-medium hover:text-indigo-600 transition-colors"
            >
              처음부터 다시 작성하기
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-gray-900 flex flex-col">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold shadow-md shadow-indigo-100">B</div>
            <h1 className="font-bold text-xl tracking-tight">Recruit Brand Builder</h1>
          </div>
          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">
            Step {currentStepIndex + 1} / {STEPS.length}
          </div>
        </div>
        <div className="w-full h-1 bg-gray-100">
          <div 
            className="h-full bg-indigo-600 transition-all duration-700 ease-in-out"
            style={{ width: `${((currentStepIndex + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12">
        <div className="mb-12 flex items-center gap-3 overflow-x-auto pb-4 scrollbar-hide no-scrollbar">
          {STEPS.map((step, idx) => (
            <React.Fragment key={step.id}>
              <div 
                className={`flex-shrink-0 text-sm font-bold transition-all ${
                  idx === currentStepIndex ? 'text-indigo-600 scale-105' : idx < currentStepIndex ? 'text-gray-900' : 'text-gray-300'
                }`}
              >
                {step.title}
              </div>
              {idx < STEPS.length - 1 && <div className="h-px w-6 bg-gray-200" />}
            </React.Fragment>
          ))}
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 md:p-12 mb-24 transition-all">
          {renderStepContent()}
        </div>

        {submitError && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg z-50">
            {submitError}
          </div>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-100 py-5 px-6 z-40">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <button
            onClick={handlePrev}
            disabled={currentStepIndex === 0 || isSubmitting}
            className="px-6 py-3 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 disabled:opacity-0 transition-all"
          >
            이전 단계
          </button>
          <button
            onClick={handleNext}
            disabled={isSubmitting}
            className="px-12 py-3.5 bg-gray-900 text-white rounded-2xl font-bold hover:bg-gray-800 transition-all shadow-xl shadow-gray-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {uploadProgress ? `업로드 중 (${uploadProgress.current}/${uploadProgress.total})` : '저장 중...'}
              </>
            ) : (
              currentStepIndex === STEPS.length - 1 ? '모든 항목 제출' : '다음 단계'
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};

export default App;
