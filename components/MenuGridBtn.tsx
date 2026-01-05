import React, { useState } from 'react';
import { LucideIcon } from 'lucide-react';

interface MenuGridBtnProps {
  icon: LucideIcon;
  label: string;
  desc: string;
  active: boolean;
  onClick: () => void;
  color: string;
}

export const MenuGridBtn: React.FC<MenuGridBtnProps> = ({ icon: Icon, label, desc, active, onClick, color }) => {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 
      transition-all h-32 md:h-40 text-center group relative overflow-hidden
      ${color} 
      ${active 
        ? 'ring-4 ring-offset-2 ring-current shadow-lg scale-[1.02] z-10' 
        : 'hover:scale-[1.02] active:scale-95 hover:shadow-md'}`}
    >
      {/* Decorative background icon */}
      <div className="absolute top-0 right-0 p-4 -mr-4 -mt-4 opacity-5 pointer-events-none">
         <Icon className="w-24 h-24 md:w-28 md:h-28" />
      </div>

      <div className={`relative p-2.5 rounded-full mb-2 transition-transform duration-300 bg-white/60 shadow-sm group-hover:scale-110`}>
        <Icon className="w-8 h-8 md:w-9 md:h-9 opacity-90" />
      </div>
      <span className="relative text-lg md:text-xl font-bold opacity-90">{label}</span>
      <span className="relative text-sm font-medium opacity-75 mt-0.5">{desc}</span>
    </button>
  );
};