import React from 'react';
import { SpeakerCoaching } from '../types';
import { ThumbsUp, TrendingUp, User } from 'lucide-react';

interface CoachingCardProps {
  data: SpeakerCoaching;
  index: number;
}

const colors = [
  { bg: 'bg-blue-50', border: 'border-blue-100', icon: 'text-blue-600' },
  { bg: 'bg-emerald-50', border: 'border-emerald-100', icon: 'text-emerald-600' },
  { bg: 'bg-amber-50', border: 'border-amber-100', icon: 'text-amber-600' },
  { bg: 'bg-rose-50', border: 'border-rose-100', icon: 'text-rose-600' },
];

export const CoachingCard: React.FC<CoachingCardProps> = ({ data, index }) => {
  const theme = colors[index % colors.length];

  return (
    <div className={`rounded-xl border ${theme.border} ${theme.bg} p-6 shadow-sm hover:shadow-md transition-shadow`}>
      <div className="flex items-center gap-3 mb-6">
        <div className={`p-2 bg-white rounded-lg shadow-sm ${theme.icon}`}>
          <User size={20} />
        </div>
        <h3 className="font-bold text-slate-800 text-lg">{data.speakerName}</h3>
      </div>

      <div className="space-y-6">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
            <ThumbsUp size={14} className="text-emerald-500" />
            Commended
          </h4>
          <ul className="space-y-2">
            {data.strengths.map((point, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-700 leading-relaxed">
                <span className="block w-1.5 h-1.5 mt-1.5 rounded-full bg-emerald-400 flex-shrink-0"></span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="h-px bg-slate-200/60 w-full"></div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
            <TrendingUp size={14} className="text-amber-500" />
            Opportunities
          </h4>
          <ul className="space-y-2">
            {data.improvements.map((point, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-700 leading-relaxed">
                <span className="block w-1.5 h-1.5 mt-1.5 rounded-full bg-amber-400 flex-shrink-0"></span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
