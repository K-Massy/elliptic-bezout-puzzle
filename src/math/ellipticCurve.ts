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

export interface ParabolaParams {
    p: number; // x = p*y^2 + q*y + r の2次の係数
    q: number; // 1次の係数
    r: number; // x切片（定数項）
}

/**
 * 複素数演算用ヘルパー（Durand-Kerner法用）
 */
interface Complex {
    re: number;
    im: number;
}

function cAdd(a: Complex, b: Complex): Complex {
    return { re: a.re + b.re, im: a.im + b.im };
}

function cSub(a: Complex, b: Complex): Complex {
    return { re: a.re - b.re, im: a.im - b.im };
}

function cMul(a: Complex, b: Complex): Complex {
    return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

function cDiv(a: Complex, b: Complex): Complex {
    const denom = b.re * b.re + b.im * b.im;
    if (denom < 1e-30) return { re: 0, im: 0 };
    return {
        re: (a.re * b.re + a.im * b.im) / denom,
        im: (a.im * b.re - a.re * b.im) / denom,
    };
}

/**
 * 任意次数の実係数多項式 c[0]*z^n + c[1]*z^(n-1) + ... + c[n] = 0 のすべての実数解を求める
 */
function solvePolynomialReal(coeffs: number[]): number[] {
    // 先頭のゼロ係数を除去（p=0 で直線になった場合などの次数低下に対応）
    let start = 0;
    while (start < coeffs.length - 1 && Math.abs(coeffs[start]) < 1e-10) {
        start++;
    }
    const c = coeffs.slice(start);
    const deg = c.length - 1;
    if (deg <= 0) return [];

    // モニック多項式（最高次係数 = 1）に正規化
    const lead = c[0];
    const norm = c.map((v) => v / lead);

    if (deg === 1) {
        return [-norm[1]];
    }

    // 初期値を複素平面上の円周上に非対称配置
    const roots: Complex[] = [];
    for (let k = 0; k < deg; k++) {
        const angle = (2 * Math.PI * k) / deg + 0.137;
        const radius = 1.15;
        roots.push({
            re: radius * Math.cos(angle),
            im: radius * Math.sin(angle),
        });
    }

    // ホーナー法で多項式の値を評価
    const evalPoly = (z: Complex): Complex => {
        let acc: Complex = { re: 1, im: 0 };
        for (let i = 1; i <= deg; i++) {
            acc = cAdd(cMul(acc, z), { re: norm[i], im: 0 });
        }
        return acc;
    };

    // Durand-Kerner反復（最大80回で倍精度収束）
    for (let iter = 0; iter < 80; iter++) {
        let maxStep = 0;
        for (let i = 0; i < deg; i++) {
            const fz = evalPoly(roots[i]);
            let prod: Complex = { re: 1, im: 0 };
            for (let j = 0; j < deg; j++) {
                if (i !== j) {
                    prod = cMul(prod, cSub(roots[i], roots[j]));
                }
            }
            const delta = cDiv(fz, prod);
            roots[i] = cSub(roots[i], delta);
            const stepSize = Math.hypot(delta.re, delta.im);
            if (stepSize > maxStep) maxStep = stepSize;
        }
        if (maxStep < 1e-11) break;
    }

    // 虚部がほぼ0のものを実数解として抽出
    const realRoots = roots
        .filter((z) => Math.abs(z.im) < 1e-5)
        .map((z) => z.re)
        .sort((a, b) => a - b);

    return realRoots;
}

/**
 * 楕円曲線 y^2 = x^3 + ax + b と 横向き放物線 x = p*y^2 + q*y + r の交点（最大6個）を求める
 */
export function findParabolaIntersections(
    curve: EllipticCurveParams,
    parabola: ParabolaParams
): Point[] {
    const { a, b } = curve;
    const { p, q, r } = parabola;

    // x = p*y^2 + q*y + r を y^2 = x^3 + ax + b に代入:
    // (p*y^2 + q*y + r)^3 + a*(p*y^2 + q*y + r) + b - y^2 = 0
    // 6次多項式 c6*y^6 + c5*y^5 + c4*y^4 + c3*y^3 + c2*y^2 + c1*y + c0 = 0 の係数
    const c6 = p * p * p;
    const c5 = 3 * p * p * q;
    const c4 = 3 * p * p * r + 3 * p * q * q;
    const c3 = q * q * q + 6 * p * q * r;
    const c2 = 3 * p * r * r + 3 * q * q * r + a * p - 1;
    const c1 = 3 * q * r * r + a * q;
    const c0 = r * r * r + a * r + b;

    const ys = solvePolynomialReal([c6, c5, c4, c3, c2, c1, c0]);

    const rawPts: Point[] = ys.map((y) => ({
        x: p * y * y + q * y + r,
        y,
        multiplicity: 1,
    }));

    // 接線（重解）クラスタリングを同様に適用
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

