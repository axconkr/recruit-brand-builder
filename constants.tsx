
import React from 'react';
import { StepConfig } from './types';

export const STEPS: StepConfig[] = [
  { id: 'goal', title: '목표 수립', description: '브랜드의 핵심 가치와 대상을 정의합니다.' },
  { id: 'structure', title: '정보 구조', description: '사이트에 담길 구체적인 항목을 결정합니다.' },
  { id: 'design', title: '톤 & 디자인', description: '시각적 무드와 사용자 경험을 설정합니다.' },
  { id: 'copy', title: '카피라이팅', description: '메시지의 준비도와 가이드를 확인합니다.' },
  { id: 'logistics', title: '운영 환경', description: '기술적 요구사항과 배포 환경을 체크합니다.' },
];

export const INTRO_ITEM_OPTIONS = [
  '연혁', '비전/미션', '사업영역', '성과/지표', '주요 고객사', '인증/수상'
];

export const WELFARE_CATEGORIES = [
  '보상/금전', '성장/교육', '근무환경', '가족지원', '휴가/휴식'
];
