import React from 'react';
import { ModalityType } from '../../types/medical';

interface ModalityBadgeProps {
  modality: ModalityType | 'Multi-Modal';
  size?: 'sm' | 'md' | 'lg';
}

export const ModalityBadge: React.FC<ModalityBadgeProps> = ({ modality, size = 'md' }) => {
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3.5 py-1.5 font-medium'
  };

  const getStyle = () => {
    switch (modality) {
      case 'Brain MRI':
        return 'bg-purple-950/70 border-purple-500/40 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.15)]';
      case 'Chest X-Ray':
        return 'bg-cyan-950/70 border-cyan-500/40 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.15)]';
      case 'CT':
        return 'bg-amber-950/70 border-amber-500/40 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.15)]';
      case 'Multi-Modal':
        return 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.15)]';
      default:
        return 'bg-slate-800/80 border-slate-600/50 text-slate-300';
    }
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-mono tracking-wide ${sizeClasses[size]} ${getStyle()}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
      {modality}
    </span>
  );
};
