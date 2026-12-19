/**
 * A QR code of a short text, as a square of dark and light modules (ISO/IEC 18004, byte mode,
 * error correction level M, versions 1 to 20). Written here so the seed of an authenticator never
 * passes through a third-party package: the address of the seed goes in, a grid comes out.
 */

const MIN_VERSION = 1;
const MAX_VERSION = 20;
const ECC_CODEWORDS_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
const ERROR_CORRECTION_BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
const BYTE_MODE_INDICATOR = 0b0100;
const FORMAT_BITS_OF_LEVEL_M = 0;
const PENALTY_RUN = 3;
const PENALTY_BLOCK = 3;
const PENALTY_FINDER = 40;
const PENALTY_BALANCE = 10;

const MASKS = [
  (column, row) => (column + row) % 2 === 0,
  (column, row) => row % 2 === 0,
  (column) => column % 3 === 0,
  (column, row) => (column + row) % 3 === 0,
  (column, row) => (Math.floor(column / 3) + Math.floor(row / 2)) % 2 === 0,
  (column, row) => ((column * row) % 2) + ((column * row) % 3) === 0,
  (column, row) => (((column * row) % 2) + ((column * row) % 3)) % 2 === 0,
  (column, row) => (((column + row) % 2) + ((column * row) % 3)) % 2 === 0,
];

const bitOf = (value, index) => ((value >>> index) & 1) !== 0;
const sizeOf = (version) => version * 4 + 17;

function rawModulesOf(version) {
  const alignments = version >= 2 ? Math.floor(version / 7) + 2 : 0;
  const base = (16 * version + 128) * version + 64;
  const withoutAlignments = version >= 2 ? base - ((25 * alignments - 10) * alignments - 55) : base;

  return version >= 7 ? withoutAlignments - 36 : withoutAlignments;
}

const dataCodewordsOf = (version) =>
  Math.floor(rawModulesOf(version) / 8) - ECC_CODEWORDS_PER_BLOCK[version] * ERROR_CORRECTION_BLOCKS[version];

const countBitsOf = (version) => (version <= 9 ? 8 : 16);

function multiply(left, right) {
  let product = 0;

  for (let index = 7; index >= 0; index -= 1) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    product ^= ((right >>> index) & 1) * left;
  }

  return product;
}

function divisorOf(degree) {
  const divisor = new Array(degree).fill(0);
  let root = 1;

  divisor[degree - 1] = 1;

  for (let round = 0; round < degree; round += 1) {
    for (let index = 0; index < degree; index += 1) {
      divisor[index] = multiply(divisor[index], root);

      if (index + 1 < degree) {
        divisor[index] ^= divisor[index + 1];
      }
    }

    root = multiply(root, 0x02);
  }

  return divisor;
}

function remainderOf(data, divisor) {
  const remainder = new Array(divisor.length).fill(0);

  data.forEach((byte) => {
    const factor = byte ^ remainder.shift();

    remainder.push(0);
    divisor.forEach((coefficient, index) => {
      remainder[index] ^= multiply(coefficient, factor);
    });
  });

  return remainder;
}

/** The smallest version whose data codewords hold the bytes, or 0 when none of the supported ones does. */
function versionFor(byteCount) {
  for (let version = MIN_VERSION; version <= MAX_VERSION; version += 1) {
    const neededBits = 4 + countBitsOf(version) + byteCount * 8;

    if (neededBits <= dataCodewordsOf(version) * 8) {
      return version;
    }
  }

  return 0;
}

function dataCodewordsFor(bytes, version) {
  const capacityBits = dataCodewordsOf(version) * 8;
  const bits = [];
  const append = (value, length) => {
    for (let index = length - 1; index >= 0; index -= 1) {
      bits.push((value >>> index) & 1);
    }
  };

  append(BYTE_MODE_INDICATOR, 4);
  append(bytes.length, countBitsOf(version));
  bytes.forEach((byte) => append(byte, 8));
  append(0, Math.min(4, capacityBits - bits.length));
  append(0, (8 - (bits.length % 8)) % 8);

  for (let pad = 0xec; bits.length < capacityBits; pad ^= 0xec ^ 0x11) {
    append(pad, 8);
  }

  const codewords = new Array(bits.length / 8).fill(0);

  bits.forEach((bit, index) => {
    codewords[index >>> 3] |= bit << (7 - (index & 7));
  });

  return codewords;
}

