import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Eye, EyeOff, BookOpen, Layers, Bookmark, Package, Move, Maximize2 } from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════════════════
 * CIP4 / PREPS STANDARD FOLD PATTERN DEFINITIONS FOR FRONTEND PREVIEW
 * ═══════════════════════════════════════════════════════════════════════════ */

// 16PP CIP4 F16-1: 4 columns × 2 rows duplex (8 front, 8 back)
const PATTERN_16PP_MAP = {
  cols: 4,
  rows: 2,
  front: [
    { page: 5, row: 0, col: 0, rot: 180 },
    { page: 12, row: 0, col: 1, rot: 180 },
    { page: 9, row: 0, col: 2, rot: 180 },
    { page: 8, row: 0, col: 3, rot: 180 },
    { page: 4, row: 1, col: 0, rot: 0 },
    { page: 13, row: 1, col: 1, rot: 0 },
    { page: 16, row: 1, col: 2, rot: 0 },
    { page: 1, row: 1, col: 3, rot: 0 },
  ],
  back: [
    { page: 7, row: 0, col: 0, rot: 180 },
    { page: 10, row: 0, col: 1, rot: 180 },
    { page: 11, row: 0, col: 2, rot: 180 },
    { page: 6, row: 0, col: 3, rot: 180 },
    { page: 2, row: 1, col: 0, rot: 0 },
    { page: 15, row: 1, col: 1, rot: 0 },
    { page: 14, row: 1, col: 2, rot: 0 },
    { page: 3, row: 1, col: 3, rot: 0 },
  ]
};

// 32PP CIP4 F32-1: 4 columns × 4 rows duplex (16 front, 16 back)
const PATTERN_32PP_MAP = {
  cols: 4,
  rows: 4,
  front: [
    { page: 5, row: 0, col: 0, rot: 180 }, { page: 28, row: 0, col: 1, rot: 180 }, { page: 21, row: 0, col: 2, rot: 180 }, { page: 12, row: 0, col: 3, rot: 180 },
    { page: 4, row: 1, col: 0, rot: 0 }, { page: 29, row: 1, col: 1, rot: 0 }, { page: 20, row: 1, col: 2, rot: 0 }, { page: 13, row: 1, col: 3, rot: 0 },
    { page: 8, row: 2, col: 0, rot: 180 }, { page: 25, row: 2, col: 1, rot: 180 }, { page: 24, row: 2, col: 2, rot: 180 }, { page: 9, row: 2, col: 3, rot: 180 },
    { page: 1, row: 3, col: 0, rot: 0 }, { page: 32, row: 3, col: 1, rot: 0 }, { page: 17, row: 3, col: 2, rot: 0 }, { page: 16, row: 3, col: 3, rot: 0 }
  ],
  back: [
    { page: 11, row: 0, col: 0, rot: 180 }, { page: 22, row: 0, col: 1, rot: 180 }, { page: 27, row: 0, col: 2, rot: 180 }, { page: 6, row: 0, col: 3, rot: 180 },
    { page: 14, row: 1, col: 0, rot: 0 }, { page: 19, row: 1, col: 1, rot: 0 }, { page: 30, row: 1, col: 2, rot: 0 }, { page: 3, row: 1, col: 3, rot: 0 },
    { page: 10, row: 2, col: 0, rot: 180 }, { page: 23, row: 2, col: 1, rot: 180 }, { page: 26, row: 2, col: 2, rot: 180 }, { page: 7, row: 2, col: 3, rot: 180 },
    { page: 15, row: 3, col: 0, rot: 0 }, { page: 18, row: 3, col: 1, rot: 0 }, { page: 31, row: 3, col: 2, rot: 0 }, { page: 2, row: 3, col: 3, rot: 0 }
  ]
};

// 8PP CIP4 F8-1: 2 columns × 2 rows duplex (4 front, 4 back)
const PATTERN_8PP_MAP = {
  cols: 2,
  rows: 2,
  front: [
    { page: 8, row: 0, col: 0, rot: 0 },
    { page: 1, row: 0, col: 1, rot: 0 },
    { page: 2, row: 1, col: 0, rot: 0 },
    { page: 7, row: 1, col: 1, rot: 0 }
  ],
  back: [
    { page: 6, row: 0, col: 0, rot: 0 },
    { page: 3, row: 0, col: 1, rot: 0 },
    { page: 4, row: 1, col: 0, rot: 0 },
    { page: 5, row: 1, col: 1, rot: 0 }
  ]
};

// 4PP CIP4 F4-1 Folio: 2 columns × 1 row duplex (2 front, 2 back)
const PATTERN_4PP_MAP = {
  cols: 2,
  rows: 1,
  front: [
    { page: 4, row: 0, col: 0, rot: 0 },
    { page: 1, row: 0, col: 1, rot: 0 }
  ],
  back: [
    { page: 2, row: 0, col: 0, rot: 0 },
    { page: 3, row: 0, col: 1, rot: 0 }
  ]
};

// ─── Resolve Page Placements for Signature Layouts ─────────────────────────
function resolveSignaturePlacements({
  layoutPages,
  totalPages,
  signatureIndex,
  side,
  impositionMode,
  cols,
  rows,
  workStyle
}) {
  const isSimplex = workStyle === 'SIMPLEX' || workStyle === 'SINGLE_SIDED';
  const perSide = cols * rows;

  if (isSimplex && side === 'BACK') {
    return Array.from({ length: perSide }, () => ({ page: null, rot: 0 }));
  }

  // Preps CIP4 Signature schemes (16PP, 32PP, 8PP, 4PP)
  let pattern = null;
  if (layoutPages === 16) pattern = PATTERN_16PP_MAP;
  else if (layoutPages === 32) pattern = PATTERN_32PP_MAP;
  else if (layoutPages === 8) pattern = PATTERN_8PP_MAP;
  else if (layoutPages === 4 && impositionMode !== 'N_UP') pattern = PATTERN_4PP_MAP;

  if (pattern && (impositionMode === 'PERFECT_BINDING' || impositionMode === 'BOOKLET' || impositionMode === 'SADDLE_STITCH' || impositionMode === 'SIGNATURE')) {
    const sideEntries = side === 'FRONT' ? pattern.front : pattern.back;
    const baseOffset = signatureIndex * layoutPages;

    const result = new Array(perSide).fill(null).map(() => ({ page: null, rot: 0 }));
    sideEntries.forEach((entry) => {
      const cellIndex = entry.row * pattern.cols + entry.col;
      const actualPage = baseOffset + entry.page;
      result[cellIndex] = {
        page: actualPage <= totalPages ? actualPage : null,
        rot: entry.rot || 0
      };
    });
    return result;
  }

  // Digital Cut & Stack scheme (for continuous feed or high-speed digital engines)
  if (impositionMode === 'CUT_AND_STACK') {
    const sheetsTotal = Math.max(1, Math.ceil(totalPages / (isSimplex ? perSide : perSide * 2)));
    return Array.from({ length: perSide }, (_, cellIdx) => {
      let pg = null;
      if (isSimplex) {
        pg = 1 + (cellIdx * sheetsTotal) + signatureIndex;
      } else {
        const stackOffset = cellIdx * (sheetsTotal * 2);
        const sheetOffset = signatureIndex * 2;
        pg = (side === 'FRONT' ? 1 : 2) + stackOffset + sheetOffset;
      }
      return {
        page: pg <= totalPages ? pg : null,
        rot: 0
      };
    });
  }

  // Default Sequential N-Up
  const pagesPerSheet = isSimplex ? perSide : perSide * 2;
  const offset = isSimplex ? 0 : (side === 'FRONT' ? 0 : perSide);
  const startPage = signatureIndex * pagesPerSheet + offset;

  return Array.from({ length: perSide }, (_, i) => {
    const pg = startPage + i + 1;
    let rot = 0;
    if (workStyle === 'WORK_AND_TUMBLE' && side === 'BACK') {
      rot = 180;
    }
    return {
      page: pg <= totalPages ? pg : null,
      rot
    };
  });
}

// ─── SVG Drawing Helpers ───────────────────────────────────────────────────
function CropMarksSVG({ x, y, length, offset, cellW, cellH }) {
  const ml = length;
  const mo = offset;
  const marks = [
    `M${x - mo},${y} L${x - mo - ml},${y}`,
    `M${x},${y - mo} L${x},${y - mo - ml}`,
    `M${x + cellW + mo},${y} L${x + cellW + mo + ml},${y}`,
    `M${x + cellW},${y - mo} L${x + cellW},${y - mo - ml}`,
    `M${x - mo},${y + cellH} L${x - mo - ml},${y + cellH}`,
    `M${x},${y + cellH + mo} L${x},${y + cellH + mo + ml}`,
    `M${x + cellW + mo},${y + cellH} L${x + cellW + mo + ml},${y + cellH}`,
    `M${x + cellW},${y + cellH + mo} L${x + cellW},${y + cellH + mo + ml}`
  ];
  return <path d={marks.join(' ')} stroke="#222" strokeWidth="0.3" fill="none" />;
}


function ColorBar({ x, y, width, height }) {
  const colors = [
    '#00FFFF', '#FF00FF', '#FFFF00', '#000000',
    '#FF0000', '#00FF00', '#0000FF', '#FF8800',
    '#888888', '#CCCCCC', '#00FFFF', '#FF00FF', '#FFFF00', '#000000'
  ];
  const segW = width / colors.length;
  return (
    <g>
      {colors.map((c, i) => (
        <rect key={i} x={x + i * segW} y={y} width={segW} height={height} fill={c} stroke="none" />
      ))}
      <rect x={x} y={y} width={width} height={height} fill="none" stroke="#333" strokeWidth="0.15" />
    </g>
  );
}

