/**
 * Pure-JS QR Code matrix generator (Byte mode, ECC Level M)
 * Produces an accurate, scannable square boolean matrix for UPI URIs and short strings.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

const gfMul = (a, b) => {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
};

const polyMul = (p, q) => {
  const res = new Uint8Array(p.length + q.length - 1);
  for (let i = 0; i < p.length; i += 1) {
    for (let j = 0; j < q.length; j += 1) {
      res[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return res;
};

const rsGeneratorPoly = (degree) => {
  let g = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    g = polyMul(g, new Uint8Array([1, GF_EXP[i]]));
  }
  return g;
};

const rsComputeEcc = (data, eccLen) => {
  const gen = rsGeneratorPoly(eccLen);
  const res = new Uint8Array(data.length + eccLen);
  res.set(data, 0);
  for (let i = 0; i < data.length; i += 1) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
};

// Version table for ECC Level M: [totalDataCodewords, eccPerBlock, numBlocksGroup1, dataPerBlockGroup1, numBlocksGroup2, dataPerBlockGroup2, alignCenters]
const VERSION_M = {
  2: { dataCw: 28, eccPerBlock: 16, blocks: [[1, 28]], align: [6, 18] },
  3: { dataCw: 44, eccPerBlock: 26, blocks: [[1, 44]], align: [6, 22] },
  4: { dataCw: 64, eccPerBlock: 18, blocks: [[2, 32]], align: [6, 26] },
  5: { dataCw: 86, eccPerBlock: 24, blocks: [[2, 43]], align: [6, 30] },
  6: { dataCw: 108, eccPerBlock: 16, blocks: [[4, 27]], align: [6, 34] },
  7: { dataCw: 124, eccPerBlock: 18, blocks: [[4, 31]], align: [6, 22, 38] },
  8: { dataCw: 154, eccPerBlock: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
};

const selectVersion = (byteLen) => {
  for (const ver of [2, 3, 4, 5, 6, 7, 8]) {
    // Byte mode header: 4 bits mode + 8 bits length = 12 bits
    const capacityBytes = VERSION_M[ver].dataCw - 2;
    if (byteLen <= capacityBytes) return ver;
  }
  return 8;
};

const encodeDataCodewords = (bytes, version) => {
  const { dataCw } = VERSION_M[version];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  };

  const maxBytes = dataCw - 2;
  const payload = bytes.slice(0, maxBytes);

  // Mode: Byte (0100), Count: 8 bits
  pushBits(0b0100, 4);
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);

  const totalBits = dataCw * 8;
  const terminatorLen = Math.min(4, totalBits - bits.length);
  pushBits(0, terminatorLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j += 1) val = (val << 1) | bits[i + j];
    codewords.push(val);
  }

  let padToggle = 0;
  while (codewords.length < dataCw) {
    codewords.push(padToggle % 2 === 0 ? 0xec : 0x11);
    padToggle += 1;
  }

  return new Uint8Array(codewords);
};

const interleaveBlocks = (codewords, version) => {
  const spec = VERSION_M[version];
  const dataBlocks = [];
  const eccBlocks = [];
  let offset = 0;

  for (const [count, blockLen] of spec.blocks) {
    for (let b = 0; b < count; b += 1) {
      const slice = codewords.slice(offset, offset + blockLen);
      offset += blockLen;
      dataBlocks.push(slice);
      eccBlocks.push(rsComputeEcc(slice, spec.eccPerBlock));
    }
  }

  const result = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const blk of dataBlocks) {
      if (i < blk.length) result.push(blk[i]);
    }
  }
  for (let i = 0; i < spec.eccPerBlock; i += 1) {
    for (const blk of eccBlocks) {
      if (i < blk.length) result.push(blk[i]);
    }
  }

  const finalBits = [];
  for (const byte of result) {
    for (let b = 7; b >= 0; b -= 1) {
      finalBits.push((byte >> b) & 1);
    }
  }
  return finalBits;
};

// Format strings for ECC Level M (00) + Mask 0..7, pre-encoded BCH(15,5) ^ 0x5412
const FORMAT_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
];

const MASK_FNS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

const drawFunctionPatterns = (size, version) => {
  const grid = Array.from({ length: size }, () => Array(size).fill(null));
  const reserved = Array.from({ length: size }, () => Array(size).fill(false));

  const setFixed = (r, c, val) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = Boolean(val);
      reserved[r][c] = true;
    }
  };

  const drawFinder = (top, left) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        if (dr === -1 || dr === 7 || dc === -1 || dc === 7) {
          setFixed(r, c, false);
        } else {
          const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFixed(r, c, isBorder || isCenter);
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  const centers = VERSION_M[version].align;
  for (const cr of centers) {
    for (const cc of centers) {
      if (reserved[cr][cc]) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const isBorder = Math.abs(dr) === 2 || Math.abs(dc) === 2;
          const isCenter = dr === 0 && dc === 0;
          setFixed(cr + dr, cc + dc, isBorder || isCenter);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    if (!reserved[6][i]) setFixed(6, i, i % 2 === 0);
    if (!reserved[i][6]) setFixed(i, 6, i % 2 === 0);
  }

  // Dark module & reserve format info areas
  setFixed(4 * version + 9, 8, true);
  for (let i = 0; i < 9; i += 1) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = size - 8; i < size; i += 1) {
    reserved[8][i] = true;
    reserved[i][8] = true;
  }

  // Reserve version info if version >= 7
  if (version >= 7) {
    for (let i = 0; i < 6; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        reserved[i][size - 11 + j] = true;
        reserved[size - 11 + j][i] = true;
      }
    }
  }

  return { grid, reserved };
};

const VERSION_INFO = {
  7: 0x07c94,
  8: 0x085bc,
};

const placeVersionInfo = (grid, size, version) => {
  if (version < 7 || !VERSION_INFO[version]) return;
  const info = VERSION_INFO[version];
  for (let i = 0; i < 18; i += 1) {
    const bit = ((info >> i) & 1) === 1;
    const r = Math.floor(i / 3);
    const c = size - 11 + (i % 3);
    grid[r][c] = bit;
    grid[c][r] = bit;
  }
};

const placeFormatInfo = (grid, size, maskId) => {
  const fmt = FORMAT_M[maskId];
  for (let i = 0; i < 15; i += 1) {
    const bit = ((fmt >> i) & 1) === 1;
    if (i < 6) grid[i][8] = bit;
    else if (i < 8) grid[i + 1][8] = bit;
    else grid[size - 15 + i][8] = bit;

    if (i < 8) grid[8][size - 1 - i] = bit;
    else if (i < 9) grid[8][15 - i] = bit;
    else grid[8][15 - i - 1] = bit;
  }
};

const computePenalty = (grid, size) => {
  let score = 0;
  // Rule 1: adjacent same-color modules
  for (let r = 0; r < size; r += 1) {
    let rowRun = 1;
    let colRun = 1;
    for (let c = 1; c < size; c += 1) {
      if (grid[r][c] === grid[r][c - 1]) rowRun += 1;
      else {
        if (rowRun >= 5) score += rowRun - 2;
        rowRun = 1;
      }
      if (grid[c][r] === grid[c - 1][r]) colRun += 1;
      else {
        if (colRun >= 5) score += colRun - 2;
        colRun = 1;
      }
    }
    if (rowRun >= 5) score += rowRun - 2;
    if (colRun >= 5) score += colRun - 2;
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = grid[r][c];
      if (grid[r][c + 1] === v && grid[r + 1][c] === v && grid[r + 1][c + 1] === v) {
        score += 3;
      }
    }
  }
  return score;
};

export const generateQrMatrix = (text) => {
  const bytes = Array.from(new TextEncoder().encode(String(text || '')));
  const version = selectVersion(bytes.length);
  const size = version * 4 + 17;

  const dataCw = encodeDataCodewords(bytes, version);
  const dataBits = interleaveBlocks(dataCw, version);

  let bestGrid = null;
  let bestScore = Infinity;

  for (let maskId = 0; maskId < 8; maskId += 1) {
    const { grid, reserved } = drawFunctionPatterns(size, version);
    const maskFn = MASK_FNS[maskId];

    let bitIdx = 0;
    let goingUp = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col -= 1;
      for (let i = 0; i < size; i += 1) {
        const r = goingUp ? size - 1 - i : i;
        for (const c of [col, col - 1]) {
          if (!reserved[r][c]) {
            const bit = bitIdx < dataBits.length ? dataBits[bitIdx] === 1 : false;
            bitIdx += 1;
            grid[r][c] = maskFn(r, c) ? !bit : bit;
          }
        }
      }
      goingUp = !goingUp;
    }

    placeFormatInfo(grid, size, maskId);
    placeVersionInfo(grid, size, version);

    const penalty = computePenalty(grid, size);
    if (penalty < bestScore) {
      bestScore = penalty;
      bestGrid = grid;
    }
  }

  return bestGrid;
};
