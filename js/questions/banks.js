import { strandMathsPools } from "./strand-maths.js";
import { orderVariety, shareVariety, signsVariety } from "./variety.js";
import { year5Area, year5Decimals, year5Factors, year5Percent, year5Word } from "./year5-maths.js";

const BANKS = {
    "signs-variety": signsVariety,
    "share-variety": shareVariety,
    "order-variety": orderVariety,
    "y5-decimals": year5Decimals,
    "y5-percent": year5Percent,
    "y5-factors": year5Factors,
    "y5-word": year5Word,
    "y5-area": year5Area,
    ...strandMathsPools,
};

export function bankPool(id) {
    const pool = BANKS[id];
    if (!pool) throw new Error(`No question bank: ${id}`);
    return pool;
}

export function bankIds() {
    return Object.keys(BANKS);
}
