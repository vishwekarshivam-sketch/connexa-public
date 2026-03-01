'use client';

import React, { useState } from 'react';
import { BackIcon } from '@/components/icons';

interface CampusLocation {
  id: string;
  name: string;
  type: 'hostel' | 'academic';
  zone: 'NORTH_CAMPUS' | 'HOSTEL_HILL' | 'LAKE_SHORE' | 'OUTPOST' | 'GYMKHANA';
  cluster?: string;
  x: number;
  y: number;
  notes?: string;
}

const campusData: CampusLocation[] = [
  // NORTH CAMPUS (exact H17 position from your first screenshot)
  { id: "H17", name: "Hostel 17", type: "hostel", zone: "NORTH_CAMPUS", x: 0.62, y: 0.28, notes: "Newest • Terrace views" },
  { id: "H14", name: "Hostel 14", type: "hostel", zone: "NORTH_CAMPUS", x: 0.68, y: 0.24 },
  { id: "H15", name: "Hostel 15", type: "hostel", zone: "NORTH_CAMPUS", x: 0.58, y: 0.32 },
  { id: "H16", name: "Hostel 16", type: "hostel", zone: "NORTH_CAMPUS", x: 0.65, y: 0.22 },
  { id: "H18", name: "Hostel 18", type: "hostel", zone: "NORTH_CAMPUS", x: 0.72, y: 0.19 },

  // HOSTEL HILL (exact cluster positions from your second screenshot)
  { id: "H1", name: "H1", type: "hostel", zone: "HOSTEL_HILL", x: 0.22, y: 0.42 },
  { id: "H3", name: "H3", type: "hostel", zone: "HOSTEL_HILL", x: 0.18, y: 0.52 },
  { id: "H7", name: "H7", type: "hostel", zone: "HOSTEL_HILL", x: 0.25, y: 0.58 },
  { id: "H4", name: "H4", type: "hostel", zone: "HOSTEL_HILL", x: 0.35, y: 0.55 },
  { id: "H2", name: "H2", type: "hostel", zone: "HOSTEL_HILL", x: 0.45, y: 0.38 },
  { id: "H5", name: "H5", type: "hostel", zone: "HOSTEL_HILL", x: 0.52, y: 0.35 },
  { id: "H8", name: "H8", type: "hostel", zone: "HOSTEL_HILL", x: 0.48, y: 0.52 },
  { id: "H6", name: "H6", type: "hostel", zone: "HOSTEL_HILL", x: 0.62, y: 0.40 },
  { id: "H9", name: "H9", type: "hostel", zone: "HOSTEL_HILL", x: 0.68, y: 0.32 },
  { id: "H10", name: "H10", type: "hostel", zone: "HOSTEL_HILL", x: 0.65, y: 0.48 },
  { id: "H13", name: "H13", type: "hostel", zone: "HOSTEL_HILL", x: 0.75, y: 0.38 },
  { id: "H11", name: "H11", type: "hostel", zone: "HOSTEL_HILL", x: 0.70, y: 0.45 },
  { id: "H12", name: "H12", type: "hostel", zone: "HOSTEL_HILL", x: 0.60, y: 0.55 },

  // Other zones (for completeness)
  { id: "TANSA", name: "Tansa House", type: "hostel", zone: "LAKE_SHORE", x: 0.48, y: 0.78 },
  { id: "OUTPOST", name: "Outpost", type: "hostel", zone: "OUTPOST", x: 0.15, y: 0.82 },
];

const zones = [
  { id: 'NORTH_CAMPUS', label: 'NORTH CAMPUS', color: '#4A90E2', cx: '68%', cy: '28%', rx: '22%', ry: '18%' },
  { id: 'HOSTEL_HILL', label: 'HOSTEL HILL', color: '#FF9500', cx: '48%', cy: '58%', rx: '32%', ry: '26%' },
  { id: 'LAKE_SHORE', label: 'LAKE SHORE', color: '#00D4FF', cx: '48%', cy: '78%', rx: '18%', ry: '12%' },
  { id: 'OUTPOST', label: 'OUTPOST', color: '#9C27B0', cx: '18%', cy: '82%', rx: '14%', ry: '12%' },
  { id: 'GYMKHANA', label: 'GYMKHANA', color: '#FF5722', cx: '48%', cy: '42%', rx: '12%', ry: '10%' },
];

