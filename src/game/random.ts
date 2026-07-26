import type { RandomSource } from "./gameTypes";

const UINT32_RANGE = 0x1_0000_0000;

export const secureRandom: RandomSource = () => {
  const cryptoApi = globalThis.crypto;

  if (cryptoApi?.getRandomValues) {
    const value = new Uint32Array(1);
    cryptoApi.getRandomValues(value);
    return (value[0] ?? 0) / UINT32_RANGE;
  }

  return Math.random();
};

function normalizedRandom(rng: RandomSource): number {
  const value = rng();

  if (!Number.isFinite(value)) {
    throw new RangeError("Random source must return a finite number.");
  }

  if (value <= 0) {
    return 0;
  }

  if (value >= 1) {
    return 1 - Number.EPSILON;
  }

  return value;
}

export function randomIntInclusive(
  minimum: number,
  maximum: number,
  rng: RandomSource = secureRandom,
): number {
  if (
    !Number.isInteger(minimum) ||
    !Number.isInteger(maximum) ||
    maximum < minimum
  ) {
    throw new RangeError("Expected an integer range with maximum >= minimum.");
  }

  const span = maximum - minimum + 1;
  return minimum + Math.floor(normalizedRandom(rng) * span);
}

export function shuffle<T>(
  source: readonly T[],
  rng: RandomSource = secureRandom,
): T[] {
  const result = [...source];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIntInclusive(0, index, rng);
    const current = result[index];
    result[index] = result[swapIndex] as T;
    result[swapIndex] = current as T;
  }

  return result;
}

export function sequenceRandom(values: readonly number[]): RandomSource {
  let index = 0;

  return () => {
    if (values.length === 0) {
      return 0;
    }

    const value = values[index % values.length] ?? 0;
    index += 1;
    return value;
  };
}

