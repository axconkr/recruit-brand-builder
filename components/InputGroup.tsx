
import React, { useState } from 'react';
import { refineTextWithAI } from '../services/geminiService';

interface InputGroupProps {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (val: string) => void;
  type?: 'text' | 'textarea';
  helpText?: string;
  aiContext?: string;
}

const InputGroup: React.FC<InputGroupProps> = ({ 
  label, 
  placeholder, 
  value, 
  onChange, 
  type = 'text', 
  helpText,
  aiContext 
}) => {
  const [isRefining, setIsRefining] = useState(false);

  const handleAIRefine = async () => {
    if (!value || isRefining) return;
    setIsRefining(true);
    const refined = await refineTextWithAI(value, aiContext || label);
    onChange(refined);
    setIsRefining(false);
  };

  return (
    <div className="flex flex-col gap-2 group">
      <div className="flex justify-between items-end">
        <label className="text-sm font-semibold text-gray-700">{label}</label>
        {aiContext && (
          <button
            onClick={handleAIRefine}
            disabled={isRefining || !value}
            className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 disabled:opacity-50 transition-colors font-medium"
          >
            {isRefining ? (
              <span className="flex items-center gap-1">
                <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                다듬는 중...
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                AI 문장 다듬기
              </span>
            )}
          </button>
        )}
      </div>
      
      {type === 'text' ? (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-white"
        />
      ) : (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all placeholder:text-gray-400 bg-white resize-none"
        />
      )}
      
      {helpText && <p className="text-xs text-gray-400 mt-1">{helpText}</p>}
    </div>
  );
};

export default InputGroup;
