import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    pdfWorker || `https://unpkg.com/pdfjs-dist@${pdfjsLib.version || '4.10.38'}/build/pdf.worker.min.mjs`;
}

/**
 * Computes the exact 2D silhouette-nesting interlock (180° alternating row) for any
 * carton PDF (including hollow white dielines with thin 0.25pt strokes and outer border frames)
 * so that protruding tuck flaps nest into opposing empty valleys with `gapMM` clearance.
 */
export async function computeExactShapeInterlock({
  pdfSource,
  trimMM = { left: 0, top: 0, right: 0, bottom: 0 },
  pageRotation = 0,
  gapMM = 2.0
}) {
  if (!pdfSource) return null;

  let docParams;
  if (typeof pdfSource === 'string') {
    try {
      const resp = await fetch(pdfSource);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const buffer = await resp.arrayBuffer();
      docParams = { data: new Uint8Array(buffer) };
    } catch {
      docParams = { url: pdfSource, disableRange: true, disableStream: true };
    }
  } else if (pdfSource instanceof File || pdfSource instanceof Blob) {
    docParams = { data: new Uint8Array(await pdfSource.arrayBuffer()) };
  } else {
    docParams = pdfSource;
  }

  const loadingTask = pdfjsLib.getDocument(docParams);
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(1);

  // Render at 2 px = 1 mm so thin 0.25pt/0.5pt CAD dieline strokes are never lost to anti-aliasing
  const pxPerMM = 2;
  const mmPerPt = 25.4 / 72;
  const viewport = page.getViewport({ scale: mmPerPt * pxPerMM });
  const fullW = Math.max(20, Math.round(viewport.width));
  const fullH = Math.max(20, Math.round(viewport.height));

  const canvas = document.createElement('canvas');
  canvas.width = fullW;
  canvas.height = fullH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, fullW, fullH);

  await page.render({ canvasContext: ctx, viewport }).promise;
  const imgData = ctx.getImageData(0, 0, fullW, fullH).data;

  // Crop to trimmed artwork bounds (in 2px/mm coordinates)
  const x0 = Math.max(0, Math.min(fullW - 20, Math.round((trimMM.left || 0) * pxPerMM)));
  const y0 = Math.max(0, Math.min(fullH - 20, Math.round((trimMM.top || 0) * pxPerMM)));
  const x1 = Math.max(x0 + 20, Math.min(fullW, fullW - Math.round((trimMM.right || 0) * pxPerMM)));
  const y1 = Math.max(y0 + 20, Math.min(fullH, fullH - Math.round((trimMM.bottom || 0) * pxPerMM)));

  const cropW = x1 - x0;
  const cropH = y1 - y0;
  const isRot90 = pageRotation === 90 || pageRotation === 270;
  const W = isRot90 ? cropH : cropW;
  const H = isRot90 ? cropW : cropH;

  // 1. Build raw stroke/artwork mask (generous threshold 248 catches anti-aliased 0.25pt strokes)
  const raw = new Uint8Array(W * H);
  for (let cy = 0; cy < cropH; cy++) {
    for (let cx = 0; cx < cropW; cx++) {
      const srcIdx = ((y0 + cy) * fullW + (x0 + cx)) * 4;
      const r = imgData[srcIdx];
      const g = imgData[srcIdx + 1];
      const b = imgData[srcIdx + 2];
      const a = imgData[srcIdx + 3];
      if (a > 15 && (r < 248 || g < 248 || b < 248)) {
        let tx = cx;
        let ty = cy;
        if (pageRotation === 90) {
          tx = cropH - 1 - cy;
          ty = cx;
        } else if (pageRotation === 270) {
          tx = cy;
          ty = cropW - 1 - cx;
        } else if (pageRotation === 180) {
          tx = cropW - 1 - cx;
          ty = cropH - 1 - cy;
        }
        raw[ty * W + tx] = 1;
      }
    }
  }

  // 2. Strip outer perimeter CAD frame lines (thin lines spanning >80% near top/bottom/left/right edges)
  const bandY = Math.min(30, Math.floor(H * 0.06));
  const bandX = Math.min(30, Math.floor(W * 0.06));
  for (let y = 0; y < H; y++) {
    if (y < bandY || y >= H - bandY) {
      let cnt = 0;
      for (let x = 0; x < W; x++) if (raw[y * W + x]) cnt++;
      if (cnt > W * 0.80) {
        for (let x = 0; x < W; x++) raw[y * W + x] = 0;
      }
    }
  }
  for (let x = 0; x < W; x++) {
    if (x < bandX || x >= W - bandX) {
      let cnt = 0;
      for (let y = 0; y < H; y++) if (raw[y * W + x]) cnt++;
      if (cnt > H * 0.80) {
        for (let y = 0; y < H; y++) raw[y * W + x] = 0;
      }
    }
  }

  // 3. Build per-row solid silhouette intervals [rowLeft[y], rowRight[y]]
  //    Keep ANY pixel on row y that is either part of a horizontal segment (>= 4px)
  //    OR part of a vertical/diagonal stroke (present on at least one neighbor row y±1..y±2 within ±2px).
  //    This preserves 1px vertical walls of hollow cartons while ignoring isolated 1px specks!
  const rowLeft = new Int32Array(H).fill(-1);
  const rowRight = new Int32Array(H).fill(-1);

  const hasVerticalSupport = (x, y) => {
    for (let dy = -2; dy <= 2; dy++) {
      if (dy === 0) continue;
      const ny = y + dy;
      if (ny < 0 || ny >= H) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        if (nx >= 0 && nx < W && raw[ny * W + nx]) return true;
      }
    }
    return false;
  };

  for (let y = 0; y < H; y++) {
    let firstX = -1;
    let lastX = -1;
    let run = 0;
    for (let x = 0; x < W; x++) {
      if (raw[y * W + x]) {
        run++;
        if (run >= 4 || hasVerticalSupport(x, y)) {
          if (firstX === -1) firstX = x;
          lastX = x;
        }
      } else {
        run = 0;
      }
    }
    if (firstX !== -1 && lastX >= firstX) {
      rowLeft[y] = firstX;
      rowRight[y] = lastX;
    }
  }

  // Tight bounds of the silhouette
  let sMinX = W, sMaxX = -1, sMinY = H, sMaxY = -1;
  for (let y = 0; y < H; y++) {
    if (rowLeft[y] !== -1) {
      if (rowLeft[y] < sMinX) sMinX = rowLeft[y];
      if (rowRight[y] > sMaxX) sMaxX = rowRight[y];
      if (y < sMinY) sMinY = y;
      if (y > sMaxY) sMaxY = y;
    }
  }

  if (sMaxX <= sMinX || sMaxY <= sMinY) {
    return {
      gutterY_MM: gapMM,
      shiftX_MM: 0,
      interlockType: 'DIRECT',
      savedPerRowMM: 0,
      extraTrim: { leftMM: 0, rightMM: 0, topMM: 0, bottomMM: 0 },
      widthMM: Math.round(W / pxPerMM),
      heightMM: Math.round(H / pxPerMM)
    };
  }

  const sW = sMaxX - sMinX + 1;
  const sH = sMaxY - sMinY + 1;
  const extraTrim = {
    leftMM: Math.round((sMinX / pxPerMM) * 10) / 10,
    rightMM: Math.round((Math.max(0, (W - 1) - sMaxX) / pxPerMM) * 10) / 10,
    topMM: Math.round((sMinY / pxPerMM) * 10) / 10,
    bottomMM: Math.round((Math.max(0, (H - 1) - sMaxY) / pxPerMM) * 10) / 10
  };

  // Normalized row intervals A_left[y], A_right[y] in [0..sW-1, 0..sH-1]
  const aLeft = new Int32Array(sH).fill(-1);
  const aRight = new Int32Array(sH).fill(-1);
  for (let y = 0; y < sH; y++) {
    const sy = sMinY + y;
    if (rowLeft[sy] !== -1) {
      aLeft[y] = rowLeft[sy] - sMinX;
      aRight[y] = rowRight[sy] - sMinX;
    }
  }

  // 180° rotated silhouette B (flipped in both X and Y)
  const bLeft = new Int32Array(sH).fill(-1);
  const bRight = new Int32Array(sH).fill(-1);
  for (let y = 0; y < sH; y++) {
    const srcY = sH - 1 - y;
    if (aLeft[srcY] !== -1) {
      bLeft[y] = (sW - 1) - aRight[srcY];
      bRight[y] = (sW - 1) - aLeft[srcY];
    }
  }

  const pad = Math.max(0, Math.ceil(gapMM * pxPerMM));

  // Fast exact 1D-interval overlap check per row (checks vertical clearance `pad` too!)
  const findMinDyForShift = (shiftX, capDy) => {
    const minDy = Math.max(10, Math.floor(sH * 0.40));
    const maxDy = Math.min(capDy, sH + pad);

    for (let dy = minDy; dy <= maxDy; dy++) {
      let collides = false;
      for (let by = 0; by < sH; by++) {
        if (bLeft[by] === -1) continue;
        const bl = bLeft[by] + shiftX;
        const br = bRight[by] + shiftX;

        const ayMin = Math.max(0, by + dy - pad);
        const ayMax = Math.min(sH - 1, by + dy + pad);
        for (let ay = ayMin; ay <= ayMax; ay++) {
          if (aLeft[ay] === -1) continue;
          if (br > aLeft[ay] - pad && bl < aRight[ay] + pad) {
            collides = true;
            break;
          }
        }
        if (collides) break;
      }
      if (!collides) return dy;
    }
    return sH + pad;
  };

  // 4. Test DIRECT interlock first (shiftX = 0)
  const directDy = findMinDyForShift(0, sH + pad);
  const savedDirectMM = Math.max(0, ((sH + pad) - directDy) / pxPerMM);

  let bestDy = directDy;
  let bestShiftX = 0;

  // 5. Test SHUFFLED interlock (shiftX != 0)
  const maxShift = Math.floor(sW * 0.45);
  let bestShuffledDy = directDy;
  let bestShuffledShiftX = 0;

  for (let s = 4 * pxPerMM; s <= maxShift; s += 4 * pxPerMM) {
    for (const shiftX of [s, -s]) {
      const dy = findMinDyForShift(shiftX, bestShuffledDy);
      if (dy < bestShuffledDy) {
        bestShuffledDy = dy;
        bestShuffledShiftX = shiftX;
      }
    }
  }

  const savedShuffledMM = Math.max(0, ((sH + pad) - bestShuffledDy) / pxPerMM);
  if (savedDirectMM < 8 && savedShuffledMM >= savedDirectMM + 8) {
    bestDy = bestShuffledDy;
    bestShiftX = bestShuffledShiftX;
  }

  const gutterY_MM = Math.round(((bestDy - sH) / pxPerMM) * 10) / 10;
  const shiftX_MM = Math.round((bestShiftX / pxPerMM) * 10) / 10;
  const savedPerRowMM = Math.max(0, Math.round((((sH + pad) - bestDy) / pxPerMM) * 10) / 10);

  return {
    gutterY_MM,
    shiftX_MM,
    interlockType: shiftX_MM === 0 ? 'DIRECT' : 'SHUFFLED',
    savedPerRowMM,
    extraTrim,
    widthMM: Math.round((sW / pxPerMM) * 10) / 10,
    heightMM: Math.round((sH / pxPerMM) * 10) / 10
  };
}
