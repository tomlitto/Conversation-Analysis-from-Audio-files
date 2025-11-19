import React from 'react';
import { TranscriptSegment } from '../types';

interface TranscriptViewProps {
  segments: TranscriptSegment[];
}

export const TranscriptView: React.FC<TranscriptViewProps> = ({ segments }) => {
  return (
    <div className="h-[600px] flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 bg-slate-50/50">
        <h3 className="font-semibold text-slate-800">Transcript</h3>
        <p className="text-xs text-slate-500 mt-0.5">{segments.length} segments identified</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-6">
        {segments.map((segment, idx) => (
          <div key={idx} className="flex gap-4 group">
            <div className="flex-shrink-0 w-16 pt-1">
               <span className="text-xs font-mono text-slate-400 block">{segment.timestamp}</span>
            </div>
            <div className="flex-1">
              <h4 className="text-xs font-bold text-brand-600 mb-1">{segment.speaker}</h4>
              <p className="text-slate-700 text-sm leading-relaxed">{segment.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