function CameraMark({ cx, cy, radius = 5, color = '#000000', borderColor = '#000000' }) {
  const outerBorderRadius = radius + 1.5;
  return (
    <g className="camera-mark-fiducial">
      {/* Outer border ring with white contrast backing */}
      <circle
        cx={cx}
        cy={cy}
        r={outerBorderRadius}
        fill="#FFFFFF"
        stroke={borderColor}
        strokeWidth="0.5"
      />
      {/* 5 mm radius circle filled with color with an outer border */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill={color}
        stroke={borderColor}
        strokeWidth="0.3"
      />
    </g>
  );
}

// ─── Kodak Preps Spine Collation Step Mark ─────────────────────────────────
function CollationMarkSVG({ x, y, width = 3, height = 8 }) {
  return (
    <g className="collation-spine-mark" title="Kodak Collation Spine Mark">
      <rect
        x={x - width / 2}
        y={y - height / 2}
        width={width}
        height={height}
        fill="#0F172A"
        stroke="#38BDF8"
        strokeWidth="0.3"
      />
      <rect
        x={x - width / 4}
        y={y - height / 4}
        width={width / 2}
        height={height / 2}
        fill="#38BDF8"
      />
    </g>
  );
}

// ─── Kodak Fold Marks (Tick marks at folding axes) ─────────────────────────
function FoldMarksSVG({ sw, sh, pad, minX, maxX, minY, maxY }) {
  const tickLen = 5;
  const cx = pad + sw / 2;
  const cy = pad + sh / 2;
  return (
    <g className="fold-knife-marks" stroke="#334155" strokeWidth="0.4" strokeDasharray="1.5 1">
      {/* Top centerline fold tick */}
      <line x1={cx} y1={pad} x2={cx} y2={pad + Math.min(tickLen, minY)} />
      {/* Bottom centerline fold tick */}
      <line x1={cx} y1={pad + sh} x2={cx} y2={pad + sh - Math.min(tickLen, sh - maxY)} />
      {/* Left centerline fold tick */}
      <line x1={pad} y1={cy} x2={pad + Math.min(tickLen, minX)} y2={cy} />
      {/* Right centerline fold tick */}
      <line x1={pad + sw} y1={cy} x2={pad + sw - Math.min(tickLen, sw - maxX)} y2={cy} />
    </g>
  );
}

// ─── Digital Cutter Finishing Barcode (Duplo / Horizon / Zünd) ─────────────
function DigitalBarcodeSVG({ x, y, width = 45, height = 4.5, label = 'DIGI-CUT' }) {
  const bars = [2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3];
  let curX = x;
  return (
    <g className="digital-barcode">
      {bars.map((w, i) => {
        const barX = curX;
        curX += w * 0.7;
        return i % 2 === 0 ? (
          <rect key={i} x={barX} y={y} width={w * 0.7} height={height} fill="#0F172A" />
        ) : null;
      })}
      <text
        x={x + width / 2}
        y={y + height + 2.5}
        fontSize="2.2"
        fontFamily="monospace"
        fill="#64748B"
        textAnchor="middle"
        fontWeight="bold"
      >
        {label}
      </text>
    </g>
  );
}

// ─── Packaging Box Dieline Vector Overlay SVG ──────────────────────────────
function BoxCellDielineOverlay({ x, y, w, h, rot = 0, boxStyle = 'RTE', dielineOverlay = false, cellIndex = 1, boxParams = {}, hasArtwork = false }) {
  if (!dielineOverlay) return null;

  const cx = x + w / 2;
  const cy = y + h / 2;

  // When real artwork is displayed, render a crisp, clean cutting-die boundary
  if (hasArtwork) {
    return (
      <g transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined} className="box-dieline-outer-cut">
        {/* Precise Red Cutting Die Perimeter */}
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill="none"
          stroke="#EF4444"
          strokeWidth="0.5"
          strokeOpacity={boxParams?.gutterY < 0 ? 0.35 : 1}
        />
        {/* Corner registration crosshairs */}
        <path
          d={`M ${x - 1.5} ${y} L ${x + 2} ${y} M ${x} ${y - 1.5} L ${x} ${y + 2}`}
          stroke="#EF4444"
          strokeWidth="0.35"
        />
        <path
          d={`M ${x + w - 2} ${y} L ${x + w + 1.5} ${y} M ${x + w} ${y - 1.5} L ${x + w} ${y + 2}`}
          stroke="#EF4444"
          strokeWidth="0.35"
        />
        <path
          d={`M ${x - 1.5} ${y + h} L ${x + 2} ${y + h} M ${x} ${y + h - 2} L ${x} ${y + h + 1.5}`}
          stroke="#EF4444"
          strokeWidth="0.35"
        />
        <path
          d={`M ${x + w - 2} ${y + h} L ${x + w + 1.5} ${y + h} M ${x + w} ${y + h - 2} L ${x + w} ${y + h + 1.5}`}
          stroke="#EF4444"
          strokeWidth="0.35"
        />
      </g>
    );
  }

  // 1. Box Structural Dimensions (mm & Proportions)
  const L = parseFloat(boxParams?.length) || 100;
  const W = parseFloat(boxParams?.width) || 60;
  const H = parseFloat(boxParams?.height) || 140;
  const G = parseFloat(boxParams?.glueTab) || 15;
  const T = parseFloat(boxParams?.tuckFlap) || 15;
  const bStyle = boxStyle || boxParams?.boxStyle || 'RTE';
  const flatW = parseFloat(boxParams?.flatWidth) || (2 * L + 2 * W + G);
  const flatH = parseFloat(boxParams?.flatHeight) || (H + 2 * T + 6);

  // Proportions
  const totalWParts = G + 2 * L + 2 * W;
  const fG = G / totalWParts;
  const fL1 = L / totalWParts;
  const fW1 = W / totalWParts;
  const fL2 = L / totalWParts;
  const fW2 = W / totalWParts;

  const totalHParts = H + 2 * T + 6;
  const fTuckBot = T / totalHParts;
  const fH = H / totalHParts;
  const fTuckTop = (T + 6) / totalHParts;

  // 2. Active Dieline Geometry (Strict 0mm padding so dieline outer bounds align exactly with the cell footprint)
  const padX = 0;
  const padY = 0;
  const innerW = w;
  const innerH = h;

  const g = innerW * fG;
  const l1 = innerW * fL1;
  const w1 = innerW * fW1;
  const l2 = innerW * fL2;
  const w2 = innerW * fW2;

  const tBot = innerH * fTuckBot;
  const mainH = innerH * fH;
  const tTop = innerH * fTuckTop;

  // Panel boundary lines
  const u0 = x + padX;
  const u1 = u0 + g;
  const u2 = u1 + l1;
  const u3 = u2 + w1;
  const u4 = u3 + l2;
  const u5 = u0 + innerW;

  const v0 = y + padY;
  const v1 = v0 + tBot;
  const v2 = v1 + mainH;
  const v3 = v0 + innerH;

  const dimY = v1 + mainH * 0.5;

  return (
    <g transform={`rotate(${rot} ${cx} ${cy})`} className="box-dieline-group">
      {/* 1. Main Die-Cut Outer Line (Red - #EF4444) */}
      <rect
        x={u0}
        y={v0}
        width={innerW}
        height={innerH}
        fill="rgba(239, 68, 68, 0.02)"
        stroke="#EF4444"
        strokeWidth="0.5"
      />

      {/* 2. Internal Crease / Score Lines (Blue Dashed - #3B82F6) */}
      {/* Vertical Crease Lines */}
      <line x1={u1} y1={v0} x2={u1} y2={v3} stroke="#3B82F6" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
      <line x1={u2} y1={v1} x2={u2} y2={v2} stroke="#3B82F6" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
      <line x1={u3} y1={v1} x2={u3} y2={v2} stroke="#3B82F6" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
      <line x1={u4} y1={v1} x2={u4} y2={v2} stroke="#3B82F6" strokeWidth="0.4" strokeDasharray="1.5 1.5" />

      {/* Horizontal Flap Creases */}
      <line x1={u1} y1={v1} x2={u5} y2={v1} stroke="#3B82F6" strokeWidth="0.4" strokeDasharray="1.5 1.5" />
      <line x1={u1} y1={v2} x2={u5} y2={v2} stroke="#3B82F6" strokeWidth="0.4" strokeDasharray="1.5 1.5" />

      {/* 3. Thumb Hole Cutout Notch (Top Flap) */}
      <circle
        cx={u1 + l1 / 2}
        cy={v2 + tTop * 0.55}
        r={Math.min(7, tTop * 0.35)}
        fill="none"
        stroke="#EF4444"
        strokeWidth="0.45"
      />

      {/* 4. CAD Dimension Measurement Guides & Badges */}
      {(() => {
        const isInch = boxParams?.unit === 'inch' || L < 20;
        const uSuffix = isInch ? '"' : 'mm';
        return (
          <>
            {/* Panel 1 (Glue Tab): G */}
            <g>
              <line x1={u0} y1={dimY} x2={u1} y2={dimY} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u0} y1={dimY - 1.5} x2={u0} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u1} y1={dimY - 1.5} x2={u1} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <rect x={u0 + g / 2 - 6} y={dimY - 2.5} width="12" height="5" rx="1" fill="rgba(15, 23, 42, 0.9)" stroke="#38BDF8" strokeWidth="0.2" />
              <text x={u0 + g / 2} y={dimY + 0.8} fill="#BAE6FD" fontSize="2.2" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                G:{G}{uSuffix}
              </text>
            </g>

            {/* Panel 2 (Face/Back): L */}
            <g>
              <line x1={u1} y1={dimY} x2={u2} y2={dimY} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u1} y1={dimY - 1.5} x2={u1} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u2} y1={dimY - 1.5} x2={u2} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <rect x={u1 + l1 / 2 - 10} y={dimY - 2.5} width="20" height="5" rx="1" fill="rgba(15, 23, 42, 0.9)" stroke="#38BDF8" strokeWidth="0.2" />
              <text x={u1 + l1 / 2} y={dimY + 0.8} fill="#BAE6FD" fontSize="2.2" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                {L}{uSuffix} (L)
              </text>
            </g>

            {/* Panel 3 (Side/Depth): W */}
            <g>
              <line x1={u2} y1={dimY} x2={u3} y2={dimY} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u2} y1={dimY - 1.5} x2={u2} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u3} y1={dimY - 1.5} x2={u3} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <rect x={u2 + w1 / 2 - 9} y={dimY - 2.5} width="18" height="5" rx="1" fill="rgba(15, 23, 42, 0.9)" stroke="#38BDF8" strokeWidth="0.2" />
              <text x={u2 + w1 / 2} y={dimY + 0.8} fill="#BAE6FD" fontSize="2.2" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                {W}{uSuffix} (W)
              </text>
            </g>

            {/* Panel 4 (Face/Back): L */}
            <g>
              <line x1={u3} y1={dimY} x2={u4} y2={dimY} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u3} y1={dimY - 1.5} x2={u3} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u4} y1={dimY - 1.5} x2={u4} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <rect x={u3 + l2 / 2 - 10} y={dimY - 2.5} width="20" height="5" rx="1" fill="rgba(15, 23, 42, 0.9)" stroke="#38BDF8" strokeWidth="0.2" />
              <text x={u3 + l2 / 2} y={dimY + 0.8} fill="#BAE6FD" fontSize="2.2" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                {L}{uSuffix} (L)
              </text>
            </g>

            {/* Panel 5 (Side/Depth): W */}
            <g>
              <line x1={u4} y1={dimY} x2={u5} y2={dimY} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u4} y1={dimY - 1.5} x2={u4} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u5} y1={dimY - 1.5} x2={u5} y2={dimY + 1.5} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <rect x={u4 + w2 / 2 - 9} y={dimY - 2.5} width="18" height="5" rx="1" fill="rgba(15, 23, 42, 0.9)" stroke="#38BDF8" strokeWidth="0.2" />
              <text x={u4 + w2 / 2} y={dimY + 0.8} fill="#BAE6FD" fontSize="2.2" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                {W}{uSuffix} (W)
              </text>
            </g>

            {/* Height Dimension (H): Vertical Along Side */}
            <g>
              <line x1={u4 + w2 * 0.85} y1={v1} x2={u4 + w2 * 0.85} y2={v2} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u4 + w2 * 0.85 - 1.5} y1={v1} x2={u4 + w2 * 0.85 + 1.5} y2={v1} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <line x1={u4 + w2 * 0.85 - 1.5} y1={v2} x2={u4 + w2 * 0.85 + 1.5} y2={v2} stroke="#38BDF8" strokeWidth="0.25" opacity="0.7" />
              <rect x={u4 + w2 * 0.85 - 10} y={dimY - 2.5} width="20" height="5" rx="1" fill="rgba(15, 23, 42, 0.9)" stroke="#38BDF8" strokeWidth="0.2" />
              <text x={u4 + w2 * 0.85} y={dimY + 0.8} fill="#BAE6FD" fontSize="2.2" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                H: {H}{uSuffix}
              </text>
            </g>

            {/* Top Tuck Flap Dimension */}
            <g>
              <rect x={u3 + l2 / 2 - 10} y={v2 + tTop * 0.5 - 2.5} width="20" height="5" rx="1" fill="rgba(15, 23, 42, 0.9)" stroke="#38BDF8" strokeWidth="0.2" />
              <text x={u3 + l2 / 2} y={v2 + tTop * 0.5 + 0.8} fill="#BAE6FD" fontSize="2.0" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                Tuck: {T}{uSuffix}
              </text>
            </g>

            {/* Bottom Tuck Flap Dimension */}
            <g>
              <rect x={u1 + l1 / 2 - 10} y={v0 + tBot * 0.5 - 2.5} width="20" height="5" rx="1" fill="rgba(15, 23, 42, 0.9)" stroke="#38BDF8" strokeWidth="0.2" />
              <text x={u1 + l1 / 2} y={v0 + tBot * 0.5 + 0.8} fill="#BAE6FD" fontSize="2.0" fontFamily="monospace" fontWeight="bold" textAnchor="middle">
                Tuck: {T}{uSuffix}
              </text>
            </g>

            {/* Overall Dieline Footprint Badge */}
            <g>
              <rect
                x={u1 + l1 / 2 - 26}
                y={v1 + mainH * 0.85 - 3}
                width="52"
                height="6"
                rx="1.5"
                fill="rgba(15, 23, 42, 0.92)"
                stroke="#EF4444"
                strokeWidth="0.3"
              />
              <text
                x={u1 + l1 / 2}
                y={v1 + mainH * 0.85 + 1}
                fill="#FCA5A5"
                fontSize="2.4"
                fontFamily="monospace"
                fontWeight="bold"
                textAnchor="middle"
              >
                DIE: {flatW} × {flatH} {uSuffix} ({bStyle})
              </text>
            </g>
          </>
        );
      })()}
    </g>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════
