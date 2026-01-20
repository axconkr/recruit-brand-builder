
import React from 'react';

interface StepLayoutProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

const StepLayout: React.FC<StepLayoutProps> = ({ title, description, children }) => {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8 border-b border-gray-100 pb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{title}</h2>
        <p className="text-gray-500">{description}</p>
      </div>
      <div className="space-y-10">
        {children}
      </div>
    </div>
  );
};

export default StepLayout;
