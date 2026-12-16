export interface Point {
    x: number;
    y: number;
    multiplicity?: number; // ★追加：重複度（1: 通常交点, 2: 接点/重解, 3: 変曲点接線）
}

export interface EllipticCurveParams {
    a: number;
    b: number;
}

export interface LineParams {
    m: number; // 傾き
    c: number; // y切片
}

/**
 * 判別式 Δ = -16(4a^3 + 27b^2)
 * Δ > 0 のとき曲線は2つの連結成分（ループ＋本体）に分裂する
 */
export function calcDiscriminant(curve: EllipticCurveParams): number {
    const { a, b } = curve;
    return -16 * (4 * Math.pow(a, 3) + 27 * Math.pow(b, 2));
}

/**
 * 3次方程式 x^3 + p*x^2 + q*x + r = 0 のすべての実数解を求める（カルダノ／三角関数法）
 */
function solveCubicReal(p: number, q: number, r: number): number[] {
    // 立体完成 x = t - p/3 により t^3 + A*t + B = 0 へ変換
    const p2 = p * p;
    const A = q - p2 / 3;
    const B = (2 * p * p2 - 9 * p * q + 27 * r) / 27;

    const Q = A / 3;
    const R = B / 2;
    const D = Q * Q * Q + R * R; // 判別式

    const offset = -p / 3;
    const roots: number[] = [];

    if (D > 1e-12) {
        // 実数解が1つ
        const sqrtD = Math.sqrt(D);
        const S = Math.cbrt(-R + sqrtD);
        const T = Math.cbrt(-R - sqrtD);
        roots.push(S + T + offset);
    } else if (Math.abs(D) <= 1e-12) {
        // 重解を持つ場合（接線など）
        const S = Math.cbrt(-R);
        roots.push(2 * S + offset);
        if (Math.abs(S) > 1e-7) {
            roots.push(-S + offset);
        }
    } else {
        // 異なる3つの実数解（還元不能の場合：三角関数で厳密に求める）
        const rho = Math.sqrt(-Q * Q * Q);
        const theta = Math.acos(Math.max(-1, Math.min(1, -R / rho)));
        const twoSqrtMinusQ = 2 * Math.sqrt(-Q);

        roots.push(twoSqrtMinusQ * Math.cos(theta / 3) + offset);
        roots.push(twoSqrtMinusQ * Math.cos((theta + 2 * Math.PI) / 3) + offset);
        roots.push(twoSqrtMinusQ * Math.cos((theta + 4 * Math.PI) / 3) + offset);
    }

    return roots.sort((a, b) => a - b);
}

/**
 * 楕円曲線 y^2 = x^3 + ax + b と 直線 y = mx + c の交点をすべて求める
 * 近接する解はゲームプレイ上の「接線（重解）」として重複度付きで統合する
 */
export function findLineIntersections(
    curve: EllipticCurveParams,
    line: LineParams
): Point[] {
    const { a, b } = curve;
    const { m, c } = line;

    // (mx + c)^2 = x^3 + ax + b
    // => x^3 - m^2 x^2 + (a - 2mc)x + (b - c^2) = 0
    const p = -m * m;
    const q = a - 2 * m * c;
    const r = b - c * c;

    const xs = solveCubicReal(p, q, r);
    const rawPts: Point[] = xs.map((x) => ({
        x,
        y: m * x + c,
        multiplicity: 1,
    }));

    // プレイヤー操作で「ほぼ接している」状態を重解（multiplicity >= 2）として統合
    const TANGENT_THRESHOLD = 0.14;
    const merged: Point[] = [];

    for (const pt of rawPts) {
        const last = merged[merged.length - 1];
        if (last && Math.hypot(pt.x - last.x, pt.y - last.y) <= TANGENT_THRESHOLD) {
            const m1 = last.multiplicity ?? 1;
            const m2 = pt.multiplicity ?? 1;
            const totalM = m1 + m2;
            last.x = (last.x * m1 + pt.x * m2) / totalM;
            last.y = (last.y * m1 + pt.y * m2) / totalM;
            last.multiplicity = totalM;
        } else {
            merged.push({ ...pt });
        }
    }

    return merged;
}