export default function SheetPreview({
  partMode = 'TEXT', // 'TEXT' | 'COVER' | 'BOX'
  jobTitle = '',
  sheetWidth = 320,
  sheetHeight = 450,
  columns = 2,
  rows = 2,
  marginTop = 10,
  marginBottom = 10,
  marginLeft = 10,
  marginRight = 10,
  gutterX = 3,
  gutterY = 3,
  bleed = 3,
  cropMarks = true,
  cropMarkLength = 5,
  cropMarkOffset = 3,
  colorBars = true,
  cameraMarks = true,
  cameraMarkRadius = 5,
  cameraMarkSize = 10,
  cameraMarkOffset = 8,
  cameraMarkStyle = 'RING',
  cameraMarkPositions = 'CORNERS_AND_EDGES',
  collatingMarks = true,
  foldMarks = true,
  digitalBarcode = false,
  printTechnology = 'OFFSET',
  workStyle = 'SHEETWISE',
  impositionMode = 'PERFECT_BINDING',
  selectedLayout = 16,
  totalPages = 16,
  sheetIndex = 0,
  onSheetChange,
  thumbnails = [],
  pageViewports = [],
  thumbnailsLoading = false,
  thumbnailsProgress = 0,
  pageRotation = 0,
  pageOrientation = 'AUTO',
  bookWidth = null,
  bookHeight = null,
  bookPreset = null,
  // Cover studio parameters
  coverParams = {
    spineWidth: 5.3,
    flapWidth: 0,
    hasFlaps: false,
    bodyPageCount: 100,
    coverStock: '80gsm'
  },
  // Box studio parameters
  boxParams = {
    boxStyle: 'RTE',
    length: 100,
    width: 60,
    height: 140,
    glueTab: 15,
    tuckFlap: 15,
    flatWidth: 335,
    flatHeight: 176,
    interlockMode: 'INTERLOCKING',
    dielineOverlay: true
  },
  keylineElements = [],
  layoutShiftX = 0,
  layoutShiftY = 0,
  onLayoutShiftChange = null,
  upOffsets = {},
  onUpOffsetChange = null,
  upRotations = {},
  onUpRotationChange = null,
  selectedUpIndex = null,
  onSelectUp = null,
  onSwapUps = null,
  onPageChangeForUp = null,
  pageAllocation = {},
  multiPageGang = false,
  onLayoutCalculated = null,
  onFitSheetToObjects = null
}) {
  const [activeSide, setActiveSide] = useState('FRONT');
  const [showMargins, setShowMargins] = useState(true);
  const [showGutters, setShowGutters] = useState(true);
  const [showBleed, setShowBleed] = useState(true);
  const [showArtwork, setShowArtwork] = useState(true);
  const [showCustomKeylines, setShowCustomKeylines] = useState(true);
  const [isDragRepositionMode, setIsDragRepositionMode] = useState(false);
  const [draggingTarget, setDraggingTarget] = useState(null); // null | { type: 'UP', upIdx, clientX, clientY, initialX, initialY, baseX, baseY, cellW, cellH } | { type: 'LAYOUT', clientX, clientY, initialX, initialY }
  const [hoverSwapTarget, setHoverSwapTarget] = useState(null);
  const [liveDragOffset, setLiveDragOffset] = useState(null); // null | { upIdx, x, y } for 60fps real-time dragging preview
  const svgRef = useRef(null);

  const isDuplex = workStyle !== 'SIMPLEX' && workStyle !== 'SINGLE_SIDED';

  // ─── Standard Book Text Layout Geometry ─────────────────────────────────
  const textLayout = useMemo(() => {
    const sw = parseFloat(sheetWidth) || 320;
    const sh = parseFloat(sheetHeight) || 450;
    const mt = parseFloat(marginTop) || 0;
    const mb = parseFloat(marginBottom) || 0;
    const ml = parseFloat(marginLeft) || 0;
    const mr = parseFloat(marginRight) || 0;
    const gx = parseFloat(gutterX) || 0;
    const gy = parseFloat(gutterY) || 0;
    const bl = parseFloat(bleed) || 0;
    const c = Math.max(1, parseInt(columns) || 1);
    const r = Math.max(1, parseInt(rows) || 1);

    const printableW = sw - ml - mr;
    const printableH = sh - mt - mb;
    const cellW = (printableW - gx * (c - 1)) / c;
    const cellH = (printableH - gy * (r - 1)) / r;

    const cells = [];
    for (let row = 0; row < r; row++) {
      for (let col = 0; col < c; col++) {
        cells.push({
          row,
          col,
          x: ml + col * (cellW + gx),
          y: mt + row * (cellH + gy),
          w: cellW,
          h: cellH,
          idx: row * c + col
        });
      }
    }

    return { sw, sh, mt, mb, ml, mr, gx, gy, bl, c, r, cellW, cellH, cells, printableW, printableH };
  }, [sheetWidth, sheetHeight, marginTop, marginBottom, marginLeft, marginRight, gutterX, gutterY, bleed, columns, rows]);

  // ─── Cover Spread Geometry ──────────────────────────────────────────────
  const coverLayout = useMemo(() => {
    const sw = parseFloat(sheetWidth) || 450;
    const sh = parseFloat(sheetHeight) || 320;
    const mt = parseFloat(marginTop) || 10;
    const mb = parseFloat(marginBottom) || 10;
    const ml = parseFloat(marginLeft) || 10;
    const mr = parseFloat(marginRight) || 10;
    const bl = parseFloat(bleed) || 3;

    const spineW = parseFloat(coverParams?.spineWidth) || 5.3;
    const flapW = coverParams?.hasFlaps ? (parseFloat(coverParams?.flapWidth) || 60) : 0;

    const printableW = sw - ml - mr;
    const printableH = sh - mt - mb;

    const panelsTotalWidth = (flapW * 2) + spineW;
    const bookW = (printableW - panelsTotalWidth) / 2;
    const bookH = printableH;

    let currentX = ml;
    const panels = [];

    if (coverParams?.hasFlaps && flapW > 0) {
      panels.push({
        type: 'LEFT_FLAP',
        label: activeSide === 'FRONT' ? 'Back Flap' : 'Inside Flap',
        x: currentX,
        y: mt,
        w: flapW,
        h: bookH
      });
      currentX += flapW;
    }

    panels.push({
      type: 'BACK_COVER',
      label: activeSide === 'FRONT' ? 'Back Cover (P.4)' : 'Inside Front (P.2)',
      pageNumber: activeSide === 'FRONT' ? 4 : 2,
      x: currentX,
      y: mt,
      w: bookW,
      h: bookH,
      hasBarcodeZone: activeSide === 'FRONT'
    });
    currentX += bookW;

    const spineX = currentX;
    panels.push({
      type: 'SPINE',
      label: `Spine: ${spineW.toFixed(1)}mm`,
      x: currentX,
      y: mt,
      w: spineW,
      h: bookH,
      isSpine: true
    });
    currentX += spineW;

    panels.push({
      type: 'FRONT_COVER',
      label: activeSide === 'FRONT' ? 'Front Cover (P.1)' : 'Inside Back (P.3)',
      pageNumber: activeSide === 'FRONT' ? 1 : 3,
      x: currentX,
      y: mt,
      w: bookW,
      h: bookH
    });
    currentX += bookW;

    if (coverParams?.hasFlaps && flapW > 0) {
      panels.push({
        type: 'RIGHT_FLAP',
        label: activeSide === 'FRONT' ? 'Front Flap' : 'Inside Flap',
        x: currentX,
        y: mt,
        w: flapW,
        h: bookH
      });
    }

    return {
      sw, sh, mt, mb, ml, mr, bl, printableW, printableH,
      spineW, spineX, bookWidth: bookW, bookHeight: bookH, panels
    };
  }, [sheetWidth, sheetHeight, marginTop, marginBottom, marginLeft, marginRight, bleed, coverParams, activeSide]);

  // ─── Box / Packaging Layout Geometry ──────────────────────────────────
  const boxLayout = useMemo(() => {
    const sw = parseFloat(sheetWidth) || 584;
    const sh = parseFloat(sheetHeight) || 914;
    const mt = parseFloat(marginTop) || 10;
    const mb = parseFloat(marginBottom) || 10;
    const ml = parseFloat(marginLeft) || 10;
    const mr = parseFloat(marginRight) || 10;
    const gx = (parseFloat(gutterX) != null && !isNaN(parseFloat(gutterX))) ? parseFloat(gutterX) : 5.0;
    const gy = (parseFloat(gutterY) != null && !isNaN(parseFloat(gutterY))) ? parseFloat(gutterY) : 5.0;
    const bl = parseFloat(bleed) || 3;
    const c = Math.max(1, parseInt(columns) || 2);
    const r = Math.max(1, parseInt(rows) || 3);

    const printableW = Math.max(0, sw - ml - mr);
    const printableH = Math.max(0, sh - mt - mb);

    const isBox = partMode === 'BOX';
    const isInch = boxParams?.unit === 'inch';
    
    // Determine effective box dimensions (trimmed footprint - prioritizing exact trimmed dieline)
    const vpW = pageViewports?.[0]?.widthMM;
    const vpH = pageViewports?.[0]?.heightMM;
    const effBoxW_mm = parseFloat(boxParams?.effectiveBoxWidth) || 
      (isInch ? (parseFloat(boxParams?.flatWidth) || 11.84) * 25.4 : (parseFloat(boxParams?.flatWidth) || 300));
    const effBoxH_mm = parseFloat(boxParams?.effectiveBoxHeight) || 
      (isInch ? (parseFloat(boxParams?.flatHeight) || 9.37) * 25.4 : (parseFloat(boxParams?.flatHeight) || 238));

    const isRot = (parseInt(pageRotation, 10) || 0) === 90 || (parseInt(pageRotation, 10) || 0) === 270;
    const effW = isRot ? effBoxH_mm : effBoxW_mm;
    const effH = isRot ? effBoxW_mm : effBoxH_mm;

    const interlockMode = boxParams?.interlockMode || 'STANDARD';

    // Phase 1: Determine page assignment, rotation, and dimensions for every cell
    const cellMeta = [];
    for (let row = 0; row < r; row++) {
      for (let col = 0; col < c; col++) {
        const idx = row * c + col;
        let rot = 0;
        if (interlockMode === 'INTERLOCKING' || interlockMode === 'DUTCH') {
          if (r === 1 && c > 1) {
            rot = (col % 2 === 1) ? 180 : 0;
          } else {
            rot = (row % 2 === 1) ? 180 : 0;
          }
        } else if (interlockMode === 'HEAD_TO_HEAD') {
          rot = (row % 2 === 0) ? 180 : 0;
        }

        const indRot = Number(upRotations?.[idx] ?? upRotations?.[String(idx)] ?? 0);
        rot = (rot + indRot) % 360;

        let shiftX = 0;
        let shiftY = 0;
        const isFlippedInterlock =
          (interlockMode === 'INTERLOCKING' || interlockMode === 'DUTCH') &&
          ((r === 1 && c > 1) ? (col % 2 === 1) : (row % 2 === 1));
        if (isFlippedInterlock) {
          const rawSX = parseFloat(boxParams?.interlockShiftX || 0);
          const rawSY = parseFloat(boxParams?.interlockShiftY || 0);
          shiftX = isInch ? rawSX * 25.4 : rawSX;
          shiftY = isInch ? rawSY * 25.4 : rawSY;
        }

        // Individual up offset (liveDragOffset takes priority for real-time 60fps movement while dragging)
        const indOffset = upOffsets?.[idx] || upOffsets?.[String(idx)] || { x: 0, y: 0 };
        const isThisCellLive = liveDragOffset && liveDragOffset.upIdx === idx;
        const upOffsetX = isThisCellLive ? liveDragOffset.x : parseFloat(indOffset.x || 0);
        const upOffsetY = isThisCellLive ? liveDragOffset.y : parseFloat(indOffset.y || 0);

        // Multi-page page allocation
        let assignedPage = activeSide === 'FRONT'
          ? Math.min(parseInt(totalPages, 10) || 1, (parseInt(sheetIndex, 10) || 0) + 1)
          : (parseInt(totalPages, 10) >= 2 ? 2 : 1);

        let isSlotEmpty = false;
        if (pageAllocation && (pageAllocation[idx] !== undefined || pageAllocation[String(idx)] !== undefined)) {
          const allocVal = pageAllocation[idx] ?? pageAllocation[String(idx)];
          if (allocVal === 'NONE' || allocVal === null || allocVal === 0 || allocVal === '') {
            isSlotEmpty = true;
            assignedPage = null;
          } else {
            assignedPage = parseInt(allocVal, 10);
          }
        } else if (multiPageGang && parseInt(totalPages, 10) > 1) {
          const sheetBase = (parseInt(sheetIndex, 10) || 0) * (r * c);
          const computedPage = sheetBase + idx + 1;
          if (computedPage > parseInt(totalPages, 10)) {
            isSlotEmpty = true;
            assignedPage = null;
          } else {
            assignedPage = computedPage;
          }
        }

        // Determine this artwork's true physical dimensions
        const pageIdx = assignedPage ? assignedPage - 1 : 0;
        const isMultiSource = Boolean(
          (multiPageGang && parseInt(totalPages, 10) > 1) ||
          boxParams?.isGangJob ||
          (boxParams?.gangFiles?.length > 1)
        );
        const rawW = isMultiSource
          ? (pageViewports?.[pageIdx]?.widthMM || boxParams?.gangFiles?.[pageIdx]?.widthMM || effBoxW_mm)
          : effBoxW_mm;
        const rawH = isMultiSource
          ? (pageViewports?.[pageIdx]?.heightMM || boxParams?.gangFiles?.[pageIdx]?.heightMM || effBoxH_mm)
          : effBoxH_mm;

        const isCellRot = rot === 90 || rot === 270;
        const itemW = isCellRot ? rawH : rawW;
        const itemH = isCellRot ? rawW : rawH;

        cellMeta.push({
          row,
          col,
          idx,
          rot,
          shiftX,
          shiftY,
          upOffsetX,
          upOffsetY,
          assignedPage,
          isSlotEmpty,
          rawW,
          rawH,
          itemW: isBox ? itemW : Math.max(10, (printableW - gx * (c - 1)) / c),
          itemH: isBox ? itemH : Math.max(10, (printableH - gy * (r - 1)) / r)
        });
      }
    }

    // Phase 2: Compute per-column widths and per-row heights to prevent any overlapping
    const colWidths = new Array(c).fill(0);
    const rowHeights = new Array(r).fill(0);

    cellMeta.forEach(cm => {
      if (!cm.isSlotEmpty) {
        colWidths[cm.col] = Math.max(colWidths[cm.col], cm.itemW);
        rowHeights[cm.row] = Math.max(rowHeights[cm.row], cm.itemH);
      }
    });

    // Fallbacks for empty columns or rows
    for (let j = 0; j < c; j++) {
      if (colWidths[j] === 0) colWidths[j] = effW;
    }
    for (let k = 0; k < r; k++) {
      if (rowHeights[k] === 0) rowHeights[k] = effH;
    }

    const colStartX = [0];
    for (let j = 1; j < c; j++) {
      colStartX[j] = colStartX[j - 1] + colWidths[j - 1] + gx;
    }
    const rawInterlockSX = (interlockMode === 'INTERLOCKING' || interlockMode === 'DUTCH') && (r > 1 || c > 1)
      ? (isInch ? (parseFloat(boxParams?.interlockShiftX || 0) * 25.4) : (parseFloat(boxParams?.interlockShiftX || 0)))
      : 0;
    const layoutW_calc = colStartX[c - 1] + colWidths[c - 1] + Math.abs(rawInterlockSX);

    const rowStartY = [0];
    for (let k = 1; k < r; k++) {
      rowStartY[k] = rowStartY[k - 1] + rowHeights[k - 1] + gy;
    }
    const layoutH_calc = rowStartY[r - 1] + rowHeights[r - 1];

    const customShiftX = parseFloat(layoutShiftX || boxParams?.layoutShiftX || 0);
    const customShiftY = parseFloat(layoutShiftY || boxParams?.layoutShiftY || 0);
    const startX = ml + Math.max(0, (printableW - layoutW_calc) / 2) + customShiftX;
    const startY = mt + Math.max(0, (printableH - layoutH_calc) / 2) + customShiftY;

    // Phase 3: Build final cells positioned cleanly without overlap
    const cells = cellMeta.map(cm => {
      const slotX = startX + colStartX[cm.col];
      const slotY = startY + rowStartY[cm.row];
      // Center within its slot cell
      const baseCellX = slotX + Math.max(0, (colWidths[cm.col] - cm.itemW) / 2);
      const baseCellY = slotY + Math.max(0, (rowHeights[cm.row] - cm.itemH) / 2);
      const effShiftX = rawInterlockSX < 0
        ? (cm.shiftX !== 0 ? 0 : Math.abs(rawInterlockSX))
        : cm.shiftX;

      return {
        row: cm.row,
        col: cm.col,
        x: baseCellX + effShiftX + cm.upOffsetX,
        y: baseCellY - cm.shiftY + cm.upOffsetY,
        w: cm.itemW,
        h: cm.itemH,
        rawW: cm.rawW,
        rawH: cm.rawH,
        rot: cm.rot,
        idx: cm.idx,
        page: cm.assignedPage,
        isSlotEmpty: cm.isSlotEmpty,
        upOffsetX: cm.upOffsetX,
        upOffsetY: cm.upOffsetY
      };
    });

    const cellW = colWidths[0] || effW;
    const cellH = rowHeights[0] || effH;

    const flatW = parseFloat(boxParams?.flatWidth) || (isInch ? cellW / 25.4 : cellW);
    const flatH = parseFloat(boxParams?.flatHeight) || (isInch ? cellH / 25.4 : cellH);
    const boxArea = (c * r) * (isInch ? (flatW * 25.4) * (flatH * 25.4) : flatW * flatH);
    const sheetArea = sw * sh;
    const efficiencyPct = Math.min(100, Math.round((boxArea / sheetArea) * 1000) / 10);
    const wastePct = Math.round((100 - efficiencyPct) * 10) / 10;

    // Calculate layout bounding box (considering non-empty cells)
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const activeCellsForBounds = cells.filter(c => !c.isSlotEmpty);
    const targetCells = activeCellsForBounds.length > 0 ? activeCellsForBounds : cells;
    targetCells.forEach(cell => {
      if (cell.x < minX) minX = cell.x;
      if (cell.x + cell.w > maxX) maxX = cell.x + cell.w;
      if (cell.y < minY) minY = cell.y;
      if (cell.y + cell.h > maxY) maxY = cell.y + cell.h;
    });

    const layoutW_mm = isFinite(maxX - minX) ? Math.max(0, maxX - minX) : 0;
    const layoutH_mm = isFinite(maxY - minY) ? Math.max(0, maxY - minY) : 0;
    const dimW_text = isInch ? `${(layoutW_mm / 25.4).toFixed(2)}"` : `${layoutW_mm.toFixed(1)} mm`;
    const dimH_text = isInch ? `${(layoutH_mm / 25.4).toFixed(2)}"` : `${layoutH_mm.toFixed(1)} mm`;
    const sheetW_in = Math.round(sw / 25.4);
    const sheetH_in = Math.round(sh / 25.4);
    const sheetSizeText = isInch ? `${Math.min(sheetW_in, sheetH_in)} x ${Math.max(sheetW_in, sheetH_in)} inch` : `${Math.round(sw)} x ${Math.round(sh)} mm`;

    return {
      sw, sh, mt, mb, ml, mr, gx, gy, bl, c, r, cellW, cellH, cells,
      startX, startY,
      printableW, printableH, efficiencyPct, wastePct,
      minX, maxX, minY, maxY, layoutW_mm, layoutH_mm, isInch, dimW_text, dimH_text, sheetSizeText
    };
  }, [
    sheetWidth, sheetHeight, marginTop, marginBottom, marginLeft, marginRight,
    gutterX, gutterY, bleed, columns, rows, boxParams, activeSide, totalPages,
    partMode, sheetIndex, pageViewports, upOffsets, liveDragOffset, layoutShiftX,
    layoutShiftY, pageAllocation, multiPageGang, pageRotation
  ]);

  // Notify parent component about current calculated layout bounding box
  useEffect(() => {
    if (partMode === 'BOX' && boxLayout && onLayoutCalculated) {
      onLayoutCalculated({
        cells: boxLayout.cells,
        minX: boxLayout.minX,
        maxX: boxLayout.maxX,
        minY: boxLayout.minY,
        maxY: boxLayout.maxY,
        layoutW_mm: boxLayout.layoutW_mm,
        layoutH_mm: boxLayout.layoutH_mm
      });
    }
  }, [partMode, boxLayout?.layoutW_mm, boxLayout?.layoutH_mm, boxLayout?.minX, boxLayout?.minY, boxLayout?.maxX, boxLayout?.maxY, boxLayout?.cells, onLayoutCalculated]);

  // ─── Total Signatures / Forms ───────────────────────────────────────────
  const layoutPagesCount = parseInt(selectedLayout, 10) || 16;
  const totalBookPages = parseInt(totalPages, 10) || 16;
  const isMultiPageGang = Boolean(multiPageGang || boxParams?.multiPageGang);
  const totalSignatures = partMode === 'BOX'
    ? (isMultiPageGang && totalBookPages > 1
        ? Math.max(1, Math.ceil(totalBookPages / (boxLayout.c * boxLayout.r)))
        : Math.max(1, totalBookPages))
    : Math.max(1, Math.ceil(totalBookPages / layoutPagesCount));

  // Resolved page cells for TEXT mode
  const textCells = useMemo(() => {
    return resolveSignaturePlacements({
      layoutPages: layoutPagesCount,
      totalPages: totalBookPages,
      signatureIndex: parseInt(sheetIndex, 10) || 0,
      side: activeSide,
      impositionMode,
      cols: textLayout.c,
      rows: textLayout.r,
      workStyle
    });
  }, [layoutPagesCount, totalBookPages, sheetIndex, activeSide, impositionMode, textLayout.c, textLayout.r, workStyle]);

  // SVG viewBox
  const isBoxMode = partMode === 'BOX';
  const pad = isBoxMode ? 32 : 24;
  const sw = partMode === 'COVER' ? coverLayout.sw : (partMode === 'BOX' ? boxLayout.sw : textLayout.sw);
  const sh = partMode === 'COVER' ? coverLayout.sh : (partMode === 'BOX' ? boxLayout.sh : textLayout.sh);
  let vbMinX = 0;
  let vbMinY = 0;
  let vbW = sw + pad * 2;
  let vbH = sh + pad * 2;
  if (isBoxMode && boxLayout) {
    const overflowL = Math.max(0, -boxLayout.minX + pad);
    const overflowT = Math.max(0, -boxLayout.minY + pad);
    const overflowR = Math.max(0, (boxLayout.maxX || 0) - sw + pad);
    const overflowB = Math.max(0, (boxLayout.maxY || 0) - sh + pad);
    vbMinX = -overflowL;
    vbMinY = -overflowT;
    vbW = sw + pad * 2 + overflowL + overflowR;
    vbH = sh + pad * 2 + overflowT + overflowB;
  }

  const currentSigStart = (parseInt(sheetIndex, 10) || 0) * layoutPagesCount + 1;
  const currentSigEnd = Math.min(currentSigStart + layoutPagesCount - 1, totalBookPages);

  // Seamless global window mouse tracking for dragging individual ups or sheet layout
  useEffect(() => {
    if (!draggingTarget) return;

    const handleMouseMove = (e) => {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const scaleX = vbW / rect.width;
      const scaleY = vbH / rect.height;
      const dx = (e.clientX - draggingTarget.clientX) * scaleX;
      const dy = (e.clientY - draggingTarget.clientY) * scaleY;

      if (draggingTarget.type === 'UP') {
        const rawX = draggingTarget.initialX + dx;
        const rawY = draggingTarget.initialY + dy;

        // Restrict drag inside available sheet printable space
        const ml = boxLayout.ml || 0;
        const mr = boxLayout.mr || 0;
        const mt = boxLayout.mt || 0;
        const mb = boxLayout.mb || 0;
        // Allow free positioning across canvas beyond sheet edge so operator can arrange & fit sheet
        const minX = -150;
        const maxX = boxLayout.sw + 300;
        const minY = -150;
        const maxY = boxLayout.sh + 300;

        const targetAbsX = Math.max(minX, Math.min(maxX, draggingTarget.baseX + rawX));
        const targetAbsY = Math.max(minY, Math.min(maxY, draggingTarget.baseY + rawY));
        const clampedX = Math.round((targetAbsX - draggingTarget.baseX) * 10) / 10;
        const clampedY = Math.round((targetAbsY - draggingTarget.baseY) * 10) / 10;

        // Immediately update live local drag state for instantaneous preview rendering
        setLiveDragOffset({ upIdx: draggingTarget.upIdx, x: clampedX, y: clampedY });
        onUpOffsetChange?.(draggingTarget.upIdx, clampedX, clampedY);

        // Direct freeform positioning without accidental slot swapping
        setHoverSwapTarget(null);
      } else if (draggingTarget.type === 'LAYOUT') {
        const newX = Math.round((draggingTarget.initialX + dx) * 10) / 10;
        const newY = Math.round((draggingTarget.initialY + dy) * 10) / 10;
        onLayoutShiftChange?.(newX, newY);
      }
    };

    const handleMouseUp = () => {
      if (draggingTarget && draggingTarget.type === 'UP') {
        if (hoverSwapTarget !== null) {
          onSwapUps?.(draggingTarget.upIdx, hoverSwapTarget);
        } else if (liveDragOffset) {
          onUpOffsetChange?.(draggingTarget.upIdx, liveDragOffset.x, liveDragOffset.y);
        }
      }
      setDraggingTarget(null);
      setHoverSwapTarget(null);
      setLiveDragOffset(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingTarget, hoverSwapTarget, liveDragOffset, vbW, vbH, boxLayout, onUpOffsetChange, onLayoutShiftChange, onSwapUps]);

  return (
    <div className="w-full">
      {/* ─── Top Control Bar ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        {/* Side toggle (Front / Back) */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setActiveSide('FRONT')}
            className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg border transition-all ${activeSide === 'FRONT'
                ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300 shadow-sm shadow-cyan-500/10'
                : 'bg-[#141C2A] border-[#233045] text-slate-400 hover:text-slate-200'
              }`}
          >
            {partMode === 'COVER' ? 'OUTSIDE COVER' : 'FRONT SIDE'}
          </button>
          {isDuplex && (
            <button
              onClick={() => setActiveSide('BACK')}
              className={`px-3 py-1.5 text-xs font-mono font-bold rounded-lg border transition-all ${activeSide === 'BACK'
                  ? 'bg-indigo-500/20 border-indigo-500/60 text-indigo-300 shadow-sm shadow-indigo-500/10'
                  : 'bg-[#141C2A] border-[#233045] text-slate-400 hover:text-slate-200'
                }`}
            >
              {partMode === 'COVER' ? 'INSIDE COVER' : 'BACK SIDE'}
            </button>
          )}
        </div>

        {/* Form / Signature info badge */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-[#141C2A] border border-[#233045] text-xs font-mono text-slate-300">
          {partMode === 'COVER' ? (
            <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <Bookmark className="w-3.5 h-3.5 text-amber-400" />
              Wraparound Cover Spread ({coverParams?.spineWidth?.toFixed(1) || '5.3'}mm Spine)
              <span className="text-slate-500">•</span>
              <span className="text-cyan-400 font-semibold">Sheet: {sw} × {sh} mm</span>
            </span>
          ) : partMode === 'BOX' ? (
            <span className="flex items-center gap-1.5 flex-wrap">
              <Package className="w-3.5 h-3.5 text-emerald-400" />
              {(boxParams?.isGangJob || boxParams?.multiPageGang || multiPageGang) ? (
                <>
                  <strong className="text-cyan-300 font-bold">
                    ⚡ Multi-File Gang ({boxLayout.cells.filter(c => !c.isSlotEmpty).length} Artworks Placed • {boxLayout.c}×{boxLayout.r} Grid)
                  </strong>
                  <span className="text-slate-500">•</span>
                  <span className="text-cyan-400 font-semibold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/60">
                    Sheet: {sw} × {sh} mm ({Number(sw / 25.4).toFixed(2)}" × {Number(sh / 25.4).toFixed(2)}")
                  </span>
                  <span className="text-slate-500">•</span>
                  <span className="text-emerald-400 font-semibold">
                    Layout: {boxLayout.layoutW_mm.toFixed(1)} × {boxLayout.layoutH_mm.toFixed(1)} mm ({Number(boxLayout.layoutW_mm / 25.4).toFixed(2)}" × {Number(boxLayout.layoutH_mm / 25.4).toFixed(2)}")
                  </span>
                </>
              ) : (
                <>
                  <strong className="text-emerald-300">
                    Box Packaging {totalSignatures > 1 ? `(Sheet ${(parseInt(sheetIndex, 10) || 0) + 1} of ${totalSignatures})` : ''} ({boxLayout.c}×{boxLayout.r} = {boxLayout.c * boxLayout.r}-Up)
                  </strong>
                  <span className="text-slate-500">•</span>
                  <span className="text-cyan-400 font-semibold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/60">
                    Sheet: {sw} × {sh} mm ({Number(sw / 25.4).toFixed(2)}" × {Number(sh / 25.4).toFixed(2)}")
                  </span>
                  <span className="text-slate-500">•</span>
                  <span className="text-emerald-400 font-semibold">
                    Flat Box: {parseFloat(boxParams?.flatWidth) || boxLayout.cellW} × {parseFloat(boxParams?.flatHeight) || boxLayout.cellH} mm ({Number((parseFloat(boxParams?.flatWidth) || boxLayout.cellW) / 25.4).toFixed(2)}" × {Number((parseFloat(boxParams?.flatHeight) || boxLayout.cellH) / 25.4).toFixed(2)}")
                  </span>
                </>
              )}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 flex-wrap">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <strong className="text-cyan-300">Signature {(parseInt(sheetIndex, 10) || 0) + 1} of {totalSignatures}</strong>
              <span className="text-slate-500">•</span>
              <span>Pages {currentSigStart}–{currentSigEnd}</span>
              <span className="text-slate-500">•</span>
              <span className="text-slate-400">{layoutPagesCount}PP {impositionMode}</span>
              <span className="text-slate-500">•</span>
              <span className="text-cyan-400 font-semibold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/60">
                Sheet: {sw} × {sh} mm ({Number(sw / 25.4).toFixed(2)}" × {Number(sh / 25.4).toFixed(2)}")
              </span>
              {bookWidth && bookHeight ? (
                <>
                  <span className="text-slate-500">•</span>
                  <span className="text-emerald-400 font-semibold">
                    Book Trim: {bookWidth} × {bookHeight} mm ({Number(bookWidth / 25.4).toFixed(2)}" × {Number(bookHeight / 25.4).toFixed(2)}")
                  </span>
                </>
              ) : null}
            </span>
          )}
        </div>

        {/* View toggles */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {thumbnailsLoading && (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-cyan-950/80 border border-cyan-800 text-[10px] font-mono text-cyan-300">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              <span>Rendering PDF {thumbnailsProgress}%</span>
            </div>
          )}

          {thumbnails && thumbnails.length > 0 && (
            <button
              onClick={() => setShowArtwork(!showArtwork)}
              className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg border transition-all flex items-center gap-1.5 ${showArtwork
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                  : 'bg-[#141C2A] border-[#233045] text-slate-400 hover:text-slate-200'
                }`}
              title="Toggle between real PDF artwork preview and schematic layout"
            >
              {showArtwork ? <Eye className="w-3 h-3 text-emerald-400" /> : <EyeOff className="w-3 h-3 text-slate-400" />}
              {showArtwork ? 'ARTWORK' : 'WIREFRAME'}
            </button>
          )}

          {[
            { label: 'Margins', state: showMargins, set: setShowMargins },
            { label: 'Gutters', state: showGutters, set: setShowGutters },
            { label: 'Bleed', state: showBleed, set: setShowBleed },
            ...(keylineElements && keylineElements.length > 0
              ? [{ label: `Keylines (${keylineElements.length})`, state: showCustomKeylines, set: setShowCustomKeylines, isKeyline: true }]
              : [])
          ].map((t) => (
            <button
              key={t.label}
              onClick={() => t.set(!t.state)}
              className={`px-2 py-1 text-[9px] font-mono rounded border transition-all cursor-pointer ${t.state
                  ? (t.isKeyline ? 'bg-fuchsia-950/80 border-fuchsia-500 text-fuchsia-300 font-bold' : 'bg-[#1A2436] border-cyan-800/50 text-cyan-400')
                  : 'bg-[#10141D] border-[#233045] text-slate-500'
                }`}
            >
              {t.label}
            </button>
          ))}

          {/* Interactive Drag & Reposition Toggle */}
          {partMode === 'BOX' && (
            <button
              type="button"
              onClick={() => setIsDragRepositionMode(prev => !prev)}
              className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg border transition-all flex items-center gap-1.5 cursor-pointer ${
                isDragRepositionMode
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                  : 'bg-[#141C2A] border-[#233045] text-slate-400 hover:text-amber-300'
              }`}
              title="Click and drag directly on sheet preview to position cartons"
            >
              <Move className="w-3 h-3" />
              <span>{isDragRepositionMode ? '✋ DRAGGING ACTIVE' : '✋ DRAG TO POSITION'}</span>
            </button>
          )}

          {/* Fit Sheet to Placed Objects Button */}
          {partMode === 'BOX' && onFitSheetToObjects && (
            <button
              type="button"
              onClick={onFitSheetToObjects}
              className="px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg border border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm shadow-emerald-500/10"
              title="Automatically resize press sheet to fit all placed objects"
            >
              <Maximize2 className="w-3 h-3 text-emerald-400" />
              <span>FIT SHEET TO OBJECTS</span>
            </button>
          )}

          {/* Individual Up Shift Status */}
          {partMode === 'BOX' && Object.keys(upOffsets || {}).some(k => upOffsets[k]?.x || upOffsets[k]?.y) && (
            <div className="flex items-center gap-1.5 bg-[#141C2A] border border-cyan-500/40 rounded-lg px-2 py-0.5 text-[9px] font-mono text-cyan-300 shadow-sm">
              <span>Ups Custom Shifted</span>
              <button
                type="button"
                onClick={() => {
                  Object.keys(upOffsets || {}).forEach(k => onUpOffsetChange?.(k, 0, 0));
                }}
                className="ml-1 text-slate-400 hover:text-white underline cursor-pointer"
                title="Reset all individual up shifts"
              >
                Reset All Ups
              </button>
            </div>
          )}

          {partMode === 'BOX' && selectedUpIndex !== null && (
            <div className="flex items-center gap-2 bg-[#141C2A] border border-amber-500/50 rounded-lg px-2.5 py-1 text-[10px] font-mono text-amber-300 shadow-sm flex-wrap">
              <span className="font-bold">UP #{selectedUpIndex + 1}</span>
              {parseInt(totalPages, 10) > 1 && (
                <div className="flex items-center gap-1">
                  <span className="text-slate-400">Page:</span>
                  <select
                    value={pageAllocation[selectedUpIndex] ?? (selectedUpIndex + 1)}
                    onChange={(e) => onPageChangeForUp?.(selectedUpIndex, parseInt(e.target.value, 10))}
                    className="bg-[#10141D] border border-slate-700 rounded px-1.5 py-0.5 text-white font-bold text-[10px]"
                  >
                    {Array.from({ length: parseInt(totalPages, 10) }, (_, pI) => (
                      <option key={pI + 1} value={pI + 1}>Page {pI + 1}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex items-center gap-1">
                <span className="text-slate-400">Swap with:</span>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value !== '') {
                      onSwapUps?.(selectedUpIndex, parseInt(e.target.value, 10));
                    }
                  }}
                  className="bg-[#10141D] border border-cyan-800 rounded px-1.5 py-0.5 text-cyan-300 font-bold text-[10px]"
                >
                  <option value="">Choose UP...</option>
                  {boxLayout.cells.filter(c => c.idx !== selectedUpIndex).map(c => (
                    <option key={c.idx} value={c.idx}>UP #{c.idx + 1} (P.{c.page || 1})</option>
                  ))}
                </select>
              </div>
              {(upOffsets?.[selectedUpIndex]?.x || upOffsets?.[selectedUpIndex]?.y) && (
                <button
                  type="button"
                  onClick={() => onUpOffsetChange?.(selectedUpIndex, 0, 0)}
                  className="ml-1 text-slate-400 hover:text-white underline cursor-pointer"
                  title="Reset selected up offset"
                >
                  Reset Offset
                </button>
              )}
            </div>
          )}

          {partMode === 'BOX' && (layoutShiftX !== 0 || layoutShiftY !== 0) && (
            <div className="flex items-center gap-1.5 bg-[#141C2A] border border-amber-500/40 rounded-lg px-2 py-0.5 text-[9px] font-mono text-amber-300 shadow-sm">
              <span>Sheet Shift: X {layoutShiftX > 0 ? `+${layoutShiftX}` : layoutShiftX}mm | Y {layoutShiftY > 0 ? `+${layoutShiftY}` : layoutShiftY}mm</span>
              <button
                type="button"
                onClick={() => onLayoutShiftChange?.(0, 0)}
                className="ml-1 text-slate-400 hover:text-white underline cursor-pointer"
                title="Reset layout shift to center"
              >
                Reset
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ─── SVG Canvas ─────────────────────────────────────────────────── */}
      <div className="relative bg-[#2D3139] rounded-2xl overflow-hidden border border-[#3E4552] shadow-2xl">
        {isDragRepositionMode && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 bg-amber-500/90 text-slate-950 font-mono text-[10px] font-bold px-3 py-1 rounded-full shadow-lg flex items-center gap-1.5 pointer-events-none">
            <Move className="w-3 h-3" />
            <span>Click & Drag ANY INDIVIDUAL UP or drag sheet to reposition</span>
          </div>
        )}
        <svg
          ref={svgRef}
          viewBox={`${vbMinX} ${vbMinY} ${vbW} ${vbH}`}
          className={`w-full h-auto ${draggingTarget ? (draggingTarget.type === 'UP' ? 'cursor-grabbing' : 'cursor-move') : ''}`}
          style={{ maxHeight: '540px' }}
          xmlns="http://www.w3.org/2000/svg"
          onMouseDown={(e) => {
            // Clicking background press table pans the entire sheet layout
            setDraggingTarget({
              type: 'LAYOUT',
              clientX: e.clientX,
              clientY: e.clientY,
              initialX: parseFloat(layoutShiftX || boxParams?.layoutShiftX || 0),
              initialY: parseFloat(layoutShiftY || boxParams?.layoutShiftY || 0)
            });
          }}
        >
          {/* Press table background */}
          <rect x="0" y="0" width={vbW} height={vbH} fill="#23272F" />

          {/* Grid pattern */}
          <defs>
            <pattern id="gridDots" width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="0.4" fill="rgba(255,255,255,0.06)" />
            </pattern>
          </defs>
          <rect x="0" y="0" width={vbW} height={vbH} fill="url(#gridDots)" />

          {/* Sheet drop shadow */}
          <rect
            x={pad + 2.5}
            y={pad + 2.5}
            width={sw}
            height={sh}
            rx="1.5"
            fill="rgba(0,0,0,0.4)"
          />

          {/* Physical Sheet Paper */}
          <rect
            x={pad}
            y={pad}
            width={sw}
            height={sh}
            rx="1"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="0.3"
          />

          {/* ═════════════════════════════════════════════════════════════════
              SHEET DIMENSIONS & KLD CAD ANNOTATIONS
             ═════════════════════════════════════════════════════════════════ */}
          {isBoxMode ? (
            /* ─── PACKAGING CAD / KLD PROOF PRESENTATION (Matches Image 2) ─── */
            <g className="kld-cad-annotations">
              {/* 1. Header Title */}
              <text
                x={pad + sw / 2}
                y={pad - 18}
                textAnchor="middle"
                fontSize="4.5"
                fontFamily="monospace"
                fontWeight="bold"
                fill="#0F172A"
              >
                {`${(jobTitle || 'Acuzie 100 Ml MAIN FILE_EXPANDED_FINAL').replace(/\.pdf$/i, '')} _ KLD _ Sheet Size ${boxLayout.sheetSizeText} _ ${boxLayout.c * boxLayout.r} ups`}
              </text>

              {/* 2. Top Horizontal CAD Dimension Line (Layout Width, e.g. 25.01") */}
              <g className="kld-top-dimension">
                {/* Vertical extension lines from layout top to dimension line */}
                <line
                  x1={pad + boxLayout.minX}
                  y1={pad + boxLayout.minY}
                  x2={pad + boxLayout.minX}
                  y2={pad - 8}
                  stroke="#0284C7"
                  strokeWidth="0.35"
                />
                <line
                  x1={pad + boxLayout.maxX}
                  y1={pad + boxLayout.minY}
                  x2={pad + boxLayout.maxX}
                  y2={pad - 8}
                  stroke="#0284C7"
                  strokeWidth="0.35"
                />
                {/* Horizontal dimension line */}
                <line
                  x1={pad + boxLayout.minX}
                  y1={pad - 8}
                  x2={pad + boxLayout.maxX}
                  y2={pad - 8}
                  stroke="#0284C7"
                  strokeWidth="0.4"
                />
                {/* Arrowhead Left */}
                <path
                  d={`M ${pad + boxLayout.minX + 3.5} ${pad - 9.5} L ${pad + boxLayout.minX} ${pad - 8} L ${pad + boxLayout.minX + 3.5} ${pad - 6.5}`}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="0.45"
                />
                {/* Arrowhead Right */}
                <path
                  d={`M ${pad + boxLayout.maxX - 3.5} ${pad - 9.5} L ${pad + boxLayout.maxX} ${pad - 8} L ${pad + boxLayout.maxX - 3.5} ${pad - 6.5}`}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="0.45"
                />
                {/* Dimension Badge with White Background */}
                <rect
                  x={pad + (boxLayout.minX + boxLayout.maxX) / 2 - 16}
                  y={pad - 10.5}
                  width="32"
                  height="5.5"
                  rx="1"
                  fill="#FFFFFF"
                  stroke="#0284C7"
                  strokeWidth="0.35"
                />
                <text
                  x={pad + (boxLayout.minX + boxLayout.maxX) / 2}
                  y={pad - 6.5}
                  textAnchor="middle"
                  fontSize="3.6"
                  fontFamily="monospace"
                  fontWeight="bold"
                  fill="#0284C7"
                >
                  {boxLayout.dimW_text}
                </text>
              </g>

              {/* 3. Left Vertical CAD Dimension Line (Layout Height, e.g. 16.87") */}
              <g className="kld-left-dimension">
                {/* Horizontal extension lines from layout left to dimension line */}
                <line
                  x1={pad + boxLayout.minX}
                  y1={pad + boxLayout.minY}
                  x2={pad - 12}
                  y2={pad + boxLayout.minY}
                  stroke="#0284C7"
                  strokeWidth="0.35"
                />
                <line
                  x1={pad + boxLayout.minX}
                  y1={pad + boxLayout.maxY}
                  x2={pad - 12}
                  y2={pad + boxLayout.maxY}
                  stroke="#0284C7"
                  strokeWidth="0.35"
                />
                {/* Vertical dimension line */}
                <line
                  x1={pad - 12}
                  y1={pad + boxLayout.minY}
                  x2={pad - 12}
                  y2={pad + boxLayout.maxY}
                  stroke="#0284C7"
                  strokeWidth="0.4"
                />
                {/* Arrowhead Top */}
                <path
                  d={`M ${pad - 13.5} ${pad + boxLayout.minY + 3.5} L ${pad - 12} ${pad + boxLayout.minY} L ${pad - 10.5} ${pad + boxLayout.minY + 3.5}`}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="0.45"
                />
                {/* Arrowhead Bottom */}
                <path
                  d={`M ${pad - 13.5} ${pad + boxLayout.maxY - 3.5} L ${pad - 12} ${pad + boxLayout.maxY} L ${pad - 10.5} ${pad + boxLayout.maxY - 3.5}`}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="0.45"
                />
                {/* Vertical Dimension Badge with White Background (Rotated -90°) */}
                <g transform={`translate(${pad - 12}, ${pad + (boxLayout.minY + boxLayout.maxY) / 2}) rotate(-90)`}>
                  <rect
                    x="-16"
                    y="-2.75"
                    width="32"
                    height="5.5"
                    rx="1"
                    fill="#FFFFFF"
                    stroke="#0284C7"
                    strokeWidth="0.35"
                  />
                  <text
                    x="0"
                    y="1.2"
                    textAnchor="middle"
                    fontSize="3.6"
                    fontFamily="monospace"
                    fontWeight="bold"
                    fill="#0284C7"
                  >
                    {boxLayout.dimH_text}
                  </text>
                </g>
              </g>
            </g>
          ) : (
            /* ─── STANDARD SHEET DIMENSION BARS ────────────────────────────── */
            <>
              {/* Top Dimension: Sheet Width */}
              <g className="sheet-dimension-top">
                <line
                  x1={pad}
                  y1={pad}
                  x2={pad}
                  y2={pad - 15}
                  stroke="#0EA5E9"
                  strokeWidth="0.35"
                  strokeDasharray="2 1"
                  opacity="0.8"
                />
                <line
                  x1={pad + sw}
                  y1={pad}
                  x2={pad + sw}
                  y2={pad - 15}
                  stroke="#0EA5E9"
                  strokeWidth="0.35"
                  strokeDasharray="2 1"
                  opacity="0.8"
                />
                <line
                  x1={pad}
                  y1={pad - 8}
                  x2={pad + sw}
                  y2={pad - 8}
                  stroke="#0EA5E9"
                  strokeWidth="0.5"
                />
                <path
                  d={`M ${pad + 3} ${pad - 9.8} L ${pad} ${pad - 8} L ${pad + 3} ${pad - 6.2}`}
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="0.5"
                />
                <path
                  d={`M ${pad + sw - 3} ${pad - 9.8} L ${pad + sw} ${pad - 8} L ${pad + sw - 3} ${pad - 6.2}`}
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="0.5"
                />
                <rect
                  x={pad + sw / 2 - 36}
                  y={pad - 14}
                  width={72}
                  height={11}
                  rx="2.5"
                  fill="#0B132B"
                  stroke="#38BDF8"
                  strokeWidth="0.6"
                />
                <text
                  x={pad + sw / 2}
                  y={pad - 6.8}
                  textAnchor="middle"
                  fontSize="4.2"
                  fontFamily="monospace"
                  fontWeight="bold"
                  fill="#38BDF8"
                >
                  ↔ WIDTH: {sw} mm
                </text>
              </g>

              {/* Left Dimension: Sheet Height */}
              <g className="sheet-dimension-left">
                <line
                  x1={pad}
                  y1={pad}
                  x2={pad - 15}
                  y2={pad}
                  stroke="#0EA5E9"
                  strokeWidth="0.35"
                  strokeDasharray="2 1"
                  opacity="0.8"
                />
                <line
                  x1={pad}
                  y1={pad + sh}
                  x2={pad - 15}
                  y2={pad + sh}
                  stroke="#0EA5E9"
                  strokeWidth="0.35"
                  strokeDasharray="2 1"
                  opacity="0.8"
                />
                <line
                  x1={pad - 8}
                  y1={pad}
                  x2={pad - 8}
                  y2={pad + sh}
                  stroke="#0EA5E9"
                  strokeWidth="0.5"
                />
                <path
                  d={`M ${pad - 9.8} ${pad + 3} L ${pad - 8} ${pad} L ${pad - 6.2} ${pad + 3}`}
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="0.5"
                />
                <path
                  d={`M ${pad - 9.8} ${pad + sh - 3} L ${pad - 8} ${pad + sh} L ${pad - 6.2} ${pad + sh - 3}`}
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="0.5"
                />
                <g transform={`translate(${pad - 8}, ${pad + sh / 2}) rotate(-90)`}>
                  <rect
                    x={-36}
                    y={-5.5}
                    width={72}
                    height={11}
                    rx="2.5"
                    fill="#0B132B"
                    stroke="#38BDF8"
                    strokeWidth="0.6"
                  />
                  <text
                    x={0}
                    y={1.8}
                    textAnchor="middle"
                    fontSize="4.2"
                    fontFamily="monospace"
                    fontWeight="bold"
                    fill="#38BDF8"
                  >
                    ↕ HEIGHT: {sh} mm
                  </text>
                </g>
              </g>
            </>
          )}

          {/* CMYK Color Bars (Suppressed in Box KLD mode) */}
          {colorBars && !isBoxMode && (
            <>
              <ColorBar
                x={pad + (partMode === 'COVER' ? coverLayout.ml : textLayout.ml)}
                y={pad + 1.5}
                width={partMode === 'COVER' ? coverLayout.printableW : textLayout.printableW}
                height={Math.min(3, (partMode === 'COVER' ? coverLayout.mt : textLayout.mt) * 0.45)}
              />
              <ColorBar
                x={pad + (partMode === 'COVER' ? coverLayout.ml : textLayout.ml)}
                y={pad + sh - 1.5 - Math.min(3, (partMode === 'COVER' ? coverLayout.mb : textLayout.mb) * 0.45)}
                width={partMode === 'COVER' ? coverLayout.printableW : textLayout.printableW}
                height={Math.min(3, (partMode === 'COVER' ? coverLayout.mb : textLayout.mb) * 0.45)}
              />
            </>
          )}

          {/* Margins Boundary (Suppressed in Box KLD mode) */}
          {showMargins && !isBoxMode && (
            <rect
              x={pad + (partMode === 'COVER' ? coverLayout.ml : textLayout.ml)}
              y={pad + (partMode === 'COVER' ? coverLayout.mt : textLayout.mt)}
              width={partMode === 'COVER' ? coverLayout.printableW : textLayout.printableW}
              height={partMode === 'COVER' ? coverLayout.printableH : textLayout.printableH}
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="0.25"
              strokeDasharray="3 2"
              opacity="0.6"
            />
          )}

          {/* ═════════════════════════════════════════════════════════════════
              COVER SPREAD RENDERING
             ═════════════════════════════════════════════════════════════════ */}
          {partMode === 'COVER' && (
            <g>
              {/* Bleed outline for full cover spread */}
              {showBleed && coverLayout.bl > 0 && (
                <rect
                  x={pad + coverLayout.ml - coverLayout.bl}
                  y={pad + coverLayout.mt - coverLayout.bl}
                  width={coverLayout.printableW + coverLayout.bl * 2}
                  height={coverLayout.printableH + coverLayout.bl * 2}
                  fill="rgba(239, 68, 68, 0.05)"
                  stroke="#EF4444"
                  strokeWidth="0.2"
                  strokeDasharray="2 1"
                />
              )}

              {/* Cover Panels */}
              {coverLayout.panels.map((panel, pIdx) => {
                const isSpine = panel.isSpine;
                const pageNum = panel.pageNumber;
                const thumbUrl = (pageNum && thumbnails && thumbnails[pageNum - 1]) || null;
                const hasArtwork = Boolean(thumbUrl && showArtwork);

                return (
                  <g key={`cov-panel-${pIdx}`}>
                    {/* Panel rectangle */}
                    <rect
                      x={pad + panel.x}
                      y={pad + panel.y}
                      width={panel.w}
                      height={panel.h}
                      fill={isSpine ? '#E2E8F0' : (hasArtwork ? '#FFFFFF' : '#EFF6FF')}
                      stroke={isSpine ? '#94A3B8' : '#64748B'}
                      strokeWidth="0.3"
                    />

                    {/* Spine score lines & fold creases */}
                    {isSpine && (
                      <g>
                        {/* Left fold crease */}
                        <line
                          x1={pad + panel.x}
                          y1={pad + panel.y - 4}
                          x2={pad + panel.x}
                          y2={pad + panel.y + panel.h + 4}
                          stroke="#EF4444"
                          strokeWidth="0.35"
                          strokeDasharray="2 1.5"
                        />
                        {/* Right fold crease */}
                        <line
                          x1={pad + panel.x + panel.w}
                          y1={pad + panel.y - 4}
                          x2={pad + panel.x + panel.w}
                          y2={pad + panel.y + panel.h + 4}
                          stroke="#EF4444"
                          strokeWidth="0.35"
                          strokeDasharray="2 1.5"
                        />
                        {/* Vertical spine title / fold indicator */}
                        <text
                          x={pad + panel.x + panel.w / 2}
                          y={pad + panel.y + panel.h / 2}
                          textAnchor="middle"
                          fontSize={Math.max(2.5, Math.min(4, panel.w * 0.45))}
                          fontFamily="monospace"
                          fontWeight="bold"
                          fill="#475569"
                          transform={`rotate(90, ${pad + panel.x + panel.w / 2}, ${pad + panel.y + panel.h / 2})`}
                        >
                          SPINE • {panel.w.toFixed(1)} mm
                        </text>
                      </g>
                    )}

                    {/* Panel Artwork Thumbnail */}
                    {!isSpine && hasArtwork && (
                      <g>
                        <image
                          href={thumbUrl}
                          x={pad + panel.x}
                          y={pad + panel.y}
                          width={panel.w}
                          height={panel.h}
                          preserveAspectRatio="xMidYMid meet"
                        />
                        <rect
                          x={pad + panel.x + 2}
                          y={pad + panel.y + 2}
                          width={panel.label.length * 3.8 + 6}
                          height={6}
                          rx="1"
                          fill="rgba(15, 23, 42, 0.85)"
                        />
                        <text
                          x={pad + panel.x + 4}
                          y={pad + panel.y + 6.2}
                          fontSize="3"
                          fontFamily="monospace"
                          fontWeight="bold"
                          fill="#38BDF8"
                        >
                          {panel.label}
                        </text>
                      </g>
                    )}

                    {/* Wireframe view if no artwork */}
                    {!isSpine && !hasArtwork && (
                      <g>
                        <text
                          x={pad + panel.x + panel.w / 2}
                          y={pad + panel.y + panel.h / 2 - 4}
                          textAnchor="middle"
                          fontSize="7"
                          fontWeight="bold"
                          fontFamily="monospace"
                          fill="#334155"
                        >
                          {panel.label}
                        </text>
                        <text
                          x={pad + panel.x + panel.w / 2}
                          y={pad + panel.y + panel.h / 2 + 6}
                          textAnchor="middle"
                          fontSize="3.5"
                          fontFamily="monospace"
                          fill="#64748B"
                        >
                          {panel.w.toFixed(1)} × {panel.h.toFixed(1)} mm
                        </text>
                      </g>
                    )}

                    {/* Barcode Target Zone Box (Standard on Back Cover) */}
                    {panel.hasBarcodeZone && (
                      <g>
                        <rect
                          x={pad + panel.x + panel.w - 36}
                          y={pad + panel.y + panel.h - 26}
                          width={32}
                          height={22}
                          rx="1"
                          fill="rgba(255, 255, 255, 0.9)"
                          stroke="#64748B"
                          strokeWidth="0.25"
                          strokeDasharray="1.5 1"
                        />
                        <text
                          x={pad + panel.x + panel.w - 20}
                          y={pad + panel.y + panel.h - 15}
                          textAnchor="middle"
                          fontSize="2.5"
                          fontFamily="monospace"
                          fill="#475569"
                          fontWeight="bold"
                        >
                          ISBN / BARCODE
                        </text>
                        <text
                          x={pad + panel.x + panel.w - 20}
                          y={pad + panel.y + panel.h - 8}
                          textAnchor="middle"
                          fontSize="2"
                          fontFamily="monospace"
                          fill="#94A3B8"
                        >
                          ZONE
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Cover Bleed Marks & Crop Marks */}
              {cropMarks && (
                <CropMarksSVG
                  x={pad + coverLayout.ml}
                  y={pad + coverLayout.mt}
                  length={parseFloat(cropMarkLength) || 5}
                  offset={parseFloat(cropMarkOffset) || 2}
                  cellW={coverLayout.printableW}
                  cellH={coverLayout.printableH}
                />
              )}

              {/* Optional Key Die Lines (Cover Perimeter Cut) */}
              {Boolean(boxParams?.dielineOverlay) && (
                <g className="cover-key-die-lines">
                  <rect
                    x={pad + coverLayout.ml}
                    y={pad + coverLayout.mt}
                    width={coverLayout.printableW}
                    height={coverLayout.printableH}
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="0.45"
                    strokeDasharray="4 2"
                  />
                  <rect
                    x={pad + coverLayout.ml + 2}
                    y={pad + coverLayout.mt + 2}
                    width={38}
                    height={4.5}
                    rx="1"
                    fill="rgba(239, 68, 68, 0.9)"
                  />
                  <text
                    x={pad + coverLayout.ml + 21}
                    y={pad + coverLayout.mt + 5.2}
                    textAnchor="middle"
                    fontSize="2.4"
                    fontFamily="monospace"
                    fontWeight="bold"
                    fill="#FFFFFF"
                  >
                    KEY DIE LINE (COVER)
                  </text>
                </g>
              )}
            </g>
          )}

          {/* ═════════════════════════════════════════════════════════════════
              BOX & PACKAGING STUDIO RENDERING (N-UP STEP-AND-REPEAT)
             ═════════════════════════════════════════════════════════════════ */}
          {partMode === 'BOX' && (
            <g>
              {(() => {
                const sortedCells = [...boxLayout.cells].sort((a, b) => {
                  if (draggingTarget?.type === 'UP' && a.idx === draggingTarget.upIdx) return 1;
                  if (draggingTarget?.type === 'UP' && b.idx === draggingTarget.upIdx) return -1;
                  return a.idx - b.idx;
                });

                return sortedCells.map((cell) => {
                  const pageNum = cell.page || 1;
                  const thumbUrl = (thumbnails && (thumbnails[pageNum - 1] || thumbnails[0])) || null;
                  const hasArtwork = Boolean(thumbUrl && showArtwork);
                  const cx = pad + cell.x + cell.w / 2;
                  const cy = pad + cell.y + cell.h / 2;

                  const isCellSelected = selectedUpIndex === cell.idx;
                  const isCellDragging = draggingTarget?.type === 'UP' && draggingTarget?.upIdx === cell.idx;

                  return (
                    <g
                      key={`box-cell-${cell.idx}`}
                      style={{
                        cursor: isCellDragging ? 'grabbing' : 'grab',
                        touchAction: 'none',
                        filter: isCellDragging ? 'drop-shadow(0 10px 24px rgba(0,0,0,0.55))' : undefined
                      }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectUp?.(cell.idx);
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      onSelectUp?.(cell.idx);
                      setDraggingTarget({
                        type: 'UP',
                        upIdx: cell.idx,
                        clientX: e.clientX,
                        clientY: e.clientY,
                        initialX: cell.upOffsetX || 0,
                        initialY: cell.upOffsetY || 0,
                        baseX: cell.x - (cell.upOffsetX || 0),
                        baseY: cell.y - (cell.upOffsetY || 0),
                        cellW: cell.w,
                        cellH: cell.h
                      });
                    }}
                  >
                    {/* Defs clip path for trimmed cell artwork */}
                    <defs>
                      <clipPath id={`box-clip-${cell.idx}`}>
                        <rect
                          x={pad + cell.x}
                          y={pad + cell.y}
                          width={cell.w}
                          height={cell.h}
                          rx="0.5"
                        />
                      </clipPath>
                    </defs>

                    {/* Empty Slot Display (e.g. for Sheet 2 in Multi-Page Gang) */}
                    {cell.isSlotEmpty ? (
                      <g>
                        <rect
                          x={pad + cell.x}
                          y={pad + cell.y}
                          width={cell.w}
                          height={cell.h}
                          fill="#0F172A"
                          fillOpacity="0.45"
                          stroke={isCellSelected ? "#06B6D4" : "#475569"}
                          strokeWidth="0.8"
                          strokeDasharray="4 3"
                          rx="2"
                        />
                        <g transform={`translate(${pad + cell.x + cell.w / 2}, ${pad + cell.y + cell.h / 2})`} pointerEvents="none">
                          <text
                            x="0"
                            y="-2"
                            textAnchor="middle"
                            fontSize="5"
                            fontFamily="monospace"
                            fontWeight="bold"
                            fill="#64748B"
                          >
                            EMPTY SLOT
                          </text>
                          <text
                            x="0"
                            y="6"
                            textAnchor="middle"
                            fontSize="3.8"
                            fontFamily="monospace"
                            fill="#475569"
                          >
                            UP #{cell.idx + 1} (No Artwork)
                          </text>
                        </g>
                      </g>
                    ) : (
                      <>
                        {/* Solid pure white card background - ensures artwork never disappears while dragging */}
                        <rect
                          x={pad + cell.x}
                          y={pad + cell.y}
                          width={cell.w}
                          height={cell.h}
                          fill="#FFFFFF"
                          stroke={isCellSelected ? '#06B6D4' : (hasArtwork && boxLayout.gy < 0 ? 'none' : '#94A3B8')}
                          strokeWidth={isCellSelected ? "0.8" : "0.3"}
                          rx="0.5"
                        />

                        {/* Fallback state when artwork is loading or unavailable */}
                        {!hasArtwork && (
                          <g pointerEvents="none">
                            {thumbnailsLoading ? (
                              <g transform={`translate(${pad + cell.x + cell.w / 2}, ${pad + cell.y + cell.h / 2})`}>
                                <rect x="-38" y="-12" width="76" height="24" rx="4" fill="#0F172A" fillOpacity="0.9" stroke="#06B6D4" strokeWidth="0.8" />
                                <circle cx="-22" cy="0" r="3.5" fill="none" stroke="#06B6D4" strokeWidth="1.2" strokeDasharray="12 6" className="animate-spin" />
                                <text x="3" y="3.5" textAnchor="middle" fontSize="3.5" fontFamily="monospace" fill="#38BDF8" fontWeight="bold">
                                  LOADING PREVIEW...
                                </text>
                              </g>
                            ) : (
                              <g transform={`translate(${pad + cell.x + cell.w / 2}, ${pad + cell.y + cell.h / 2})`}>
                                <text x="0" y="-2" textAnchor="middle" fontSize="5" fontFamily="monospace" fontWeight="bold" fill="#334155">
                                  UP #{cell.idx + 1}
                                </text>
                                <text x="0" y="5" textAnchor="middle" fontSize="3.5" fontFamily="monospace" fill="#64748B">
                                  {cell.w.toFixed(1)} × {cell.h.toFixed(1)} mm
                                </text>
                              </g>
                            )}
                          </g>
                        )}

                        {/* Active Selection / Dragging Highlight Ring */}
                        {(isCellSelected || isCellDragging) && (
                          <rect
                            x={pad + cell.x - 1.2}
                            y={pad + cell.y - 1.2}
                            width={cell.w + 2.4}
                            height={cell.h + 2.4}
                            fill="none"
                            stroke={isCellDragging ? "#F59E0B" : "#06B6D4"}
                            strokeWidth={isCellDragging ? "1.8" : "1.2"}
                            strokeDasharray={isCellDragging ? "3 2" : "4 2"}
                            rx="1.5"
                            pointerEvents="none"
                          />
                        )}

                        {/* PDF Artwork Image (Cropped to exact dieline boundary & rotated for interlocking) */}
                        {hasArtwork && (() => {
                          const srcW = pageViewports?.[cell.page - 1]?.widthMM || pageViewports?.[0]?.widthMM || boxParams?.gangFiles?.[cell.page - 1]?.widthMM || cell.rawW || cell.w;
                          const srcH = pageViewports?.[cell.page - 1]?.heightMM || pageViewports?.[0]?.heightMM || boxParams?.gangFiles?.[cell.page - 1]?.heightMM || cell.rawH || cell.h;
                          const cropL = parseFloat(boxParams?.cropLeftMM ?? boxParams?.trimLeftMM) || 0;
                          const cropT = parseFloat(boxParams?.cropTopMM ?? boxParams?.trimTopMM) || 0;
                          const cropR = parseFloat(boxParams?.cropRightMM ?? boxParams?.trimRightMM) || 0;
                          const cropB = parseFloat(boxParams?.cropBottomMM ?? boxParams?.trimBottomMM) || 0;
                          const viewW = Math.max(10, srcW - cropL - cropR);
                          const viewH = Math.max(10, srcH - cropT - cropB);
                          const hasCrop = (cropL > 0 || cropT > 0 || cropR > 0 || cropB > 0) && (viewW < srcW - 2 || viewH < srcH - 2);

                          const isVisRot90 = cell.rot === 90 || cell.rot === 270;
                          const drawW = isVisRot90 ? cell.h : cell.w;
                          const drawH = isVisRot90 ? cell.w : cell.h;
                          const drawX = isVisRot90 ? (cx - drawW / 2) : (pad + cell.x);
                          const drawY = isVisRot90 ? (cy - drawH / 2) : (pad + cell.y);

                          return (
                            <g
                              transform={cell.rot ? `rotate(${cell.rot} ${cx} ${cy})` : undefined}
                              style={isCellDragging ? { opacity: 0.95 } : (hasArtwork ? { mixBlendMode: 'multiply' } : undefined)}
                            >
                              {hasCrop ? (
                                <svg
                                  x={drawX}
                                  y={drawY}
                                  width={drawW}
                                  height={drawH}
                                  viewBox={`${cropL} ${cropT} ${viewW} ${viewH}`}
                                  preserveAspectRatio="none"
                                >
                                  <image
                                    href={thumbUrl}
                                    x="0"
                                    y="0"
                                    width={srcW}
                                    height={srcH}
                                    preserveAspectRatio="none"
                                  />
                                </svg>
                              ) : (
                                <image
                                  href={thumbUrl}
                                  x={drawX}
                                  y={drawY}
                                  width={drawW}
                                  height={drawH}
                                  preserveAspectRatio="none"
                                />
                              )}
                            </g>
                          );
                        })()}

                        {/* Vector Dieline Overlay - Clean cutting die border when artwork is shown */}
                        {Boolean(boxParams?.dielineOverlay) && (
                          <BoxCellDielineOverlay
                            x={pad + cell.x}
                            y={pad + cell.y}
                            w={cell.w}
                            h={cell.h}
                            rot={cell.rot}
                            boxStyle={boxParams?.boxStyle || 'RTE'}
                            dielineOverlay={true}
                            cellIndex={cell.idx + 1}
                            boxParams={boxParams}
                            hasArtwork={hasArtwork}
                          />
                        )}
                      </>
                    )}

                    {/* Live Dragging Coordinate Tooltip */}
                    {isCellDragging && (
                      <g transform={`translate(${pad + cell.x + cell.w / 2}, ${pad + cell.y - 7})`} pointerEvents="none">
                        <rect
                          x="-36"
                          y="-6"
                          width="72"
                          height="12"
                          rx="3"
                          fill="#0F172A"
                          fillOpacity="0.95"
                          stroke="#F59E0B"
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="2.5"
                          textAnchor="middle"
                          fontSize="4"
                          fontFamily="monospace"
                          fontWeight="bold"
                          fill="#FBBF24"
                        >
                          X: {cell.x.toFixed(1)} Y: {cell.y.toFixed(1)} mm
                        </text>
                      </g>
                    )}

                    {/* Up Indicator Floating Tag */}
                    <g transform={`translate(${pad + cell.x + cell.w / 2}, ${pad + cell.y + 6})`} pointerEvents="none">
                      <rect
                        x={cell.rot === 180 ? "-44" : "-38"}
                        y="-5.5"
                        width={cell.rot === 180 ? "88" : "76"}
                        height="10.5"
                        rx="2.5"
                        fill={cell.rot === 180 ? "#1E1B4B" : "#0B132B"}
                        fillOpacity="0.95"
                        stroke={cell.rot === 180 ? "#818CF8" : (isCellSelected ? "#06B6D4" : "#475569")}
                        strokeWidth={cell.rot === 180 ? "0.8" : "0.5"}
                      />
                      <text
                        x="0"
                        y="1.8"
                        textAnchor="middle"
                        fontSize="3.8"
                        fontFamily="monospace"
                        fontWeight="bold"
                        fill={cell.rot === 180 ? "#A5B4FC" : (isCellSelected ? "#38BDF8" : "#E2E8F0")}
                      >
                        UP #{cell.idx + 1} {cell.isSlotEmpty ? '• (Empty)' : (cell.page ? `• P.${cell.page}` : '')}
                        {cell.rot === 180 ? ' 🔄 180°' : ''}
                        {(cell.upOffsetX !== 0 || cell.upOffsetY !== 0) ? ` (Shifted)` : ''}
                      </text>
                    </g>

                    {/* Hover Swap Target Visual Cue (Drag to Swap) */}
                    {hoverSwapTarget === cell.idx && (
                      <g pointerEvents="none">
                        <rect
                          x={pad + cell.x}
                          y={pad + cell.y}
                          width={cell.w}
                          height={cell.h}
                          fill="#06B6D4"
                          fillOpacity="0.25"
                          stroke="#22D3EE"
                          strokeWidth="1.6"
                          strokeDasharray="4 2"
                          rx="2"
                        />
                        <g transform={`translate(${pad + cell.x + cell.w / 2}, ${pad + cell.y + cell.h / 2})`}>
                          <rect
                            x="-58"
                            y="-9"
                            width="116"
                            height="18"
                            rx="4"
                            fill="#083344"
                            stroke="#22D3EE"
                            strokeWidth="1.2"
                          />
                          <text
                            x="0"
                            y="3.5"
                            textAnchor="middle"
                            fontSize="5"
                            fontFamily="monospace"
                            fontWeight="bold"
                            fill="#67E8F9"
                          >
                            {`⇄ DROP TO SWAP POSITIONS`}
                          </text>
                        </g>
                      </g>
                    )}

                    {/* Crop marks at cell corners (Suppressed in Box mode or when Key Die Lines are shown) */}
                    {cropMarks && !isBoxMode && !boxParams?.dielineOverlay && (
                      <CropMarksSVG
                        x={pad + cell.x}
                        y={pad + cell.y}
                        length={parseFloat(cropMarkLength) || 5}
                        offset={parseFloat(cropMarkOffset) || 2}
                        cellW={cell.w}
                        cellH={cell.h}
                      />
                    )}
                  </g>
                );
              });
            })()}

              {/* ═════════════════════════════════════════════════════════════════
                  INTER-BOX GAP CAD DIMENSIONS (STRICT UNIFORM GAP VERIFICATION)
                 ═════════════════════════════════════════════════════════════════ */}
              {/* Horizontal Gap Annotation (between adjacent columns) */}
              {boxLayout.c > 1 && Array.from({ length: boxLayout.c - 1 }, (_, i) => {
                const x1 = pad + boxLayout.startX + (i + 1) * boxLayout.cellW + i * boxLayout.gx;
                const x2 = x1 + boxLayout.gx;
                const midX = (x1 + x2) / 2;
                const yStart = pad + boxLayout.startY;
                const yEnd = yStart + boxLayout.r * boxLayout.cellH + (boxLayout.r - 1) * boxLayout.gy;
                const midY = (yStart + yEnd) / 2;

                return (
                  <g key={`box-gap-h-${i}`} className="inter-box-gap-h">
                    {/* Soft emerald highlight strip showing exact inter-box gap */}
                    <rect
                      x={x1}
                      y={yStart}
                      width={boxLayout.gx}
                      height={yEnd - yStart}
                      fill="rgba(16, 185, 129, 0.15)"
                      stroke="#10B981"
                      strokeWidth="0.25"
                      strokeDasharray="1 1"
                    />
                    {/* Dimension Line & Badge */}
                    <line x1={x1} y1={midY} x2={x2} y2={midY} stroke="#10B981" strokeWidth="0.35" />
                    <line x1={x1} y1={midY - 2.5} x2={x1} y2={midY + 2.5} stroke="#10B981" strokeWidth="0.35" />
                    <line x1={x2} y1={midY - 2.5} x2={x2} y2={midY + 2.5} stroke="#10B981" strokeWidth="0.35" />
                    <rect
                      x={midX - 16}
                      y={midY - 3.8}
                      width="32"
                      height="7.6"
                      rx="1.5"
                      fill="#0F172A"
                      stroke="#10B981"
                      strokeWidth="0.4"
                    />
                    <text
                      x={midX}
                      y={midY + 1.4}
                      textAnchor="middle"
                      fontSize="3.4"
                      fontFamily="monospace"
                      fontWeight="bold"
                      fill="#34D399"
                    >
                      ↔ {boxLayout.gx.toFixed(1)} mm
                    </text>
                  </g>
                );
              })}

              {/* Vertical Gap Annotation (between adjacent rows) */}
              {boxLayout.r > 1 && Array.from({ length: boxLayout.r - 1 }, (_, i) => {
                const y1 = pad + boxLayout.startY + (i + 1) * boxLayout.cellH + i * boxLayout.gy;
                const y2 = y1 + boxLayout.gy;
                const midY = (y1 + y2) / 2;
                const xStart = pad + boxLayout.startX;
                const xEnd = xStart + boxLayout.c * boxLayout.cellW + (boxLayout.c - 1) * boxLayout.gx;
                const midX = (xStart + xEnd) / 2;

                return (
                  <g key={`box-gap-v-${i}`} className="inter-box-gap-v">
                    {/* Highlight strip showing exact inter-box gap or nesting overlap */}
                    {boxLayout.gy > 0 && (
                      <rect
                        x={xStart}
                        y={y1}
                        width={Math.max(0, xEnd - xStart)}
                        height={boxLayout.gy}
                        fill="rgba(16, 185, 129, 0.15)"
                        stroke="#10B981"
                        strokeWidth="0.25"
                        strokeDasharray="1 1"
                      />
                    )}
                    {boxLayout.gy < 0 && (
                      <rect
                        x={xStart}
                        y={y2}
                        width={Math.max(0, xEnd - xStart)}
                        height={Math.abs(boxLayout.gy)}
                        fill="rgba(99, 102, 241, 0.15)"
                        stroke="#6366F1"
                        strokeWidth="0.25"
                        strokeDasharray="1 1"
                      />
                    )}
                    {/* Dimension Line & Badge */}
                    <line x1={midX} y1={y1} x2={midX} y2={y2} stroke="#10B981" strokeWidth="0.35" />
                    <line x1={midX - 2.5} y1={y1} x2={midX + 2.5} y2={y1} stroke="#10B981" strokeWidth="0.35" />
                    <line x1={midX - 2.5} y1={y2} x2={midX + 2.5} y2={y2} stroke="#10B981" strokeWidth="0.35" />
                    <rect
                      x={midX - 16}
                      y={midY - 3.8}
                      width="32"
                      height="7.6"
                      rx="1.5"
                      fill="#0F172A"
                      stroke="#10B981"
                      strokeWidth="0.4"
                    />
                    <text
                      x={midX}
                      y={midY + 1.4}
                      textAnchor="middle"
                      fontSize="3.4"
                      fontFamily="monospace"
                      fontWeight="bold"
                      fill="#34D399"
                    >
                      ↕ {boxLayout.gy.toFixed(1)} mm
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* ═════════════════════════════════════════════════════════════════
              BOOK TEXT SIGNATURE RENDERING (16PP / 32PP / 8PP / 4PP / N-UP)
             ═════════════════════════════════════════════════════════════════ */}
          {partMode === 'TEXT' && (
            <g>
              {/* Bleed zones */}
              {showBleed && textLayout.bl > 0 && textLayout.cells.map((cell, ci) => (
                <rect
                  key={`bleed-${ci}`}
                  x={pad + cell.x - textLayout.bl}
                  y={pad + cell.y - textLayout.bl}
                  width={cell.w + textLayout.bl * 2}
                  height={cell.h + textLayout.bl * 2}
                  fill="rgba(239, 68, 68, 0.05)"
                  stroke="#EF4444"
                  strokeWidth="0.15"
                  strokeDasharray="1.5 1"
                />
              ))}

              {/* Gutters */}
              {showGutters && textLayout.c > 1 && Array.from({ length: textLayout.c - 1 }, (_, i) => {
                const gx_pos = pad + textLayout.ml + (i + 1) * textLayout.cellW + (i + 0.5) * textLayout.gx;
                return (
                  <line
                    key={`gv-${i}`}
                    x1={gx_pos}
                    y1={pad + textLayout.mt}
                    x2={gx_pos}
                    y2={pad + textLayout.mt + textLayout.printableH}
                    stroke="#94A3B8"
                    strokeWidth="0.2"
                    strokeDasharray="2 1.5"
                  />
                );
              })}

              {showGutters && textLayout.r > 1 && Array.from({ length: textLayout.r - 1 }, (_, i) => {
                const gy_pos = pad + textLayout.mt + (i + 1) * textLayout.cellH + (i + 0.5) * textLayout.gy;
                return (
                  <line
                    key={`gh-${i}`}
                    x1={pad + textLayout.ml}
                    y1={gy_pos}
                    x2={pad + textLayout.ml + textLayout.printableW}
                    y2={gy_pos}
                    stroke="#94A3B8"
                    strokeWidth="0.2"
                    strokeDasharray="2 1.5"
                  />
                );
              })}

              {/* Page Cells */}
              {textLayout.cells.map((cell, ci) => {
                const cellData = textCells[ci] || { page: null, rot: 0 };
                const pageNum = cellData.page;
                const effectiveRotation = ((cellData.rot || 0) + (parseInt(pageRotation, 10) || 0)) % 360;
                const cx = pad + cell.x + cell.w / 2;
                const cy = pad + cell.y + cell.h / 2;
                const thumbUrl = (pageNum && thumbnails && thumbnails[pageNum - 1]) || null;
                const hasArtwork = Boolean(thumbUrl && showArtwork);

                return (
                  <g key={`cell-${ci}`}>
                    {/* Cell boundary */}
                    <rect
                      x={pad + cell.x}
                      y={pad + cell.y}
                      width={cell.w}
                      height={cell.h}
                      fill={pageNum ? (hasArtwork ? '#FFFFFF' : (activeSide === 'FRONT' ? '#E0F2FE' : '#EEF2FF')) : '#F1F5F9'}
                      stroke="#94A3B8"
                      strokeWidth="0.3"
                      rx="0.5"
                    />

                    {/* Artwork image */}
                    {hasArtwork ? (
                      <g>
                        <g transform={effectiveRotation ? `rotate(${effectiveRotation}, ${cx}, ${cy})` : undefined}>
                          <image
                            href={thumbUrl}
                            x={pad + cell.x}
                            y={pad + cell.y}
                            width={cell.w}
                            height={cell.h}
                            preserveAspectRatio="xMidYMid meet"
                          />
                        </g>

                        {/* Page number badge */}
                        <rect
                          x={pad + cell.x + 2}
                          y={pad + cell.y + cell.h - 8}
                          width={Math.max(16, String(pageNum).length * 4.5 + 8)}
                          height={6.5}
                          rx="1.2"
                          fill="rgba(15, 23, 42, 0.88)"
                        />
                        <text
                          x={pad + cell.x + 2 + Math.max(16, String(pageNum).length * 4.5 + 8) / 2}
                          y={pad + cell.y + cell.h - 3.5}
                          textAnchor="middle"
                          fontSize="3.6"
                          fontWeight="bold"
                          fontFamily="monospace"
                          fill="#38BDF8"
                        >
                          P.{pageNum}
                        </text>

                        {/* Rotation indicator */}
                        {effectiveRotation !== 0 && (
                          <g>
                            <rect
                              x={pad + cell.x + cell.w - 16}
                              y={pad + cell.y + 2}
                              width={14}
                              height={5.5}
                              rx="1"
                              fill="rgba(15, 23, 42, 0.88)"
                            />
                            <text
                              x={pad + cell.x + cell.w - 9}
                              y={pad + cell.y + 5.8}
                              fontSize="3"
                              fontFamily="monospace"
                              fill="#FB923C"
                              textAnchor="middle"
                              fontWeight="bold"
                            >
                              ↻{effectiveRotation}°
                            </text>
                          </g>
                        )}
                      </g>
                    ) : (
                      /* Wireframe view */
                      pageNum && (
                        <g transform={effectiveRotation ? `rotate(${effectiveRotation}, ${cx}, ${cy})` : undefined}>
                          <text
                            x={cx}
                            y={cy + (cell.h > 60 ? 8 : 4)}
                            textAnchor="middle"
                            fontSize={Math.min(cell.w, cell.h) * 0.32}
                            fontWeight="bold"
                            fontFamily="monospace"
                            fill="#334155"
                          >
                            {pageNum}
                          </text>

                          {effectiveRotation !== 0 && (
                            <text
                              x={pad + cell.x + cell.w - 4}
                              y={pad + cell.y + 6}
                              fontSize={Math.min(cell.w, cell.h) * 0.08}
                              fontFamily="monospace"
                              fill="#EA580C"
                              textAnchor="end"
                              fontWeight="bold"
                            >
                              ↻{effectiveRotation}°
                            </text>
                          )}
                        </g>
                      )
                    )}

                    {/* Blank page placeholder */}
                    {!pageNum && (
                      <text
                        x={cx}
                        y={cy + 3}
                        textAnchor="middle"
                        fontSize={Math.min(cell.w, cell.h) * 0.12}
                        fontFamily="monospace"
                        fill="#94A3B8"
                      >
                        BLANK
                      </text>
                    )}

                    {/* Position index */}
                    <text
                      x={pad + cell.x + 2}
                      y={pad + cell.y + 5}
                      fontSize="2.8"
                      fontFamily="monospace"
                      fill="#64748B"
                    >
                      #{ci + 1}
                    </text>
                  </g>
                );
              })}

              {/* Crop marks per cell */}
              {cropMarks && textLayout.cells.map((cell, ci) => (
                <CropMarksSVG
                  key={`cm-${ci}`}
                  x={pad + cell.x}
                  y={pad + cell.y}
                  length={parseFloat(cropMarkLength) || 5}
                  offset={parseFloat(cropMarkOffset) || 2}
                  cellW={cell.w}
                  cellH={cell.h}
                />
              ))}

              {/* Optional Key Die Lines per page cell (Red Cut Line) */}
              {Boolean(boxParams?.dielineOverlay) && textLayout.cells.map((cell, ci) => (
                <g key={`kdl-cell-${ci}`}>
                  <rect
                    x={pad + cell.x}
                    y={pad + cell.y}
                    width={cell.w}
                    height={cell.h}
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="0.45"
                    strokeDasharray="4 2"
                  />
                  <rect
                    x={pad + cell.x + 2}
                    y={pad + cell.y + 2}
                    width={28}
                    height={4.5}
                    rx="1"
                    fill="rgba(239, 68, 68, 0.9)"
                  />
                  <text
                    x={pad + cell.x + 16}
                    y={pad + cell.y + 5.2}
                    textAnchor="middle"
                    fontSize="2.4"
                    fontFamily="monospace"
                    fontWeight="bold"
                    fill="#FFFFFF"
                  >
                    DIE CUT LINE
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Optical Camera Marks (Safely positioned strictly within waste margins - NEVER overlapping book page) */}
          {cameraMarks && !isBoxMode && (() => {
            const ml = parseFloat(marginLeft) || 0;
            const mr = parseFloat(marginRight) || 0;
            const mt = parseFloat(marginTop) || 0;
            const mb = parseFloat(marginBottom) || 0;
            let camRad = parseFloat(cameraMarkRadius) || (parseFloat(cameraMarkSize) ? (parseFloat(cameraMarkSize) <= 6 ? parseFloat(cameraMarkSize) : parseFloat(cameraMarkSize) / 2) : 5) || 5;
            const clearance = 1.0; // 1mm safety gap from page content edges
            let effRad = camRad + 1.5;

            // Check margins
            const minMargin = Math.min(ml, mr, mt, mb);
            if (minMargin < effRad * 2 + clearance) {
              camRad = Math.max(1.5, (minMargin / 2) - clearance - 0.5);
              effRad = camRad + 1.0;
            }

            // Book pages bounding box in SVG coordinate space
            const pageBox = {
              left: pad + ml - clearance,
              right: pad + sw - mr + clearance,
              top: pad + mt - clearance,
              bottom: pad + sh - mb + clearance
            };

            const collidesWithBookPage = (x, y, r) => {
              return (
                x + r > pageBox.left &&
                x - r < pageBox.right &&
                y + r > pageBox.top &&
                y - r < pageBox.bottom
              );
            };

            const fiducials = [];
            const showEdges = cameraMarkPositions !== 'CORNERS';

            // Top-Left Corner
            const tlX = ml > effRad * 2 ? pad + ml / 2 : pad + effRad + clearance;
            const tlY = mt > effRad * 2 ? pad + mt / 2 : pad + effRad + clearance;
            if (!collidesWithBookPage(tlX, tlY, effRad)) {
              fiducials.push({ cx: tlX, cy: tlY });
            }

            // Top-Right Corner
            const trX = mr > effRad * 2 ? pad + sw - mr / 2 : pad + sw - effRad - clearance;
            const trY = mt > effRad * 2 ? pad + mt / 2 : pad + effRad + clearance;
            if (!collidesWithBookPage(trX, trY, effRad)) {
              fiducials.push({ cx: trX, cy: trY });
            }

            // Bottom-Left Corner
            const blX = ml > effRad * 2 ? pad + ml / 2 : pad + effRad + clearance;
            const blY = mb > effRad * 2 ? pad + sh - mb / 2 : pad + sh - effRad - clearance;
            if (!collidesWithBookPage(blX, blY, effRad)) {
              fiducials.push({ cx: blX, cy: blY });
            }

            // Bottom-Right Corner
            const brX = mr > effRad * 2 ? pad + sw - mr / 2 : pad + sw - effRad - clearance;
            const brY = mb > effRad * 2 ? pad + sh - mb / 2 : pad + sh - effRad - clearance;
            if (!collidesWithBookPage(brX, brY, effRad)) {
              fiducials.push({ cx: brX, cy: brY });
            }

            // Mid-Edge fiducials (strictly within waste margin strips)
            if (showEdges) {
              // Top edge
              if (mt >= effRad * 2 + clearance * 2) {
                const topX = pad + sw / 2;
                const topY = pad + mt / 2;
                if (!collidesWithBookPage(topX, topY, effRad)) fiducials.push({ cx: topX, cy: topY });
              }
              // Bottom edge
              if (mb >= effRad * 2 + clearance * 2) {
                const botX = pad + sw / 2;
                const botY = pad + sh - mb / 2;
                if (!collidesWithBookPage(botX, botY, effRad)) fiducials.push({ cx: botX, cy: botY });
              }
              // Left edge
              if (ml >= effRad * 2 + clearance * 2) {
                const leftX = pad + ml / 2;
                const leftY = pad + sh / 2;
                if (!collidesWithBookPage(leftX, leftY, effRad)) fiducials.push({ cx: leftX, cy: leftY });
              }
              // Right edge
              if (mr >= effRad * 2 + clearance * 2) {
                const rightX = pad + sw - mr / 2;
                const rightY = pad + sh / 2;
                if (!collidesWithBookPage(rightX, rightY, effRad)) fiducials.push({ cx: rightX, cy: rightY });
              }
            }

            return (
              <>
                {fiducials.map((f, i) => (
                  <CameraMark key={i} cx={f.cx} cy={f.cy} radius={camRad} />
                ))}
              </>
            );
          })()}

          {/* Kodak Preps Spine Collation Step Mark */}
          {collatingMarks && partMode === 'TEXT' && totalSignatures > 1 && (() => {
            const ml = parseFloat(marginLeft) || 0;
            const mr = parseFloat(marginRight) || 0;
            const mt = parseFloat(marginTop) || 0;
            const mb = parseFloat(marginBottom) || 0;
            const spineX = pad + (ml + sw - mr) / 2;
            const spineAvail = (sh - mt - mb);
            if (spineAvail < 30) return null;
            const startY = pad + mt + spineAvail * 0.15;
            const endY = pad + mt + spineAvail * 0.85;
            const currentSig = parseInt(sheetIndex, 10) || 0;
            const frac = totalSignatures > 1 ? currentSig / (totalSignatures - 1) : 0.5;
            const markY = startY + (endY - startY) * frac;
            return (
              <CollationMarkSVG
                x={spineX}
                y={markY}
                width={3.5}
                height={9}
              />
            );
          })()}

          {/* Kodak Fold & Knife Alignment Marks */}
          {foldMarks && !isBoxMode && (
            <FoldMarksSVG
              sw={sw}
              sh={sh}
              pad={pad}
              minX={parseFloat(marginLeft) || 0}
              maxX={sw - (parseFloat(marginRight) || 0)}
              minY={parseFloat(marginTop) || 0}
              maxY={sh - (parseFloat(marginBottom) || 0)}
            />
          )}

          {/* Automated Digital Cutter Barcode */}
          {(digitalBarcode || printTechnology === 'DIGITAL') && (() => {
            const mt = parseFloat(marginTop) || 0;
            if (mt >= 7) {
              return (
                <DigitalBarcodeSVG
                  x={pad + sw - (parseFloat(marginRight) || 12) - 45}
                  y={pad + 1.8}
                  width={42}
                  height={3.8}
                  label={`DIGI-CUT#SIG-${(parseInt(sheetIndex, 10) || 0) + 1}`}
                />
              );
            }
            return null;
          })()}

          {/* Digital Press Non-Printable Lead-Edge Gripper Safety Indicator */}
          {printTechnology === 'DIGITAL' && parseFloat(marginTop) < 4.5 && (
            <g className="digital-gripper-warning">
              <line
                x1={pad}
                y1={pad + 4.5}
                x2={pad + sw}
                y2={pad + 4.5}
                stroke="#F59E0B"
                strokeWidth="0.5"
                strokeDasharray="2 2"
              />
              <rect
                x={pad + 5}
                y={pad + 1}
                width={50}
                height={3.2}
                fill="#78350F"
                rx="0.8"
              />
              <text
                x={pad + 6}
                y={pad + 3.2}
                fontSize="2"
                fontFamily="monospace"
                fill="#FDE68A"
                fontWeight="bold"
              >
                ⚠️ LEAD GRIPPER MARGIN &lt; 4.5mm
              </text>
            </g>
          )}

          {/* Box Layout Out of Sheet Bounds Warning Badge */}
          {partMode === 'BOX' && (boxLayout.layoutW_mm > boxLayout.printableW || boxLayout.layoutH_mm > boxLayout.printableH) && (
            <g className="layout-overflow-warning">
              <rect
                x={pad + sw / 2 - 80}
                y={pad + 8}
                width={160}
                height={8}
                rx="2"
                fill="#7F1D1D"
                stroke="#EF4444"
                strokeWidth="0.8"
              />
              <text
                x={pad + sw / 2}
                y={pad + 13.5}
                textAnchor="middle"
                fontSize="3.2"
                fontFamily="monospace"
                fill="#FECACA"
                fontWeight="bold"
              >
                ⚠️ OUT OF SIZE: LAYOUT EXCEEDS PRESS SHEET
              </text>
            </g>
          )}

          {/* ─── Custom Drawn Keylines Vector Overlay ───────────────────────── */}
          {showCustomKeylines && keylineElements && keylineElements.length > 0 && (
            <g transform={`translate(${pad}, ${pad})`} className="custom-keyline-overlay pointer-events-none">
              {keylineElements.map((el) => {
                if (el.type === 'rect') {
                  return (
                    <rect
                      key={el.id}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      fill={el.fillColor || 'none'}
                      fillOpacity={el.fillOpacity ?? 0.25}
                      stroke={el.strokeColor || '#E6007A'}
                      strokeWidth={el.strokeWidth || 1}
                      strokeDasharray={el.strokeDash || undefined}
                    />
                  );
                }
                if (el.type === 'circle') {
                  return (
                    <circle
                      key={el.id}
                      cx={el.cx}
                      cy={el.cy}
                      r={el.r}
                      fill={el.fillColor || 'none'}
                      fillOpacity={el.fillOpacity ?? 0.25}
                      stroke={el.strokeColor || '#E6007A'}
                      strokeWidth={el.strokeWidth || 1}
                      strokeDasharray={el.strokeDash || undefined}
                    />
                  );
                }
                if (el.type === 'line') {
                  return (
                    <line
                      key={el.id}
                      x1={el.x1}
                      y1={el.y1}
                      x2={el.x2}
                      y2={el.y2}
                      stroke={el.strokeColor || '#E6007A'}
                      strokeWidth={el.strokeWidth || 1}
                      strokeDasharray={el.strokeDash || undefined}
                    />
                  );
                }
                if (el.type === 'text') {
                  return (
                    <text
                      key={el.id}
                      x={el.x}
                      y={el.y}
                      fill={el.color || el.strokeColor || '#E6007A'}
                      fontSize={el.fontSize || 12}
                      fontWeight={el.fontWeight || 'bold'}
                      fontFamily="monospace"
                    >
                      {el.text}
                    </text>
                  );
                }
                return null;
              })}
            </g>
          )}

          {/* Prepress Sheet Slug Line */}
          <text
            x={pad + sw / 2}
            y={pad + sh + pad * 0.7}
            textAnchor="middle"
            fontSize="4.2"
            fontFamily="monospace"
            fill="#94A3B8"
            fontWeight="bold"
          >
            {partMode === 'COVER'
              ? `COVER SPREAD | ${activeSide === 'FRONT' ? 'OUTSIDE' : 'INSIDE'} | ${sw} × ${sh} mm`
              : partMode === 'BOX'
                ? `BOX PACKAGING | ${activeSide === 'FRONT' ? 'OUTSIDE' : 'INSIDE'} | ${boxLayout.c}×${boxLayout.r} (${boxLayout.c * boxLayout.r}-UP) | SHEET ${sw} × ${sh} mm | EFFICIENCY ${boxLayout.efficiencyPct}%`
                : `SIG ${(parseInt(sheetIndex, 10) || 0) + 1}/${totalSignatures} | ${activeSide} | PAGES ${currentSigStart}–${currentSigEnd} | ${layoutPagesCount}PP ${impositionMode} | SHEET ${sw} × ${sh} mm${bookWidth && bookHeight ? ` | BOOK TRIM ${bookWidth} × ${bookHeight} mm` : ''}`}
          </text>
        </svg>
      </div>

      {/* ─── Signature / Sheet Navigation Tabs ─────────────────────────────────── */}
      {(partMode === 'TEXT' || partMode === 'BOX') && totalSignatures > 1 && (
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="text-xs font-mono font-bold text-slate-400 mr-2 shrink-0 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
            {partMode === 'BOX' ? `SHEETS (${totalSignatures}):` : `SIGNATURES (${totalSignatures}):`}
          </span>
          {Array.from({ length: totalSignatures }, (_, i) => {
            const sigStart = i * layoutPagesCount + 1;
            const sigEnd = Math.min(sigStart + layoutPagesCount - 1, totalBookPages);
            const isSelected = i === (parseInt(sheetIndex, 10) || 0);

            return (
              <button
                key={i}
                onClick={() => onSheetChange?.(i)}
                className={`px-3 py-1.5 text-xs font-mono rounded-lg border shrink-0 transition-all cursor-pointer ${isSelected
                    ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300 font-bold shadow-sm'
                    : 'bg-[#141C2A] border-[#233045] text-slate-400 hover:text-slate-200 hover:bg-[#1A2436]'
                  }`}
              >
                {partMode === 'BOX'
                  ? (isMultiPageGang && totalBookPages > 1
                      ? `Sheet ${i + 1} (${i * (boxLayout.c * boxLayout.r) + 1 === Math.min(totalBookPages, (i + 1) * (boxLayout.c * boxLayout.r)) ? `Page ${i * (boxLayout.c * boxLayout.r) + 1}` : `Pages ${i * (boxLayout.c * boxLayout.r) + 1}–${Math.min(totalBookPages, (i + 1) * (boxLayout.c * boxLayout.r))}`})`
                      : `Sheet ${i + 1} (Page ${i + 1})`)
                  : `Sig ${i + 1} (${sigStart}–${sigEnd})`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