function withErrorCorrection(data, version) {
  const blockCount = ERROR_CORRECTION_BLOCKS[version];
  const eccLength = ECC_CODEWORDS_PER_BLOCK[version];
  const rawCodewords = Math.floor(rawModulesOf(version) / 8);
  const shortBlocks = blockCount - (rawCodewords % blockCount);
  const shortBlockLength = Math.floor(rawCodewords / blockCount);
  const divisor = divisorOf(eccLength);
  const blocks = [];
  let offset = 0;

  for (let index = 0; index < blockCount; index += 1) {
    const dataLength = shortBlockLength - eccLength + (index < shortBlocks ? 0 : 1);
    const blockData = data.slice(offset, offset + dataLength);
    const ecc = remainderOf(blockData, divisor);

    offset += dataLength;
    blocks.push(index < shortBlocks ? [...blockData, null, ...ecc] : [...blockData, ...ecc]);
  }

  const interleaved = [];

  for (let position = 0; position < blocks[0].length; position += 1) {
    blocks.forEach((block) => {
      if (block[position] !== null) {
        interleaved.push(block[position]);
      }
    });
  }

  return interleaved;
}

function alignmentPositionsOf(version) {
  if (version === 1) {
    return [];
  }

  const size = sizeOf(version);
  const count = Math.floor(version / 7) + 2;
  const step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const positions = [6];

  for (let position = size - 7; positions.length < count; position -= step) {
    positions.splice(1, 0, position);
  }

  return positions;
}

function buildGrid(version) {
  const size = sizeOf(version);
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const reserved = Array.from({ length: size }, () => new Array(size).fill(false));
  const setFunction = (column, row, isDark) => {
    if (column < 0 || column >= size || row < 0 || row >= size) {
      return;
    }

    modules[row][column] = isDark;
    reserved[row][column] = true;
  };

  return { size, modules, reserved, setFunction };
}

function drawFinder({ setFunction }, centerColumn, centerRow) {
  for (let rowOffset = -4; rowOffset <= 4; rowOffset += 1) {
    for (let columnOffset = -4; columnOffset <= 4; columnOffset += 1) {
      const distance = Math.max(Math.abs(columnOffset), Math.abs(rowOffset));

      setFunction(centerColumn + columnOffset, centerRow + rowOffset, distance !== 2 && distance !== 4);
    }
  }
}

function drawAlignment({ setFunction }, centerColumn, centerRow) {
  for (let rowOffset = -2; rowOffset <= 2; rowOffset += 1) {
    for (let columnOffset = -2; columnOffset <= 2; columnOffset += 1) {
      setFunction(
        centerColumn + columnOffset,
        centerRow + rowOffset,
        Math.max(Math.abs(columnOffset), Math.abs(rowOffset)) !== 1,
      );
    }
  }
}

function drawFormat({ size, setFunction }, mask) {
  const data = (FORMAT_BITS_OF_LEVEL_M << 3) | mask;
  let remainder = data;

  for (let round = 0; round < 10; round += 1) {
    remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
  }

  const bits = ((data << 10) | remainder) ^ 0x5412;

  for (let index = 0; index <= 5; index += 1) {
    setFunction(8, index, bitOf(bits, index));
  }

  setFunction(8, 7, bitOf(bits, 6));
  setFunction(8, 8, bitOf(bits, 7));
  setFunction(7, 8, bitOf(bits, 8));

  for (let index = 9; index < 15; index += 1) {
    setFunction(14 - index, 8, bitOf(bits, index));
  }

  for (let index = 0; index < 8; index += 1) {
    setFunction(size - 1 - index, 8, bitOf(bits, index));
  }

  for (let index = 8; index < 15; index += 1) {
    setFunction(8, size - 15 + index, bitOf(bits, index));
  }

  setFunction(8, size - 8, true);
}

function drawVersion({ size, setFunction }, version) {
  if (version < 7) {
    return;
  }

  let remainder = version;

  for (let round = 0; round < 12; round += 1) {
    remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
  }

  const bits = (version << 12) | remainder;

  for (let index = 0; index < 18; index += 1) {
    const near = size - 11 + (index % 3);
    const far = Math.floor(index / 3);

    setFunction(near, far, bitOf(bits, index));
    setFunction(far, near, bitOf(bits, index));
  }
}

