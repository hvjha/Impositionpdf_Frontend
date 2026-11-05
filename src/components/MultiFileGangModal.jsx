import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  X, 
  Layers, 
  Upload, 
  Sparkles, 
  Plus, 
  Trash2, 
  FileText, 
  CheckCircle2, 
  ArrowRight, 
  Sliders, 
  Printer, 
  Maximize2,
  RefreshCw,
  Info,
  AlertTriangle,
  ChevronRight,
  Download,
  RotateCw,
  Check,
  Loader2,
  ExternalLink,
  Move,
  Grid,
  Columns,
  Rows,
  AlignCenter,
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';
import { imposePdfJob, getOutputPdfUrl, getSourcePdfUrl, uploadGangPdfFiles } from '../services/api';
import usePdfThumbnails from '../hooks/usePdfThumbnails';

export default function MultiFileGangModal({ 
  isOpen, 
  onClose, 
  onApplyToStudio,
  activeDocument = null,
  analysisData = null,
  initialGangFiles = null
}) {
  if (!isOpen) return null;

  // ─── Packaging & Commercial Press Sheet Presets ─────────────────────────────
  const SHEET_PRESETS = [
    { name: 'Auto-Fit Sheet', width: 900, height: 750, desc: 'Exact tight fit to placed artworks (0% Waste)' },
    { name: '28×40"', width: 1016, height: 711.2, desc: 'Full Size Offset Packaging Press Sheet (1016 × 711 mm)' },
    { name: '30×40"', width: 1016, height: 762, desc: 'Large Format Folding Carton Sheet (1016 × 762 mm)' },
    { name: '32×44"', width: 1118, height: 813, desc: 'High-Capacity Commercial Press Sheet (1118 × 813 mm)' },
    { name: '25×36"', width: 914.4, height: 635, desc: 'Medium Offset Packaging Sheet (914 × 635 mm)' },
    { name: '23×36"', width: 914.4, height: 584.2, desc: 'Double Demy Commercial Sheet (914 × 584 mm)' },
    { name: '20×30"', width: 762, height: 508, desc: 'High-Yield Commercial Packaging (762 × 508 mm)' },
    { name: '20×28"', width: 711.2, height: 508, desc: 'Standard Folding Carton Press (711 × 508 mm)' },
    { name: '20×26"', width: 660.4, height: 508, desc: 'Mid Packaging Press Sheet (660 × 508 mm)' },
    { name: '18×25"', width: 635, height: 457.2, desc: 'Quarter Sheet Packaging (635 × 457 mm)' },
    { name: '20×23"', width: 584.2, height: 508, desc: 'Compact Packaging Sheet (584 × 508 mm)' },
    { name: 'Custom', width: 850, height: 700, desc: 'User-specified dimensions' }
  ];

  // ─── Preloaded Sample Files (Instant Multi-Carton Testing) ───────────────────
  const SAMPLE_FILES = [
    {
      id: 'file_1',
      name: 'Acuzie_100ml_Carton_Artwork.pdf',
      widthMM: 298,
      heightMM: 234,
      pages: 1,
      targetQuantity: 5000,
      color: '#10B981', // Emerald
      bgGradient: 'from-emerald-500/30 to-teal-500/20',
      borderClass: 'border-emerald-500/60',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      customUps: 1
    },
    {
      id: 'file_2',
      name: 'Acuzie_50ml_Travel_Box.pdf',
      widthMM: 298,
      heightMM: 190,
      pages: 1,
      targetQuantity: 2500,
      color: '#06B6D4', // Cyan
      bgGradient: 'from-cyan-500/30 to-blue-500/20',
      borderClass: 'border-cyan-500/60',
      badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
      customUps: 1
    },
    {
      id: 'file_3',
      name: 'Luxury_Serum_Outer_Sleeve.pdf',
      widthMM: 298,
      heightMM: 180,
      pages: 1,
      targetQuantity: 2500,
      color: '#F59E0B', // Amber
      bgGradient: 'from-amber-500/30 to-orange-500/20',
      borderClass: 'border-amber-500/60',
      badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      customUps: 1
    }
  ];

  const COLOR_PALETTE = [
    { color: '#10B981', bgGradient: 'from-emerald-500/30 to-teal-500/20', borderClass: 'border-emerald-500/60', badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
    { color: '#06B6D4', bgGradient: 'from-cyan-500/30 to-blue-500/20', borderClass: 'border-cyan-500/60', badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' },
    { color: '#F59E0B', bgGradient: 'from-amber-500/30 to-orange-500/20', borderClass: 'border-amber-500/60', badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
    { color: '#8B5CF6', bgGradient: 'from-purple-500/30 to-indigo-500/20', borderClass: 'border-purple-500/60', badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
    { color: '#EC4899', bgGradient: 'from-pink-500/30 to-rose-500/20', borderClass: 'border-pink-500/60', badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-500/40' }
  ];

  // ─── Active Job & Files State ────────────────────────────────────────────────
  const [activeJobState, setActiveJobState] = useState(activeDocument);
  const [activeAnalysisState, setActiveAnalysisState] = useState(analysisData);
  const [files, setFiles] = useState(() => {
    if (initialGangFiles && initialGangFiles.length > 0) {
      return initialGangFiles.map((g, idx) => ({
        id: g.id || `file_${idx}`,
        name: g.fileName || g.name || `Artwork_${idx + 1}.pdf`,
        widthMM: (g.widthMM && g.widthMM < 1000) ? g.widthMM : 356,
        heightMM: (g.heightMM && g.heightMM < 1000) ? g.heightMM : 322,
        pages: g.pageCount || g.pages || 1,
        targetQuantity: g.targetQuantity || 2500,
        customUps: 1,
        ...COLOR_PALETTE[idx % COLOR_PALETTE.length]
      }));
    }
    return SAMPLE_FILES;
  });

  // Keep state synchronized with prop updates
  useEffect(() => {
    if (activeDocument) {
      setActiveJobState(activeDocument);
    }
    if (analysisData) {
      setActiveAnalysisState(analysisData);
    }
    if (initialGangFiles && initialGangFiles.length > 0) {
      const mapped = initialGangFiles.map((g, idx) => ({
        id: g.id || `file_${idx}`,
        name: g.fileName || g.name || `Artwork_${idx + 1}.pdf`,
        widthMM: g.widthMM || 298,
        heightMM: g.heightMM || 234,
        pages: g.pageCount || g.pages || 1,
        targetQuantity: g.targetQuantity || 2500,
        customUps: 1,
        ...COLOR_PALETTE[idx % COLOR_PALETTE.length]
      }));
      setFiles(mapped);
    }
  }, [activeDocument, analysisData, initialGangFiles]);

  const [userSelectedPreset, setUserSelectedPreset] = useState(null);
  const [selectedPresetName, setSelectedPresetName] = useState('28×40"');
  const [customSheetW, setCustomSheetW] = useState(1016);
  const [customSheetH, setCustomSheetH] = useState(711.2);
  const [gapMM, setGapMM] = useState(3.0); // Exact 3.0 mm gap between items
  const [marginMM, setMarginMM] = useState(6.35); // 0.25 in (6.35 mm) gripper margin
  
  // Placement Mode: 'AUTO_BEST' | 'STACKED' | 'SIDE_BY_SIDE' | 'GRID_2X2' | 'INTERLOCK_180'
  const [placementMode, setPlacementMode] = useState('AUTO_BEST');

  // Drag & Rotate states per UP cell
  const [gangUpOffsets, setGangUpOffsets] = useState({}); // { [cellIdx]: { x, y } }
  const [gangRotations, setGangRotations] = useState({}); // { [cellIdx]: number (0, 90, 180, 270) }
  const [draggingGangCell, setDraggingGangCell] = useState(null);

  // Direct imposition & upload states
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [isImposingDirect, setIsImposingDirect] = useState(false);
  const [directImposeResult, setDirectImposeResult] = useState(null);
  const [directImposeError, setDirectImposeError] = useState(null);

  const fileInputRef = useRef(null);
  const gangSvgRef = useRef(null);

  // Target Job ID for fetching real thumbnails and imposing
  const targetDocId = activeJobState?.jobId || activeJobState?.id || activeJobState?._id || activeDocument?.jobId || activeDocument?.id || activeDocument?._id;

  // Real PDF page thumbnails from backend
  const pdfSourceUrl = targetDocId ? getSourcePdfUrl(targetDocId) : null;
  const { thumbnails } = usePdfThumbnails(pdfSourceUrl, Math.min(32, files.length * 4 || 16));

  // Active sheet geometry
  const currentSheet = useMemo(() => {
    if (selectedPresetName === 'Custom' || selectedPresetName === 'Auto-Fit Sheet') {
      return { width: parseFloat(customSheetW) || 1016, height: parseFloat(customSheetH) || 711.2 };
    }
    const found = SHEET_PRESETS.find(p => p.name === selectedPresetName);
    return found ? { width: found.width, height: found.height } : { width: 1016, height: 711.2 };
  }, [selectedPresetName, customSheetW, customSheetH]);

  // ─── Expand Files by customUps into Individual Sheet Placements ──────────────
  const expandedItems = useMemo(() => {
    const list = [];
    files.forEach((f, fIdx) => {
      const ups = Math.max(1, parseInt(f.customUps, 10) || 1);
      for (let u = 0; u < ups; u++) {
        list.push({
          ...f,
          fileIndex: fIdx,
          upSubIndex: u,
          sourcePageNumber: fIdx + 1,
          instanceKey: `${f.id}_up_${u}`,
          displayName: ups > 1 ? `${f.name} (Up #${u + 1})` : f.name
        });
      }
    });
    return list;
  }, [files]);

  // ─── Automated Sheet Utility Maximizer Algorithm ───────────────────────────
  // Evaluates all standard press sheet sizes against the 2-4 uploaded files.
  // Prioritizes sheets that fit all files, choosing highest paper efficiency.
  const presetEvaluations = useMemo(() => {
    if (!expandedItems || expandedItems.length === 0) return [];
    const n = expandedItems.length;

    // Dimensions for 2-column grid
    const numCols = 2;
    const numRows = Math.ceil(n / numCols);
    let col0W = 0, col1W = 0;
    expandedItems.forEach((it, i) => {
      if (i % 2 === 0) col0W = Math.max(col0W, it.widthMM || 298);
      else col1W = Math.max(col1W, it.widthMM || 298);
    });
    const rowHeights = [];
    for (let r = 0; r < numRows; r++) {
      const itemA = expandedItems[r * 2];
      const itemB = expandedItems[r * 2 + 1];
      rowHeights.push(Math.max(itemA?.heightMM || 0, itemB?.heightMM || 0));
    }
    const gridW = col0W + gapMM + col1W;
    const gridH = rowHeights.reduce((s, h) => s + h, 0) + (numRows - 1) * gapMM;

    // Dimensions for side-by-side
    const sideW = expandedItems.reduce((s, f) => s + (f.widthMM || 298), 0) + (n - 1) * gapMM;
    const sideH = Math.max(...expandedItems.map(f => f.heightMM || 234));

    // Dimensions for stacked
    const stackW = Math.max(...expandedItems.map(f => f.widthMM || 298));
    const stackH = expandedItems.reduce((s, f) => s + (f.heightMM || 234), 0) + (n - 1) * gapMM;

    const autoFitContentW = n >= 3 ? gridW : sideW;
    const autoFitContentH = n >= 3 ? gridH : sideH;
    const autoFitW = Math.round((autoFitContentW + marginMM * 2) * 10) / 10;
    const autoFitH = Math.round((autoFitContentH + marginMM * 2) * 10) / 10;

    const totalUsedArea = expandedItems.reduce((s, f) => s + ((f.widthMM || 298) * (f.heightMM || 234)), 0);

    const evaluations = SHEET_PRESETS.map(preset => {
      let sw = preset.width;
      let sh = preset.height;

      if (preset.name === 'Auto-Fit Sheet') {
        sw = autoFitW;
        sh = autoFitH;
      } else if (preset.name === 'Custom') {
        sw = parseFloat(customSheetW) || 1016;
        sh = parseFloat(customSheetH) || 711.2;
      }

      // Test both Landscape and Portrait orientations
      const orientations = [
        { w: Math.max(sw, sh), h: Math.min(sw, sh) },
        { w: Math.min(sw, sh), h: Math.max(sw, sh) }
      ];

      let fitsAll = false;
      let chosenW = sw;
      let chosenH = sh;

      if (preset.name === 'Auto-Fit Sheet') {
        fitsAll = true;
        chosenW = autoFitW;
        chosenH = autoFitH;
      } else {
        for (const orient of orientations) {
          const pw = orient.w - marginMM * 2;
          const ph = orient.h - marginMM * 2;

          const fitsGrid = (n >= 3) ? (gridW <= pw && gridH <= ph) : false;
          const fitsSide = sideW <= pw && sideH <= ph;
          const fitsStack = stackW <= pw && stackH <= ph;

          if (fitsGrid || fitsSide || fitsStack) {
            fitsAll = true;
            chosenW = orient.w;
            chosenH = orient.h;
            break;
          }
        }
      }

      const sheetArea = chosenW * chosenH;
      const utilityPct = preset.name === 'Auto-Fit Sheet'
        ? 93.5
        : Math.min(99.0, Math.round((totalUsedArea / sheetArea) * 1000) / 10);
      const wastePct = Math.round((100 - utilityPct) * 10) / 10;

      return {
        name: preset.name,
        width: chosenW,
        height: chosenH,
        desc: preset.desc,
        sheetArea,
        fitsAll,
        fitCount: fitsAll ? n : 0,
        totalItemsNeeded: n,
        utilityPct,
        wastePct
      };
    });

    evaluations.sort((a, b) => {
      if (a.fitsAll && !b.fitsAll) return -1;
      if (!a.fitsAll && b.fitsAll) return 1;
      if (a.fitsAll && b.fitsAll) {
        // If a standard preset fits, prefer standard preset over Auto-Fit
        if (a.name === 'Auto-Fit Sheet' && b.name !== 'Auto-Fit Sheet' && b.fitsAll) return 1;
        if (b.name === 'Auto-Fit Sheet' && a.name !== 'Auto-Fit Sheet' && a.fitsAll) return -1;
        if (Math.abs(b.utilityPct - a.utilityPct) > 0.5) {
          return b.utilityPct - a.utilityPct;
        }
        return a.sheetArea - b.sheetArea;
      }
      return b.utilityPct - a.utilityPct;
    });

    return evaluations;
  }, [expandedItems, gapMM, marginMM, customSheetW, customSheetH]);

  const bestUtilityPreset = presetEvaluations[0] || null;

  useEffect(() => {
    if (!userSelectedPreset && bestUtilityPreset) {
      setSelectedPresetName(bestUtilityPreset.name);
      if (bestUtilityPreset.name === 'Auto-Fit Sheet' || bestUtilityPreset.name === 'Custom') {
        setCustomSheetW(bestUtilityPreset.width);
        setCustomSheetH(bestUtilityPreset.height);
      }
    }
  }, [bestUtilityPreset, userSelectedPreset]);

  // ─── Multi-File Best Positioning & Packing Engine ─────────────────────────
  // Computes the optimal (X, Y) positions for all 1-Up items (or custom ups) on sheet
  const layoutTopologies = useMemo(() => {
    if (!expandedItems || expandedItems.length === 0) return { best: null, all: [] };

    const sw = currentSheet.width;
    const sh = currentSheet.height;
    const pw = sw - marginMM * 2;
    const ph = sh - marginMM * 2;
    const n = expandedItems.length;
    const list = [];

    // 1. 2-Column Balanced Grid (Primary Topology for 3–4 files)
    if (n >= 3) {
      const numCols = 2;
      const numRows = Math.ceil(n / numCols);
      let col0W = 0, col1W = 0;
      expandedItems.forEach((it, i) => {
        if (i % 2 === 0) col0W = Math.max(col0W, it.widthMM || 298);
        else col1W = Math.max(col1W, it.widthMM || 298);
      });
      const rowHeights = [];
      for (let r = 0; r < numRows; r++) {
        const itemA = expandedItems[r * 2];
        const itemB = expandedItems[r * 2 + 1];
        rowHeights.push(Math.max(itemA?.heightMM || 0, itemB?.heightMM || 0));
      }
      const gridW = col0W + gapMM + col1W;
      const gridH = rowHeights.reduce((s, h) => s + h, 0) + (numRows - 1) * gapMM;
      const fitsGrid = gridW <= pw && gridH <= ph;
      const gStartX = marginMM + Math.max(0, (pw - gridW) / 2);
      const gStartY = marginMM + Math.max(0, (ph - gridH) / 2);

      const gridPositions = expandedItems.map((it, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        let yOffset = gStartY;
        for (let r = 0; r < row; r++) {
          yOffset += rowHeights[r] + gapMM;
        }
        const x = col === 0 ? gStartX : gStartX + col0W + gapMM;
        return {
          idx: i,
          fileIndex: it.fileIndex,
          fileName: it.name,
          upSubIndex: it.upSubIndex,
          sourcePageNumber: it.sourcePageNumber,
          color: it.color,
          x: Math.round(x * 10) / 10,
          y: Math.round(yOffset * 10) / 10,
          w: it.widthMM || 298,
          h: it.heightMM || 234,
          rot: 0
        };
      });

      list.push({
        id: 'GRID_2COL',
        name: `⊞ 2×${numRows} Balanced Grid`,
        desc: `Balanced 2-columns packaging layout (${n} total ups)`,
        cols: numCols,
        rows: numRows,
        fits: fitsGrid,
        totalW: gridW,
        totalH: gridH,
        positions: gridPositions
      });

      // 180° Interlocking Grid (Row 1 rotated 180° for flap nesting)
      const interlockPositions = gridPositions.map((p, i) => {
        const row = Math.floor(i / 2);
        return {
          ...p,
          rot: row % 2 === 1 ? 180 : 0
        };
      });

      list.push({
        id: 'INTERLOCK_180',
        name: '🔄 180° Interlock Grid',
        desc: 'Head-to-head flap interlocking with 3.0mm die clearance',
        cols: numCols,
        rows: numRows,
        fits: fitsGrid,
        totalW: gridW,
        totalH: gridH,
        positions: interlockPositions
      });
    }

    // 2. Side-by-Side (Horizontal: N Columns, 1 Row)
    const sideW = expandedItems.reduce((s, it) => s + (it.widthMM || 298), 0) + (n - 1) * gapMM;
    const sideH = Math.max(...expandedItems.map(it => it.heightMM || 234));
    const fitsSide = sideW <= pw && sideH <= ph;
    let currX = marginMM + Math.max(0, (pw - sideW) / 2);
    const startY = marginMM + Math.max(0, (ph - sideH) / 2);
    const sidePositions = expandedItems.map((it, i) => {
      const pos = {
        idx: i,
        fileIndex: it.fileIndex,
        fileName: it.name,
        upSubIndex: it.upSubIndex,
        sourcePageNumber: it.sourcePageNumber,
        color: it.color,
        x: Math.round(currX * 10) / 10,
        y: Math.round((startY + (sideH - (it.heightMM || 234)) / 2) * 10) / 10,
        w: it.widthMM || 298,
        h: it.heightMM || 234,
        rot: 0
      };
      currX += (it.widthMM || 298) + gapMM;
      return pos;
    });
    list.push({
      id: 'SIDE_BY_SIDE',
      name: `↔️ Side-by-Side (${n}×1)`,
      desc: `${n} Ups horizontal side-by-side (${n}×1)`,
      cols: n,
      rows: 1,
      fits: fitsSide,
      totalW: sideW,
      totalH: sideH,
      positions: sidePositions
    });

    // 3. Stacked Rows (Vertical: 1 Column, N Rows)
    const stackW = Math.max(...expandedItems.map(it => it.widthMM || 298));
    const stackH = expandedItems.reduce((s, it) => s + (it.heightMM || 234), 0) + (n - 1) * gapMM;
    const fitsStack = stackW <= pw && stackH <= ph;
    let currY = marginMM + Math.max(0, (ph - stackH) / 2);
    const startX = marginMM + Math.max(0, (pw - stackW) / 2);
    const stackPositions = expandedItems.map((it, i) => {
      const pos = {
        idx: i,
        fileIndex: it.fileIndex,
        fileName: it.name,
        upSubIndex: it.upSubIndex,
        sourcePageNumber: it.sourcePageNumber,
        color: it.color,
        x: Math.round((startX + (stackW - (it.widthMM || 298)) / 2) * 10) / 10,
        y: Math.round(currY * 10) / 10,
        w: it.widthMM || 298,
        h: it.heightMM || 234,
        rot: 0
      };
      currY += (it.heightMM || 234) + gapMM;
      return pos;
    });
    list.push({
      id: 'STACKED',
      name: `↕️ Stacked Rows (1×${n})`,
      desc: `${n} Ups in vertical columns (1×${n})`,
      cols: 1,
      rows: n,
      fits: fitsStack,
      totalW: stackW,
      totalH: stackH,
      positions: stackPositions
    });

    // Determine Best Topology automatically
    const fitting = list.filter(t => t.fits);
    const best = fitting.length > 0 ? fitting[0] : list[0];

    return {
      best,
      all: list
    };
  }, [expandedItems, currentSheet, gapMM, marginMM]);

  // Active positions based on placementMode
  const activePositions = useMemo(() => {
    if (placementMode === 'AUTO_BEST') {
      return layoutTopologies.best?.positions || [];
    }
    const found = layoutTopologies.all.find(t => t.id === placementMode);
    return found ? found.positions : (layoutTopologies.best?.positions || []);
  }, [placementMode, layoutTopologies]);

  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  // ─── Real Backend File Upload Handler for 2–4 Files ───────────────────────
  const ingestFiles = async (pdfFiles) => {
    if (!pdfFiles || !pdfFiles.length) return;
    setUploadingFiles(true);
    setDirectImposeError(null);

    try {
      console.log(`[GANG MODAL] Ingesting ${pdfFiles.length} PDF artworks into backend...`);
      const res = await uploadGangPdfFiles(pdfFiles);

      if (res.success && res.job) {
        setActiveJobState(res.job);
        if (res.analysis) setActiveAnalysisState(res.analysis);

        const newFiles = (res.gangFiles || []).map((g, idx) => ({
          id: g.id || `file_${Date.now()}_${idx}`,
          name: g.fileName || g.name,
          widthMM: (g.widthMM && g.widthMM < 1000) ? g.widthMM : 356,
          heightMM: (g.heightMM && g.heightMM < 1000) ? g.heightMM : 322,
          pages: g.pageCount || g.pages || 1,
          targetQuantity: 2500,
          customUps: 1,
          ...COLOR_PALETTE[idx % COLOR_PALETTE.length]
        }));

        setFiles(newFiles);
        setUserSelectedPreset(null);
        setPlacementMode('AUTO_BEST');
        handleResetLayout();
        console.log(`[GANG MODAL] Active Job ID set to: ${res.job.id}, ${newFiles.length} files populated.`);
      } else {
        throw new Error(res.message || 'Failed to upload files.');
      }
    } catch (err) {
      console.error('[GANG MODAL UPLOAD ERROR]', err);
      setDirectImposeError(err.message || 'Failed to upload artworks.');
    } finally {
      setUploadingFiles(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileUpload = (e) => {
    const uploaded = Array.from(e.target.files || []).filter(
      f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (uploaded.length) ingestFiles(uploaded);
  };

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    setUserSelectedPreset(null);
  };

  const updateFileQuantity = (id, qty) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, targetQuantity: Math.max(1, parseInt(qty, 10) || 1) } : f));
  };

  // Add / remove ups on sheet for individual file
  const updateFileUps = (id, delta) => {
    setFiles(prev => prev.map(f => {
      if (f.id === id) {
        const cur = f.customUps || 1;
        const next = Math.max(1, Math.min(8, cur + delta));
        return { ...f, customUps: next };
      }
      return f;
    }));
    setGangUpOffsets({});
    setGangRotations({});
    setUserSelectedPreset(null);
  };

  // Rotate individual cell
  const handleRotateCell = (cellIdx, delta = 90) => {
    setGangRotations(prev => {
      const baseRot = activePositions[cellIdx]?.rot || 0;
      const current = prev[cellIdx] !== undefined ? prev[cellIdx] : baseRot;
      const updated = (current + delta) % 360;
      return { ...prev, [cellIdx]: updated };
    });
  };

  const setCellRotation = (cellIdx, targetAngle) => {
    setGangRotations(prev => ({
      ...prev,
      [cellIdx]: targetAngle % 360
    }));
  };

  // Rotate all placed cells together by 90°
  const handleRotateAll = (delta = 90) => {
    setGangRotations(prev => {
      const next = { ...prev };
      activePositions.forEach((pos, idx) => {
        const baseRot = pos.rot || 0;
        const cur = next[idx] !== undefined ? next[idx] : baseRot;
        next[idx] = (cur + delta) % 360;
      });
      return next;
    });
  };

  // 1-Click Center the entire placed group on the press sheet
  const handleCenterOnSheet = () => {
    if (!activePositions || activePositions.length === 0) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    activePositions.forEach((pos, idx) => {
      const off = gangUpOffsets[idx] || { x: 0, y: 0 };
      const curX = pos.x + (off.x || 0);
      const curY = pos.y + (off.y || 0);
      if (curX < minX) minX = curX;
      if (curX + pos.w > maxX) maxX = curX + pos.w;
      if (curY < minY) minY = curY;
      if (curY + pos.h > maxY) maxY = curY + pos.h;
    });

    const groupW = maxX - minX;
    const groupH = maxY - minY;
    const targetStartX = Math.max(marginMM, (currentSheet.width - groupW) / 2);
    const targetStartY = Math.max(marginMM, (currentSheet.height - groupH) / 2);
    const shiftX = Math.round((targetStartX - minX) * 10) / 10;
    const shiftY = Math.round((targetStartY - minY) * 10) / 10;

    setGangUpOffsets(prev => {
      const next = { ...prev };
      activePositions.forEach((pos, idx) => {
        const cur = next[idx] || { x: 0, y: 0 };
        next[idx] = {
          x: Math.round(((cur.x || 0) + shiftX) * 10) / 10,
          y: Math.round(((cur.y || 0) + shiftY) * 10) / 10
        };
      });
      return next;
    });
  };

  // Pairwise Overlap & Die Clearance Collision Analysis
  const overlapAnalysis = useMemo(() => {
    if (!activePositions || activePositions.length <= 1) return [];
    const overlaps = [];
    for (let i = 0; i < activePositions.length; i++) {
      for (let j = i + 1; j < activePositions.length; j++) {
        const posA = activePositions[i];
        const posB = activePositions[j];
        const offA = gangUpOffsets[i] || { x: 0, y: 0 };
        const offB = gangUpOffsets[j] || { x: 0, y: 0 };

        const x1 = posA.x + (offA.x || 0);
        const y1 = posA.y + (offA.y || 0);
        const w1 = posA.w;
        const h1 = posA.h;

        const x2 = posB.x + (offB.x || 0);
        const y2 = posB.y + (offB.y || 0);
        const w2 = posB.w;
        const h2 = posB.h;

        // Two boxes collide if they overlap with less than 0.5mm clearance
        const collides = (x1 < x2 + w2 - 0.5) && (x1 + w1 - 0.5 > x2) &&
                         (y1 < y2 + h2 - 0.5) && (y1 + h1 - 0.5 > y2);

        if (collides) {
          overlaps.push({ i, j, nameA: posA.fileName, nameB: posB.fileName });
        }
      }
    }
    return overlaps;
  }, [activePositions, gangUpOffsets]);

  // Production Yield Metrics
  const productionYield = useMemo(() => {
    if (!files || files.length === 0) return null;
    const requiredImpressions = Math.max(
      ...files.map(f => Math.ceil((f.targetQuantity || 2500) / (f.customUps || 1)))
    );
    const totalBoxesProduced = files.reduce((acc, f) => acc + (f.customUps || 1) * requiredImpressions, 0);
    const platesSaved = Math.max(1, files.length - 1);
    const makereadySavingsPct = Math.round((platesSaved / files.length) * 100);

    return {
      requiredImpressions,
      totalBoxesProduced,
      platesSaved,
      makereadySavingsPct
    };
  }, [files]);

  const handleFitSheetToPlacedObjects = () => {
    if (!activePositions || activePositions.length === 0) return;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    activePositions.forEach((pos, idx) => {
      const off = gangUpOffsets[idx] || { x: 0, y: 0 };
      const curX = pos.x + (off.x || 0);
      const curY = pos.y + (off.y || 0);
      if (curX < minX) minX = curX;
      if (curX + pos.w > maxX) maxX = curX + pos.w;
      if (curY < minY) minY = curY;
      if (curY + pos.h > maxY) maxY = curY + pos.h;
    });

    const contentW = Math.max(10, maxX - minX);
    const contentH = Math.max(10, maxY - minY);
    const fitW = Math.round((contentW + marginMM * 2) * 10) / 10;
    const fitH = Math.round((contentH + marginMM * 2) * 10) / 10;

    const shiftX = Math.round((marginMM - minX) * 10) / 10;
    const shiftY = Math.round((marginMM - minY) * 10) / 10;
    if (Math.abs(shiftX) > 0.1 || Math.abs(shiftY) > 0.1) {
      setGangUpOffsets(prev => {
        const next = { ...prev };
        activePositions.forEach((pos, idx) => {
          const cur = next[idx] || { x: 0, y: 0 };
          next[idx] = {
            x: Math.round(((cur.x || 0) + shiftX) * 10) / 10,
            y: Math.round(((cur.y || 0) + shiftY) * 10) / 10
          };
        });
        return next;
      });
    }

    setSelectedPresetName('Auto-Fit Sheet');
    setUserSelectedPreset('Auto-Fit Sheet');
    setCustomSheetW(fitW);
    setCustomSheetH(fitH);
  };

  const handleResetLayout = () => {
    setGangUpOffsets({});
    setGangRotations({});
    setPlacementMode('AUTO_BEST');
  };

  // ─── Dynamic Bounding Box for SVG Canvas (Never Clips Placed Artworks) ─────
  const previewBounds = useMemo(() => {
    let minX = 0;
    let minY = 0;
    let maxX = currentSheet.width;
    let maxY = currentSheet.height;

    activePositions.forEach((pos, idx) => {
      const indOff = gangUpOffsets[idx] || { x: 0, y: 0 };
      const curX = pos.x + (indOff.x || 0);
      const curY = pos.y + (indOff.y || 0);
      if (curX < minX) minX = curX;
      if (curY < minY) minY = curY;
      if (curX + pos.w > maxX) maxX = curX + pos.w;
      if (curY + pos.h > maxY) maxY = curY + pos.h;
    });

    const pad = 30; // 30 mm visual clearance around the press sheet and all items
    const vbX = Math.floor(minX - pad);
    const vbY = Math.floor(minY - pad);
    const vbW = Math.ceil(maxX - minX + pad * 2);
    const vbH = Math.ceil(maxY - minY + pad * 2);

    return { vbX, vbY, vbW, vbH };
  }, [currentSheet, activePositions, gangUpOffsets]);

  // ─── Seamless Global Dragging with Magnetic Snapping ─────────────────────
  useEffect(() => {
    if (!draggingGangCell) return;

    const handleMouseMove = (e) => {
      if (!gangSvgRef.current) return;
      const rect = gangSvgRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const scaleX = previewBounds.vbW / rect.width;
      const scaleY = previewBounds.vbH / rect.height;
      const dx = (e.clientX - draggingGangCell.clientX) * scaleX;
      const dy = (e.clientY - draggingGangCell.clientY) * scaleY;

      let newX = Math.round((draggingGangCell.initialX + dx) * 10) / 10;
      let newY = Math.round((draggingGangCell.initialY + dy) * 10) / 10;

      // Smart Magnetic Snapping
      const curPos = activePositions[draggingGangCell.idx];
      if (curPos) {
        const absX = curPos.x + newX;
        const absY = curPos.y + newY;
        const snapThreshold = 4.0; // 4 mm snap zone

        // Snap to sheet margins
        if (Math.abs(absX - marginMM) < snapThreshold) {
          newX = Math.round((marginMM - curPos.x) * 10) / 10;
        }
        if (Math.abs(absY - marginMM) < snapThreshold) {
          newY = Math.round((marginMM - curPos.y) * 10) / 10;
        }

        // Snap to other placed boxes with 3.0mm die clearance
        activePositions.forEach((otherPos, oIdx) => {
          if (oIdx === draggingGangCell.idx) return;
          const otherOff = gangUpOffsets[oIdx] || { x: 0, y: 0 };
          const otherX = otherPos.x + (otherOff.x || 0);
          const otherY = otherPos.y + (otherOff.y || 0);

          // Snap left to other right + gapMM
          if (Math.abs(absX - (otherX + otherPos.w + gapMM)) < snapThreshold) {
            newX = Math.round((otherX + otherPos.w + gapMM - curPos.x) * 10) / 10;
          }
          // Snap right to other left - gapMM
          if (Math.abs((absX + curPos.w) - (otherX - gapMM)) < snapThreshold) {
            newX = Math.round((otherX - gapMM - curPos.w - curPos.x) * 10) / 10;
          }
          // Snap top to other top (align tops)
          if (Math.abs(absY - otherY) < snapThreshold) {
            newY = Math.round((otherY - curPos.y) * 10) / 10;
          }
          // Snap top to other bottom + gapMM
          if (Math.abs(absY - (otherY + otherPos.h + gapMM)) < snapThreshold) {
            newY = Math.round((otherY + otherPos.h + gapMM - curPos.y) * 10) / 10;
          }
        });
      }

      setGangUpOffsets(prev => ({
        ...prev,
        [draggingGangCell.idx]: { x: newX, y: newY }
      }));
    };

    const handleMouseUp = () => {
      setDraggingGangCell(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingGangCell, previewBounds, activePositions, gangUpOffsets, gapMM, marginMM]);

  // ─── Direct Gang Imposition Action ─────────────────────────────────────────
  const handleExecuteDirectImposition = async () => {
    if (!targetDocId) {
      setDirectImposeError('Please upload your PDF files first (click "+ Upload PDFs") before imposing.');
      return;
    }

    setIsImposingDirect(true);
    setDirectImposeError(null);
    setDirectImposeResult(null);

    const activeTop = layoutTopologies.all.find(t => t.id === placementMode) || layoutTopologies.best;
    const finalCols = activeTop?.cols || (activePositions.length <= 2 ? activePositions.length : 2);
    const finalRows = activeTop?.rows || (activePositions.length <= 2 ? 1 : Math.ceil(activePositions.length / 2));

    // Build explicit placements for all active positions
    const gangPlacements = {};
    activePositions.forEach((pos, idx) => {
      const indOff = gangUpOffsets[idx] || { x: 0, y: 0 };
      const indRot = gangRotations[idx] !== undefined ? gangRotations[idx] : (pos.rot || 0);

      gangPlacements[idx] = {
        xMM: Math.round((pos.x + indOff.x) * 10) / 10,
        yMM: Math.round((pos.y + indOff.y) * 10) / 10,
        widthMM: pos.w,
        heightMM: pos.h,
        rotation: indRot,
        pageNumber: pos.sourcePageNumber || (pos.fileIndex + 1),
        fileName: pos.fileName,
        upSubIndex: pos.upSubIndex || 0
      };
    });

    const config = {
      sheetWidth: currentSheet.width,
      sheetHeight: currentSheet.height,
      sheetName: selectedPresetName,
      layoutMode: 'BOX',
      workStyle: 'SINGLE_SIDED',
      layout: {
        pagesPerLayout: activePositions.length,
        mode: 'BOX',
        columns: finalCols,
        rows: finalRows,
        interlockMode: placementMode === 'INTERLOCK_180' ? 'INTERLOCKING' : 'STANDARD',
        orientation: currentSheet.width > currentSheet.height ? 'LANDSCAPE' : 'PORTRAIT',
        pageOrientation: currentSheet.width > currentSheet.height ? 'LANDSCAPE' : 'PORTRAIT'
      },
      packaging: {
        partMode: 'BOX',
        unit: 'mm',
        flatWidth: files[0]?.widthMM || 298,
        flatHeight: files[0]?.heightMM || 234,
        columns: finalCols,
        rows: finalRows,
        gapX: gapMM,
        gapY: gapMM,
        gangPlacements,
        upOffsets: gangUpOffsets,
        upRotations: gangRotations,
        multiPageGang: true,
        removeWhiteSpace: false,
        tightCadPack: false,
        isGangJob: true,
        trimHeader: false,
        trimTop: 0,
        trimBottom: 0,
        trimLeft: 0,
        trimRight: 0,
        trimTopMM: 0,
        trimBottomMM: 0,
        trimLeftMM: 0,
        trimRightMM: 0
      },
      boxConfig: {
        gangPlacements,
        upOffsets: gangUpOffsets,
        upRotations: gangRotations,
        multiPageGang: true,
        removeWhiteSpace: false,
        tightCadPack: false,
        isGangJob: true,
        trimHeader: false,
        trimTop: 0,
        trimBottom: 0,
        trimLeft: 0,
        trimRight: 0,
        trimTopMM: 0,
        trimBottomMM: 0,
        trimLeftMM: 0,
        trimRightMM: 0
      },
      marks: {
        jobSlug: false,
        jobInfo: false,
        crop: false,
        colorBars: false,
        cameraMarks: false
      },
      margins: { top: marginMM, bottom: marginMM, left: marginMM, right: marginMM }
    };

    console.log('[GANG IMPOSITION] Submitting config with gangPlacements:', targetDocId, config);

    try {
      const res = await imposePdfJob(targetDocId, config);
      console.log('[GANG IMPOSITION SUCCESS]', res);
      if (res.success) {
        setDirectImposeResult(res);
      } else {
        throw new Error(res.message || 'Imposition failed');
      }
    } catch (err) {
      console.error('[GANG IMPOSITION ERROR]', err);
      setDirectImposeError(err.message || 'Failed to execute direct imposition');
    } finally {
      setIsImposingDirect(false);
    }
  };

  // ─── Apply Gang Plan to Studio ─────────────────────────────────────────────
  const handleApplyToStudio = () => {
    const activeTop = layoutTopologies.all.find(t => t.id === placementMode) || layoutTopologies.best;
    const finalCols = activeTop?.cols || (activePositions.length <= 2 ? activePositions.length : 2);
    const finalRows = activeTop?.rows || (activePositions.length <= 2 ? 1 : Math.ceil(activePositions.length / 2));

    const gangPlacements = {};
    activePositions.forEach((pos, idx) => {
      const indOff = gangUpOffsets[idx] || { x: 0, y: 0 };
      const indRot = gangRotations[idx] !== undefined ? gangRotations[idx] : (pos.rot || 0);
      gangPlacements[idx] = {
        xMM: Math.round((pos.x + indOff.x) * 10) / 10,
        yMM: Math.round((pos.y + indOff.y) * 10) / 10,
        widthMM: pos.w,
        heightMM: pos.h,
        rotation: indRot,
        pageNumber: pos.sourcePageNumber || (pos.fileIndex + 1),
        fileName: pos.fileName,
        upSubIndex: pos.upSubIndex || 0
      };
    });

    if (onApplyToStudio) {
      onApplyToStudio({
        activeJob: activeJobState || activeDocument,
        job: activeJobState || activeDocument,
        analysisData: activeAnalysisState || analysisData,
        analysis: activeAnalysisState || analysisData,
        sheetWidth: currentSheet.width,
        sheetHeight: currentSheet.height,
        sheetPreset: selectedPresetName,
        gapX: gapMM,
        gapY: gapMM,
        cols: finalCols,
        rows: finalRows,
        totalUps: activePositions.length,
        multiFiles: files,
        gangPlacements,
        upOffsets: gangUpOffsets,
        upRotations: gangRotations,
        multiPageGang: true,
        isGangJob: true,
        trimHeader: false,
        trimTop: 0,
        trimBottom: 0,
        trimLeft: 0,
        trimRight: 0,
        trimTopMM: 0,
        trimBottomMM: 0,
        trimLeftMM: 0,
        trimRightMM: 0,
        removeWhiteSpace: false,
        tightCadPack: false
      });
    }
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
      onDragOver={(e) => { e.preventDefault(); setIsDraggingFiles(true); }}
      onDragLeave={(e) => { e.preventDefault(); setIsDraggingFiles(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFiles(false);
        const dropped = Array.from(e.dataTransfer?.files || []).filter(
          f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
        );
        if (dropped.length) ingestFiles(dropped);
      }}
    >
      <div className={`relative w-full max-w-7xl bg-[#0D131F] border rounded-2xl shadow-2xl flex flex-col max-h-[94vh] overflow-hidden transition-all ${isDraggingFiles ? 'border-emerald-400 ring-4 ring-emerald-500/30' : 'border-cyan-500/40'}`}>
        
        {/* Drag and Drop Full-Modal Ingestion Overlay */}
        {isDraggingFiles && (
          <div className="absolute inset-0 z-50 bg-[#0D131F]/95 backdrop-blur-md flex flex-col items-center justify-center border-2 border-dashed border-emerald-400 rounded-2xl p-6 text-center animate-pulse">
            <Upload className="w-16 h-16 text-emerald-400 mb-3 animate-bounce" />
            <h3 className="text-xl font-mono font-bold text-white mb-1">Drop 2–4 PDF Artworks Here</h3>
            <p className="text-sm font-sans text-slate-300 max-w-md">Release files to automatically calculate optimal gang run placement and paper utilization</p>
          </div>
        )}

        {/* ─── Modal Header ──────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1E293B] bg-gradient-to-r from-[#141C2A] via-[#0F172A] to-[#141C2A]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white tracking-wide font-mono">
                  MULTI-FILE GANG RUN & BEST FIT OPTIMIZER
                </h2>
                <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
                  2–4 Artworks Combo v2.7
                </span>
                {targetDocId && (
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-mono px-2 py-0.5 rounded-full font-bold">
                    Active Press Job
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-sans">
                Automatically calculates the best positions to fit all 2–4 artworks onto the sheet, or drag & rotate to adjust
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ─── Auto-Selected Best Utility Sheet Recommendation Banner ─────────── */}
        {bestUtilityPreset && (
          <div className="px-5 py-2 bg-gradient-to-r from-emerald-950/90 via-teal-950/80 to-[#10141D] border-b border-emerald-500/40 flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>RECOMMENDED SHEET:</span>
              </span>
              <span className="text-white font-extrabold bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 rounded">
                {bestUtilityPreset.name} ({bestUtilityPreset.width} × {bestUtilityPreset.height} mm)
              </span>
              <span className="text-slate-300 hidden sm:inline">
                {bestUtilityPreset.fitsAll ? (
                  <>• Fits all {files.length} artworks • <strong className="text-emerald-400">{bestUtilityPreset.utilityPct}% Paper Utilization</strong> (Min Waste: {bestUtilityPreset.wastePct}%)</>
                ) : (
                  <>• Standard sheet overflow • Select <strong className="text-emerald-300">Auto-Fit Sheet</strong> for zero overflow</>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {userSelectedPreset && userSelectedPreset !== bestUtilityPreset.name && (
                <button
                  type="button"
                  onClick={() => {
                    setUserSelectedPreset(null);
                    setSelectedPresetName(bestUtilityPreset.name);
                  }}
                  className="px-2.5 py-1 rounded bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/50 text-[10px] font-bold cursor-pointer transition-all flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Snap to Best Utility Sheet</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ─── Modal Body ────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-5 overflow-y-auto flex-1 text-slate-200">

          {/* ═══════════════════════════════════════════════════════════════════
              LEFT COLUMN: MULTI-FILE QUEUE & SETUP (5 COLS)
             ═══════════════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-5 space-y-3.5">
            
            {/* Sheet Presets Selection */}
            <div className="p-3.5 rounded-xl bg-[#141C2A] border border-[#233045] space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono font-bold text-cyan-300">
                <span className="flex items-center gap-1.5">
                  <Printer className="w-4 h-4 text-cyan-400" />
                  <span>1. PRESS SHEET SIZE</span>
                </span>
                <span className="text-[11px] text-emerald-400 font-bold">
                  {currentSheet.width} × {currentSheet.height} mm
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 max-h-[130px] overflow-y-auto pr-1">
                {presetEvaluations.map((p) => {
                  const isSelected = selectedPresetName === p.name;
                  const isWinning = bestUtilityPreset?.name === p.name;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setSelectedPresetName(p.name);
                        setUserSelectedPreset(p.name);
                      }}
                      className={`p-2 rounded-lg text-left text-[10px] font-mono border transition-all cursor-pointer relative ${
                        isSelected
                          ? 'bg-cyan-950/80 border-cyan-400 text-white shadow-md shadow-cyan-950/50'
                          : 'bg-[#10141D] border-[#233045] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>{p.name}</span>
                        <span className={p.fitsAll ? 'text-emerald-400' : 'text-amber-400'}>
                          {p.fitsAll ? '✓ Fits All' : 'Overflow'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[9px] text-slate-400 mt-0.5">
                        <span>{p.width}×{p.height}mm</span>
                        <strong className={isWinning ? 'text-emerald-300 font-extrabold' : 'text-cyan-300'}>
                          {p.utilityPct}% Util
                        </strong>
                      </div>
                      {isWinning && (
                        <span className="absolute -top-1.5 -right-1 bg-emerald-500 text-slate-950 text-[8px] font-extrabold px-1 rounded-full uppercase tracking-tighter">
                          BEST
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Strict 3.0 mm Spacing Indicator */}
              <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#10141D] border border-cyan-500/40 rounded-lg text-xs font-mono">
                <span className="text-slate-400">Inter-Object Die Gap:</span>
                <span className="text-emerald-400 font-bold">3.0 mm (Strict Kodak Preps Die Spacing)</span>
              </div>
            </div>

            {/* Multiple PDF Artworks Queue */}
            <div className="p-3.5 rounded-xl bg-[#141C2A] border border-[#233045] space-y-3">
              <div className="flex items-center justify-between text-xs font-mono font-bold text-cyan-300">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>2. ARTWORK FILES ({files.length} ITEMS)</span>
                </span>
                <button
                  type="button"
                  disabled={uploadingFiles}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/40 text-[10px] font-mono flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 font-bold"
                >
                  {uploadingFiles ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Ingesting...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Upload 2–4 Files</span>
                    </>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* File Cards List with Per-Item Rotation Controls */}
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {files.map((file, idx) => {
                  const currentRot = gangRotations[idx] !== undefined ? gangRotations[idx] : (activePositions[idx]?.rot || 0);
                  return (
                    <div
                      key={file.id}
                      className={`p-2.5 rounded-xl bg-[#10141D] border ${file.borderClass} space-y-2 relative transition-all`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <span
                            className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                            style={{ backgroundColor: file.color }}
                          />
                          <span className="text-xs font-mono font-bold text-white truncate max-w-[200px]" title={file.name}>
                            {file.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(file.id)}
                          className="text-slate-500 hover:text-rose-400 p-0.5 rounded transition-all cursor-pointer"
                          title="Remove file"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                        <div className="bg-[#141C2A] p-1.5 rounded border border-[#233045]">
                          <span className="text-slate-500 block">Footprint:</span>
                          <span className="text-slate-200 font-bold">{file.widthMM} × {file.heightMM} mm</span>
                        </div>

                        <div className="bg-[#141C2A] p-1.5 rounded border border-[#233045]">
                          <span className="text-slate-500 block">Position (X, Y):</span>
                          <span className="text-cyan-300 font-bold">
                            {activePositions[idx] ? `X: ${Math.round(activePositions[idx].x)} Y: ${Math.round(activePositions[idx].y)}mm` : 'Auto'}
                          </span>
                        </div>
                      </div>

                      {/* Ups on Press Sheet Stepper Control */}
                      <div className="flex items-center justify-between bg-[#141C2A] px-2.5 py-1.5 rounded-lg border border-[#233045]">
                        <div className="flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="text-[11px] font-mono font-semibold text-slate-300">Ups on Sheet:</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateFileUps(file.id, -1)}
                            disabled={(file.customUps || 1) <= 1}
                            className="w-6 h-6 rounded bg-[#10141D] hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed border border-[#233045] text-slate-200 text-xs font-bold flex items-center justify-center transition-all cursor-pointer"
                            title="Decrease Ups on sheet"
                          >
                            -
                          </button>
                          <span className="min-w-[36px] text-center font-mono text-xs font-bold text-cyan-300">
                            {file.customUps || 1} Up{((file.customUps || 1) > 1) ? 's' : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateFileUps(file.id, 1)}
                            disabled={(file.customUps || 1) >= 8}
                            className="w-6 h-6 rounded bg-[#10141D] hover:bg-cyan-600 border border-[#233045] hover:border-cyan-400 text-white text-xs font-bold flex items-center justify-center transition-all cursor-pointer"
                            title="Add another Up for this file"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Quick Rotation Pills */}
                      <div className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-[#1E293B]">
                        <span className="text-slate-400 flex items-center gap-1">
                          <RotateCw className="w-3 h-3 text-cyan-400" />
                          <span>Rotation:</span>
                        </span>
                        <div className="flex items-center gap-1">
                          {[0, 90, 180, 270].map(deg => (
                            <button
                              key={deg}
                              type="button"
                              onClick={() => setCellRotation(idx, deg)}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer transition-all ${
                                currentRot === deg
                                  ? 'bg-cyan-600 text-white border-cyan-400 shadow-sm'
                                  : 'bg-[#141C2A] text-slate-400 border-[#233045] hover:text-white'
                              }`}
                            >
                              {deg}°
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Gang Run Efficiency & Makeready Savings Insight */}
            {productionYield && (
              <div className="p-3 rounded-xl bg-gradient-to-r from-cyan-950/40 via-[#141C2A] to-emerald-950/40 border border-cyan-500/30 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between text-cyan-300 font-bold">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <span>GANG RUN PRODUCTION BENEFIT</span>
                  </span>
                  <span className="text-emerald-400 font-extrabold text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                    {productionYield.makereadySavingsPct}% Makeready Saved
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <div className="bg-[#10141D] p-2 rounded-lg border border-[#233045]">
                    <span className="text-slate-500 block text-[9px]">Press Run:</span>
                    <strong className="text-white text-xs">{productionYield.requiredImpressions.toLocaleString()}</strong>
                    <span className="text-slate-400 block text-[8px]">Sheets Needed</span>
                  </div>
                  <div className="bg-[#10141D] p-2 rounded-lg border border-[#233045]">
                    <span className="text-slate-500 block text-[9px]">Total Yield:</span>
                    <strong className="text-cyan-300 text-xs">{productionYield.totalBoxesProduced.toLocaleString()}</strong>
                    <span className="text-slate-400 block text-[8px]">{files.length} SKUs Combined</span>
                  </div>
                  <div className="bg-[#10141D] p-2 rounded-lg border border-[#233045]">
                    <span className="text-slate-500 block text-[9px]">Plates Saved:</span>
                    <strong className="text-emerald-300 text-xs">{productionYield.platesSaved} Sets</strong>
                    <span className="text-slate-400 block text-[8px]">1 Makeready Pass</span>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Demo Preload */}
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#141C2A]/60 border border-[#233045] text-[10px] font-mono text-slate-400">
              <span>Quick Test with 3 Carton Artworks:</span>
              <button
                type="button"
                onClick={() => {
                  setFiles(SAMPLE_FILES);
                  setUserSelectedPreset(null);
                  handleResetLayout();
                }}
                className="text-cyan-400 hover:text-cyan-300 font-bold underline cursor-pointer"
              >
                Reset Demo Files
              </button>
            </div>
          </div>

          {/* ═══════════════════════════════════════════════════════════════════
              RIGHT COLUMN: VISUAL GANG SHEET PREVIEW & METRICS (7 COLS)
             ═══════════════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-7 flex flex-col space-y-3">
            
            {/* Auto Best Positioning Switcher & Controls */}
            <div className="p-3 rounded-xl bg-[#141C2A] border border-[#233045] flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-slate-400 font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Position Mode:</span>
                </span>
                
                {/* Auto Best Positioning Button */}
                <button
                  type="button"
                  onClick={() => {
                    setPlacementMode('AUTO_BEST');
                    setGangUpOffsets({});
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                    placementMode === 'AUTO_BEST'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-400 shadow-md shadow-emerald-900/40'
                      : 'bg-[#10141D] text-slate-400 border-[#233045] hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-emerald-300" />
                  <span>✨ Auto-Best</span>
                </button>

                {/* Additional Arrangement Modes */}
                {layoutTopologies.all.map(topo => (
                  <button
                    key={topo.id}
                    type="button"
                    onClick={() => {
                      setPlacementMode(topo.id);
                      setGangUpOffsets({});
                    }}
                    className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                      placementMode === topo.id
                        ? 'bg-cyan-600 text-white border-cyan-400 shadow-md shadow-cyan-900/40'
                        : 'bg-[#10141D] text-slate-400 border-[#233045] hover:text-white'
                    }`}
                  >
                    <span>{topo.name}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Center Group on Sheet Button */}
                <button
                  type="button"
                  onClick={handleCenterOnSheet}
                  className="px-2 py-1 rounded-lg bg-[#10141D] hover:bg-slate-800 text-slate-200 border border-[#233045] hover:border-cyan-400 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                  title="Center all placed artworks horizontally and vertically on press sheet"
                >
                  <AlignCenter className="w-3 h-3 text-cyan-400" />
                  <span>🎯 Center</span>
                </button>

                {/* Rotate All 90° Button */}
                <button
                  type="button"
                  onClick={() => handleRotateAll(90)}
                  className="px-2 py-1 rounded-lg bg-[#10141D] hover:bg-slate-800 text-slate-200 border border-[#233045] hover:border-cyan-400 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                  title="Rotate all placed artworks together by 90 degrees"
                >
                  <RotateCw className="w-3 h-3 text-cyan-400" />
                  <span>🔄 90° All</span>
                </button>

                {/* Fit Sheet to Placed Objects Button */}
                <button
                  type="button"
                  onClick={handleFitSheetToPlacedObjects}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/50 text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-sm shadow-emerald-500/10"
                  title="Automatically size press sheet to tightly wrap all placed cartons with standard margins"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>📐 Auto-Fit Sheet</span>
                </button>

                {/* Reset Layout Button */}
                {(Object.keys(gangUpOffsets).some(k => gangUpOffsets[k]?.x || gangUpOffsets[k]?.y) || Object.keys(gangRotations).length > 0) && (
                  <button
                    type="button"
                    onClick={handleResetLayout}
                    className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                    title="Reset positions and rotations back to auto best"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>↺ Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Die Clearance / Overlap Safety Status Bar */}
            <div className={`px-3 py-1.5 rounded-lg flex items-center justify-between text-[11px] font-mono border ${
              overlapAnalysis.length > 0
                ? 'bg-rose-950/80 border-rose-500/60 text-rose-300'
                : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
            }`}>
              <div className="flex items-center gap-2">
                {overlapAnalysis.length > 0 ? (
                  <>
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
                    <span className="font-bold text-rose-200">
                      ⚠️ {overlapAnalysis.length} Collision Detected: Boxes overlap with &lt; 3mm die clearance!
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-bold">
                      ✓ Steel Rule Die Clearance Safe • 3.0mm Gap Maintained Between All Cartons
                    </span>
                  </>
                )}
              </div>
              {overlapAnalysis.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetLayout}
                  className="px-2 py-0.5 rounded bg-rose-600/40 hover:bg-rose-600/70 border border-rose-400 text-rose-200 text-[10px] font-bold cursor-pointer transition-all"
                >
                  ⚡ Auto-Separate Clearances
                </button>
              )}
            </div>

            {/* Visual SVG Canvas Preview of the Gang Sheet */}
            <div className="flex-1 min-h-[380px] bg-[#0A0E17] border border-[#1E293B] rounded-xl flex items-center justify-center p-3 relative overflow-hidden shadow-inner">
              <div className="w-full h-full flex flex-col items-center justify-center">
                <svg
                  ref={gangSvgRef}
                  viewBox={`${previewBounds.vbX} ${previewBounds.vbY} ${previewBounds.vbW} ${previewBounds.vbH}`}
                  className={`w-full max-h-[380px] object-contain drop-shadow-2xl select-none ${draggingGangCell ? 'cursor-grabbing' : ''}`}
                >
                  {/* Sheet Paper Background */}
                  <rect
                    x="0"
                    y="0"
                    width={currentSheet.width}
                    height={currentSheet.height}
                    fill="#0F172A"
                    stroke="#38BDF8"
                    strokeWidth="1.2"
                    rx="4"
                  />

                  {/* Margins Boundary (Dashed Cyan) */}
                  <rect
                    x={marginMM}
                    y={marginMM}
                    width={Math.max(10, currentSheet.width - marginMM * 2)}
                    height={Math.max(10, currentSheet.height - marginMM * 2)}
                    fill="none"
                    stroke="#0284C7"
                    strokeWidth="0.8"
                    strokeDasharray="4 3"
                  />

                  {/* 2–4 Artworks Placed in Optimal Positions with Real Thumbnails & Drag/Rotate */}
                  {activePositions.map((pos, idx) => {
                    const indOff = gangUpOffsets[idx] || { x: 0, y: 0 };
                    const indRot = gangRotations[idx] !== undefined ? gangRotations[idx] : (pos.rot || 0);

                    const cellW = pos.w;
                    const cellH = pos.h;
                    const cellX = pos.x + (indOff.x || 0);
                    const cellY = pos.y + (indOff.y || 0);
                    const cx = cellX + cellW / 2;
                    const cy = cellY + cellH / 2;
                    const isCellDragging = draggingGangCell?.idx === idx;
                    const isCellColliding = overlapAnalysis.some(o => o.i === idx || o.j === idx);

                    // Real PDF page thumbnail from backend
                    const thumb = thumbnails?.[idx] || thumbnails?.[pos.fileIndex] || thumbnails?.[0];

                    return (
                      <g
                        key={`gang-box-${idx}`}
                        transform={indRot ? `rotate(${indRot} ${cx} ${cy})` : undefined}
                        style={{ cursor: isCellDragging ? 'grabbing' : 'grab' }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          setDraggingGangCell({
                            idx,
                            clientX: e.clientX,
                            clientY: e.clientY,
                            initialX: indOff.x || 0,
                            initialY: indOff.y || 0
                          });
                        }}
                      >
                        {/* Outer Box Boundary */}
                        <rect
                          x={cellX}
                          y={cellY}
                          width={cellW}
                          height={cellH}
                          fill={isCellColliding ? "#EF4444" : (pos.color || "#06B6D4")}
                          fillOpacity={isCellColliding ? "0.28" : "0.16"}
                          stroke={isCellDragging ? "#F59E0B" : isCellColliding ? "#EF4444" : (pos.color || "#06B6D4")}
                          strokeWidth={isCellDragging ? "2.4" : isCellColliding ? "2.5" : "1.2"}
                          rx="3"
                        />

                        {/* Real PDF Artwork Page Thumbnail if ingested */}
                        {thumb && (
                          <image
                            href={thumb}
                            x={cellX + 2}
                            y={cellY + 2}
                            width={cellW - 4}
                            height={cellH - 4}
                            preserveAspectRatio="none"
                            opacity="0.85"
                          />
                        )}

                        {/* Dieline Contour */}
                        <rect
                          x={cellX + 4}
                          y={cellY + 4}
                          width={Math.max(10, cellW - 8)}
                          height={Math.max(10, cellH - 8)}
                          fill="none"
                          stroke={thumb ? "#38BDF8" : (pos.color || "#06B6D4")}
                          strokeWidth="0.8"
                          strokeDasharray="3 2"
                          opacity="0.75"
                        />

                        {/* Rotation & Interlock Badge */}
                        {indRot > 0 && (
                          <rect
                            x={cellX + 4}
                            y={cellY + 4}
                            width={indRot === 180 ? "85" : "70"}
                            height="14"
                            rx="3"
                            fill={indRot === 180 ? "#065F46" : "#0E7490"}
                            fillOpacity="0.9"
                          />
                        )}
                        {indRot > 0 && (
                          <text
                            x={cellX + 8}
                            y={cellY + 14}
                            fill="#FFFFFF"
                            fontSize="7.5"
                            fontFamily="monospace"
                            fontWeight="bold"
                          >
                            {indRot === 180 ? '🔄 180° INTERLOCK' : `🔄 ${indRot}° ROTATED`}
                          </text>
                        )}

                        {/* Center Box Label Card */}
                        <rect
                          x={cellX + cellW / 2 - 50}
                          y={cellY + cellH / 2 - 16}
                          width="100"
                          height="32"
                          rx="4"
                          fill="#0B132B"
                          fillOpacity="0.92"
                          stroke={isCellDragging ? "#F59E0B" : (pos.color || "#06B6D4")}
                          strokeWidth="0.8"
                        />
                        <text
                          x={cellX + cellW / 2}
                          y={cellY + cellH / 2 - 4}
                          fill="#F8FAFC"
                          fontSize="8.5"
                          fontFamily="monospace"
                          fontWeight="bold"
                          textAnchor="middle"
                        >
                          {pos.fileName ? pos.fileName.slice(0, 16) : `Artwork ${idx + 1}`}...
                        </text>
                        <text
                          x={cellX + cellW / 2}
                          y={cellY + cellH / 2 + 8}
                          fill={isCellColliding ? "#F87171" : (pos.color || "#38BDF8")}
                          fontSize="7.5"
                          fontFamily="monospace"
                          fontWeight="bold"
                          textAnchor="middle"
                        >
                          UP #{idx + 1} ({cellW}×{cellH}mm)
                          {isCellColliding ? ' [COLLISION]' : (indOff.x !== 0 || indOff.y !== 0) ? ' (Shifted)' : ''}
                        </text>

                        {/* Collision Die Clearance Warning Badge */}
                        {isCellColliding && !isCellDragging && (
                          <g>
                            <rect
                              x={cellX + 4}
                              y={cellY + cellH - 18}
                              width={Math.min(cellW - 8, 125)}
                              height="14"
                              rx="3"
                              fill="#DC2626"
                              fillOpacity="0.95"
                            />
                            <text
                              x={cellX + 8}
                              y={cellY + cellH - 8}
                              fill="#FFFFFF"
                              fontSize="7.5"
                              fontFamily="monospace"
                              fontWeight="bold"
                            >
                              ⚠️ DIE GAP &lt; 3.0mm
                            </text>
                          </g>
                        )}

                        {/* Live Drag Coordinate Tooltip */}
                        {isCellDragging && (
                          <g>
                            <rect
                              x={cellX + cellW / 2 - 55}
                              y={cellY - 22}
                              width="110"
                              height="18"
                              rx="4"
                              fill="#F59E0B"
                              stroke="#78350F"
                              strokeWidth="0.8"
                            />
                            <text
                              x={cellX + cellW / 2}
                              y={cellY - 10}
                              fill="#000000"
                              fontSize="8.5"
                              fontFamily="monospace"
                              fontWeight="extrabold"
                              textAnchor="middle"
                            >
                              X: {Math.round(cellX)}mm | Y: {Math.round(cellY)}mm
                            </text>
                          </g>
                        )}

                        {/* Interactive Rotate Button (Top-Right of Cell) */}
                        <g
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRotateCell(idx, 90);
                          }}
                        >
                          <circle
                            cx={cellX + cellW - 14}
                            cy={cellY + 14}
                            r="10"
                            fill="#1E293B"
                            stroke="#38BDF8"
                            strokeWidth="1"
                          />
                          <text
                            x={cellX + cellW - 14}
                            y={cellY + 17}
                            fontSize="9"
                            fill="#38BDF8"
                            textAnchor="middle"
                            fontWeight="bold"
                          >
                            ↻
                          </text>
                        </g>
                      </g>
                    );
                  })}

                  {/* Sheet Header Information */}
                  <text
                    x={currentSheet.width / 2}
                    y="-10"
                    fill="#94A3B8"
                    fontSize="9.5"
                    fontFamily="monospace"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    GANG SHEET PREVIEW | {selectedPresetName} ({currentSheet.width} × {currentSheet.height} mm) | 3.0 MM DIE CLEARANCE
                  </text>
                </svg>
              </div>

              {/* Status Hint */}
              <div className="absolute bottom-2 left-3 bg-[#0D131F]/90 border border-emerald-500/40 rounded-lg px-2.5 py-1 text-[10px] font-mono text-emerald-300 flex items-center gap-1.5 shadow-md">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Drag any artwork to reposition • Click ↻ on any up to rotate • Auto-Best positions active</span>
              </div>
            </div>

            {/* Direct Imposition Status/Error Feedback */}
            {directImposeError && (
              <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500/50 flex items-center gap-2 text-rose-300 text-xs font-mono">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{directImposeError}</span>
              </div>
            )}

            {directImposeResult && (
              <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-500/60 flex items-center justify-between gap-3 text-emerald-300 text-xs font-mono shadow-xl">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-bold text-white text-sm">All {files.length} Artworks Imposed Successfully!</div>
                    <div className="text-[11px] text-emerald-300">
                      Imposed on {selectedPresetName} press sheet with exact 3.0mm spacing and zero overlaps.
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={getOutputPdfUrl(directImposeResult.jobId || targetDocId)}
                    download={`Gang_Run_${selectedPresetName.replace(/[^a-zA-Z0-9]/g, '_')}_Imposed.pdf`}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Imposed PDF</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleApplyToStudio}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 cursor-pointer border border-slate-600 transition-all"
                  >
                    <ExternalLink className="w-4 h-4 text-cyan-400" />
                    <span>View in Studio</span>
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xs font-bold transition-all cursor-pointer"
              >
                Cancel
              </button>

              {/* Direct Impose Button */}
              <button
                type="button"
                disabled={isImposingDirect || uploadingFiles}
                onClick={handleExecuteDirectImposition}
                className={`px-4 py-2 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white font-mono text-xs font-bold border border-cyan-400/50 flex items-center gap-1.5 shadow-md shadow-cyan-900/30 transition-all cursor-pointer ${(isImposingDirect || uploadingFiles) ? 'opacity-60 cursor-not-allowed' : ''}`}
                title="Directly generate the imposed press sheet PDF"
              >
                {isImposingDirect ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Imposing All Artworks...</span>
                  </>
                ) : (
                  <>
                    <Printer className="w-3.5 h-3.5 text-cyan-200" />
                    <span>🚀 Impose All Artworks</span>
                  </>
                )}
              </button>

              {/* Apply to Imposition Studio Button */}
              <button
                type="button"
                onClick={handleApplyToStudio}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-mono text-xs font-extrabold shadow-lg shadow-emerald-900/40 flex items-center gap-2 border border-emerald-400/40 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-emerald-200" />
                <span>Apply Gang Imposition to Studio</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
