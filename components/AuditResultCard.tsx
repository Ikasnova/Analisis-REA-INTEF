import React, { useState } from 'react';
import { CriterionResult, Language } from '../types';
import StatusBadge from './StatusBadge';
import { translations } from '../utils/translations';

interface Props {
  result: CriterionResult;
  language: Language;
  forceExpand?: boolean;
}

const AuditResultCard: React.FC<Props> = ({ result, language, forceExpand = false }) => {
  const [expandedLocal, setExpandedLocal] = useState(false);
  const t = translations[language];
  const isExpanded = expandedLocal || forceExpand;

  return (
    <div className="bg-white rounded border mb-2 break-inside-avoid shadow-sm print:shadow-none print:border-gray-300 print:mb-1">
      {/* Header */}
      <div 
        className="px-3 py-2 flex items-center justify-between cursor-pointer hover:bg-gray-50 print:py-1 print:px-2"
        onClick={() => setExpandedLocal(!expandedLocal)}
      >
        <div className="flex items-center space-x-2">
          <span className="font-bold text-sm text-gray-800 print:text-xs">{result.name}</span>
        </div>
        <div className="flex items-center space-x-2">
          <StatusBadge status={result.status} language={language} />
          {!forceExpand && (
            <svg className={`w-4 h-4 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          )}
        </div>
      </div>
      
      {/* Content */}
      <div className={`${isExpanded ? 'block' : 'hidden'} px-3 pb-3 print:block print:px-2 print:pb-1`}>
        <div className="text-xs text-gray-600 italic mb-2 print:mb-1 print:leading-tight">{result.observation}</div>
        
        {/* Items Table */}
        <table className="min-w-full text-xs print:text-[9px]">
          <tbody className="divide-y divide-gray-100">
            {result.items && result.items.map((item, idx) => (
              <tr key={idx} className={item.pass ? '' : 'bg-red-50 print:bg-transparent'}>
                <td className="py-1 w-4 align-top">
                  {item.pass ? (
                    <span className="text-green-500 font-bold">✓</span>
                  ) : (
                    <span className="text-red-500 font-bold">✗</span>
                  )}
                </td>
                <td className="py-1 pr-2 align-top font-medium text-gray-700">
                  {item.label}
                </td>
                <td className="py-1 text-gray-500 align-top print:hidden">
                  {item.details}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Suggestions - Hidden on print to save space if needed, or small */}
        {result.suggestions.length > 0 && (
          <div className="mt-2 pt-2 border-t border-dashed print:hidden">
            <ul className="list-disc pl-4 text-xs text-gray-500">
              {result.suggestions.slice(0, 2).map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditResultCard;