const HostelMap: React.FC = () => {
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [selectedHostel, setSelectedHostel] = useState<CampusLocation | null>(null);
  const [hoveredHostel, setHoveredHostel] = useState<string | null>(null);

  const zoneData = selectedZone ? zones.find(z => z.id === selectedZone) : null;
  const hostelsInZone = campusData.filter(h => h.zone === selectedZone);

  const handleZoneTap = (zoneId: string) => {
    setSelectedZone(zoneId);
    setSelectedHostel(null);
  };

  const handleHostelTap = (hostel: CampusLocation) => {
    setSelectedHostel(hostel);
  };

  const backToZones = () => {
    setSelectedZone(null);
    setSelectedHostel(null);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-sans overflow-hidden relative">
      {/* Cosmic starry background */}
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff10_1px,transparent_1px)] bg-[length:4px_4px] pointer-events-none" />

      {/* Header */}
      <div className="pt-8 pb-4 text-center">
        <div className="text-3xl font-bold tracking-[4px] text-white/90">HOSTEL</div>
        <div className="text-xs uppercase tracking-[3px] text-white/40 mt-1">TAP A ZONE, THEN YOUR CLUSTER</div>
      </div>

      {/* Map Container - exact dark rounded rectangle from screenshots */}
      <div className="relative mx-auto max-w-[420px] h-[520px] bg-[#111118] rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
        
        {/* Overview Mode */}
        {!selectedZone && (
          <div className="relative w-full h-full">
            {/* Subtle campus outline glow */}
            <div className="absolute inset-4 border border-white/5 rounded-2xl" />

            {/* Tappable Zones (ellipses + labels + glow) */}
            {zones.map((zone) => (
              <div
                key={zone.id}
                className="absolute cursor-pointer transition-all hover:scale-105 active:scale-95 group"
                style={{
                  left: `calc(${zone.cx} - ${zone.rx})`,
                  top: `calc(${zone.cy} - ${zone.ry})`,
                  width: zone.rx,
                  height: zone.ry,
                }}
                onClick={() => handleZoneTap(zone.id)}
              >
                {/* Glowing zone ellipse */}
                <div
                  className="absolute inset-0 rounded-full border-2 border-transparent group-hover:border-white/30 transition-all"
                  style={{
                    boxShadow: `0 0 40px ${zone.color}40, inset 0 0 30px ${zone.color}20`,
                  }}
                />
                {/* Label */}
                <div
                  className="absolute -top-8 left-1/2 -translate-x-1/2 text-xs font-mono tracking-widest text-white/70 bg-black/70 px-4 py-1 rounded-full border border-white/10"
                  style={{ color: zone.color }}
                >
                  {zone.label}
                </div>
              </div>
            ))}

            {/* Compass */}
            <div className="absolute bottom-6 right-6 text-[10px] font-mono text-white/30 rotate-12">N ↑</div>

            {/* Tap instruction */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-xs text-white/40 bg-black/80 px-6 py-2 rounded-2xl border border-white/10">
              TAP A ZONE TO ZOOM IN
            </div>
          </div>
        )}

        {/* Zoomed Cluster Mode */}
        {selectedZone && (
          <div className="relative w-full h-full bg-[#0a0a0f] overflow-hidden">
            {/* Zone header */}
            <div className="absolute top-0 left-0 right-0 h-14 bg-gradient-to-b from-black/90 to-transparent flex items-center px-6 z-20">
              <button
                onClick={backToZones}
                className="flex items-center gap-2 text-white/70 hover:text-white transition-colors"
              >
                <BackIcon size={12} />
                Zones
              </button>
              <div className="flex-1 text-center font-mono text-sm tracking-widest text-white/90">
                {zoneData?.label}
              </div>
            </div>

            {/* Cluster container - scaled to match screenshot proportions */}
            <div className="absolute inset-0 flex items-center justify-center scale-[1.15]">
              {hostelsInZone.map((hostel, i) => {
                const isH17 = hostel.id === "H17";
                const isSelected = selectedHostel?.id === hostel.id;
                const isHovered = hoveredHostel === hostel.id;

                return (
                  <div
                    key={hostel.id}
                    className="absolute cursor-pointer group"
                    style={{
                      left: `${hostel.x * 100}%`,
                      top: `${hostel.y * 100}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    onClick={() => handleHostelTap(hostel)}
                    onMouseEnter={() => setHoveredHostel(hostel.id)}
                    onMouseLeave={() => setHoveredHostel(null)}
                  >
                    {/* Glowing dot */}
                    <div
                      className={`w-5 h-5 rounded-full transition-all duration-300 flex items-center justify-center
                        ${isSelected || isHovered ? 'scale-125' : 'scale-100'}`}
                      style={{
                        background: isH17 ? '#ff9500' : '#ff9500',
                        boxShadow: `
                          0 0 25px #ff9500,
                          0 0 45px #ff950080,
                          inset 0 0 12px #fff
                        `,
                      }}
                    >
                      {isH17 && (
                        <div className="w-2 h-2 bg-white rounded-full animate-ping" />
                      )}
                    </div>

                    {/* Label - pops on hover/select */}
                    <div
                      className={`absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-mono tracking-widest transition-all duration-200
                        ${isSelected || isHovered ? 'opacity-100 scale-110' : 'opacity-60 scale-90'}`}
                      style={{ color: '#ff9500' }}
                    >
                      {hostel.id}
                    </div>

                    {/* Special glowing curved line for H17 like in screenshot */}
                    {isH17 && (
                      <svg className="absolute -top-12 -left-12 w-40 h-40 pointer-events-none" viewBox="0 0 160 160">
                        <path
                          d="M 30 120 Q 70 40 130 80"
                          fill="none"
                          stroke="#ff9500"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                          className="animate-[dash_2s_linear_infinite]"
                        />
                      </svg>
                    )}
                  </div>
                );
              })}
            </div>

            {/* KV Ground label in Hostel Hill */}
            {selectedZone === 'HOSTEL_HILL' && (
              <div className="absolute bottom-20 left-1/2 -translate-x-1/2 text-[10px] text-white/30 font-mono">KV GROUND</div>
            )}

            {/* Tap your hostel */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-xs text-white/40 bg-black/80 px-6 py-2 rounded-2xl border border-white/10">
              TAP YOUR HOSTEL
            </div>
          </div>
        )}
      </div>

      {/* Bottom Selection Bar - exact style from screenshots */}
      <div className="mt-6 mx-auto max-w-[420px] bg-[#111118] border border-white/10 rounded-3xl p-5 text-center">
        {selectedHostel ? (
          <div>
            <div className="text-4xl font-bold text-[#ff9500] tracking-widest">{selectedHostel.id}</div>
            <div className="text-white/60 text-sm mt-1">{selectedHostel.name} • {selectedZone?.replace('_', ' ')}</div>
            {selectedHostel.notes && <div className="text-xs text-white/40 mt-2">{selectedHostel.notes}</div>}
          </div>
        ) : selectedZone ? (
          <div className="text-white/40 text-sm">Tap any glowing dot to select your block</div>
        ) : (
          <div className="text-white/40 text-sm">Choose a zone above</div>
        )}
      </div>

      {/* Extra info footer */}
      <div className="text-center text-[10px] text-white/20 mt-8 pb-8 font-mono">
        IIT BOMBAY • CONNEXA v2.0 • 80%+ MAP ACCURACY • BUILT TO MAKE YOU THROB FOR THE RIGHT HOSTEL
      </div>
    </div>
  );
};

export default HostelMap;