function drawFunctionPatterns(grid, version) {
  const { size, setFunction } = grid;

  for (let index = 0; index < size; index += 1) {
    setFunction(6, index, index % 2 === 0);
    setFunction(index, 6, index % 2 === 0);
  }

  drawFinder(grid, 3, 3);
  drawFinder(grid, size - 4, 3);
  drawFinder(grid, 3, size - 4);

  const positions = alignmentPositionsOf(version);
  const last = positions.length - 1;

  positions.forEach((row, rowIndex) => {
    positions.forEach((column, columnIndex) => {
      const isFinderCorner =
        (rowIndex === 0 && columnIndex === 0) ||
        (rowIndex === 0 && columnIndex === last) ||
        (rowIndex === last && columnIndex === 0);

      if (!isFinderCorner) {
        drawAlignment(grid, column, row);
      }
    });
  });

  drawFormat(grid, 0);
  drawVersion(grid, version);
}

function drawCodewords({ size, modules, reserved }, codewords) {
  let bitIndex = 0;

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) {
      right = 5;
    }

    for (let step = 0; step < size; step += 1) {
      for (let side = 0; side < 2; side += 1) {
        const column = right - side;
        const isUpward = ((right + 1) & 2) === 0;
        const row = isUpward ? size - 1 - step : step;

        if (!reserved[row][column] && bitIndex < codewords.length * 8) {
          modules[row][column] = bitOf(codewords[bitIndex >>> 3], 7 - (bitIndex & 7));
          bitIndex += 1;
        }
      }
    }
  }
}

function applyMask({ size, modules, reserved }, mask) {
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (!reserved[row][column] && MASKS[mask](column, row)) {
        modules[row][column] = !modules[row][column];
      }
    }
  }
}

function addRun(length, history, size) {
  history.pop();
  history.unshift(history[0] === 0 ? length + size : length);
}

function finderPatternsIn(history) {
  const unit = history[1];
  const hasCore = unit > 0 && history[2] === unit && history[3] === unit * 3 && history[4] === unit && history[5] === unit;

  return (
    (hasCore && history[0] >= unit * 4 && history[6] >= unit ? 1 : 0) +
    (hasCore && history[6] >= unit * 4 && history[0] >= unit ? 1 : 0)
  );
}

function linePenaltyOf(line, size) {
  const history = [0, 0, 0, 0, 0, 0, 0];
  let penalty = 0;
  let runColor = false;
  let runLength = 0;

  line.forEach((isDark) => {
    if (isDark === runColor) {
      runLength += 1;
      penalty += runLength === 5 ? PENALTY_RUN : runLength > 5 ? 1 : 0;

      return;
    }

    addRun(runLength, history, size);
    penalty += runColor ? 0 : finderPatternsIn(history) * PENALTY_FINDER;
    runColor = isDark;
    runLength = 1;
  });

  if (runColor) {
    addRun(runLength, history, size);
    runLength = 0;
  }

  addRun(runLength + size, history, size);

  return penalty + finderPatternsIn(history) * PENALTY_FINDER;
}

function penaltyOf({ size, modules }) {
  let penalty = 0;
  let dark = 0;

  for (let index = 0; index < size; index += 1) {
    penalty += linePenaltyOf(modules[index], size);
    penalty += linePenaltyOf(
      modules.map((row) => row[index]),
      size,
    );
  }

  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const color = modules[row][column];

      dark += color ? 1 : 0;

      if (
        row < size - 1 &&
        column < size - 1 &&
        color === modules[row][column + 1] &&
        color === modules[row + 1][column] &&
        color === modules[row + 1][column + 1]
      ) {
        penalty += PENALTY_BLOCK;
      }
    }
  }

  const total = size * size;
  const imbalance = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;

  return penalty + imbalance * PENALTY_BALANCE;
}

/**
 * The modules of the QR code of a text: `{ size, modules }`, where `modules[row][column]` is true
 * for a dark one. Null when the text is empty or too long for the versions supported (about 660 bytes).
 */
export function qrCodeOf(text) {
  const bytes = Array.from(new TextEncoder().encode(String(text ?? '')));
  const version = bytes.length ? versionFor(bytes.length) : 0;

  if (!version) {
    return null;
  }

  const grid = buildGrid(version);

  drawFunctionPatterns(grid, version);
  drawCodewords(grid, withErrorCorrection(dataCodewordsFor(bytes, version), version));

  let bestMask = 0;
  let lowestPenalty = Infinity;

  MASKS.forEach((_mask, mask) => {
    applyMask(grid, mask);
    drawFormat(grid, mask);

    const penalty = penaltyOf(grid);

    if (penalty < lowestPenalty) {
      bestMask = mask;
      lowestPenalty = penalty;
    }

    applyMask(grid, mask);
  });

  applyMask(grid, bestMask);
  drawFormat(grid, bestMask);

  return { size: grid.size, modules: grid.modules, version, mask: bestMask };
}
