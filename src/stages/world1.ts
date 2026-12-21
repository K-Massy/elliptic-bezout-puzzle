import type { EllipticCurveParams, LineParams, ParabolaParams, Point } from '../math/ellipticCurve';


export interface TargetNode {
    pos: Point;
    radius: number; // 当たり判定の半径（数学座標単位）
    requiredMultiplicity?: number; // ★追加：2以上なら「接線（重解）」が必要
}

export interface StageData {
    id: number;
    title: string;
    hint: string;
    initialCurve: EllipticCurveParams;
    initialLine: LineParams;
    initialParabola?: ParabolaParams;
    lockCurve?: boolean; // 曲線を固定して直線だけ動かすステージ用
    lockLine?: boolean;  // 直線を固定して曲線だけ曲げるステージ用
    lockParabola?: boolean;
    targets: TargetNode[];
    traps: TargetNode[];
}

export const WORLD1_STAGES: StageData[] = [
    {
        id: 1,
        title: '1-1: Three Intersections (3 × 1 = 3)',
        hint: 'ピンクのハンドルを動かし、3つの交点をすべてのターゲットに重ねよう',
        initialCurve: { a: -3.0, b: 1.0 },
        initialLine: { m: 0.2, c: -1.2 },
        lockCurve: true, // 最初は直線操作だけに集中
        targets: [
            { pos: { x: -1.65, y: -0.16 }, radius: 0.22 },
            { pos: { x: -0.25, y: 0.40 }, radius: 0.22 },
            { pos: { x: 1.90, y: 1.26 }, radius: 0.22 },
        ],
        traps: [],
    },
    {
        id: 2,
        title: '1-2: Summon from Complex Space',
        hint: '青いハンドルで曲線を歪め、虚数空間に隠れた交点を引きずり出そう',
        initialCurve: { a: 1.5, b: 1.0 },
        initialLine: { m: 0.3, c: 0.2 },
        lockLine: true, // 直線は固定、曲線の変形だけで解く
        targets: [
            { pos: { x: -1.78, y: -0.33 }, radius: 0.25 },
            { pos: { x: -0.35, y: 0.10 }, radius: 0.25 },
            { pos: { x: 2.22, y: 0.87 }, radius: 0.25 },
        ],
        traps: [],
    },
    {
        id: 3,
        title: '1-3: Avoid the Singularity Trap',
        hint: '赤いトラップに交点を当てずに、3つのターゲットだけを射抜こう',
        initialCurve: { a: -3.5, b: 0.5 },
        initialLine: { m: -0.3, c: 0.5 },
        targets: [
            { pos: { x: -1.85, y: 0.18 }, radius: 0.24 },
            { pos: { x: -0.15, y: -0.16 }, radius: 0.24 },
            { pos: { x: 2.09, y: -0.61 }, radius: 0.24 },
        ],
        traps: [
            { pos: { x: -1.0, y: 0.0 }, radius: 0.25 },
        ],
    },
    {
        id: 4,
        title: '2-1: Tangent Line (Multiplicity = 2)',
        hint: '直線を楕円曲線のループ上部に「接する」ように当て、二重の交点を作ろう',
        initialCurve: { a: -3.0, b: 1.0 },
        initialLine: { m: 0.2, c: 1.8 },
        lockCurve: true,
        targets: [
            { pos: { x: -0.86, y: 1.13 }, radius: 0.26, requiredMultiplicity: 2 }, // 接点（重解）
            { pos: { x: 2.11, y: 2.61 }, radius: 0.26 }, // 通常の交点
        ],
        traps: [],
    },
    {
        id: 5,
        title: '2-2: Curve Tangent (Deform to Kiss)',
        hint: '直線は固定！青いハンドルで楕円曲線を歪めて、直線にピタリと接させよう',
        initialCurve: { a: -0.5, b: -1.25 },
        initialLine: { m: 0.5, c: 1.0 },
        lockLine: true, // 直線固定、曲線変形のみで接線を作る
        targets: [
            { pos: { x: -1.0, y: 0.5 }, radius: 0.26, requiredMultiplicity: 2 }, // 接点（重解）
            { pos: { x: 2.25, y: 2.13 }, radius: 0.26 }, // 通常の交点
        ],
        traps: [],
    },
    {
        id: 6,
        title: '2-3: Lower Loop Tangent & Trap',
        hint: 'ループ内部の赤いトラップを避けつつ、ループの「底」に直線を接させよう',
        initialCurve: { a: -3.0, b: 1.0 },
        initialLine: { m: 0.4, c: -0.6 },
        lockCurve: true,
        targets: [
            { pos: { x: -0.52, y: -1.55 }, radius: 0.26, requiredMultiplicity: 2 }, // 下側接点（重解）
            { pos: { x: 1.53, y: -0.12 }, radius: 0.26 }, // 通常の交点
        ],
        traps: [
            { pos: { x: 0.0, y: -0.6 }, radius: 0.25 }, // ループ内部への切り込みを防ぐトラップ
        ],
    },
    {
        id: 7,
        title: "3-1: Bézout's Theorem (3 × 2 = 6)",
        hint: 'オレンジのハンドルで放物線を操作し、ベズーの定理が示す「最大6つの交点」すべてを射抜こう！',
        initialCurve: { a: -3.0, b: 1.0 },
        initialLine: { m: 0, c: 0 },
        initialParabola: { p: 0.6, q: 0.0, r: -2.6 },
        lockCurve: true,
        targets: [
            { pos: { x: -1.87, y: 0.48 }, radius: 0.25 },
            { pos: { x: -1.87, y: -0.48 }, radius: 0.25 },
            { pos: { x: -0.42, y: 1.13 }, radius: 0.25 },
            { pos: { x: -0.42, y: -1.13 }, radius: 0.25 },
            { pos: { x: 2.28, y: 1.79 }, radius: 0.25 },
            { pos: { x: 2.28, y: -1.79 }, radius: 0.25 },
        ],
        traps: [],
    },
    {
        id: 8,
        title: '3-2: Six Intersections & Twin Traps',
        hint: '中央の2つのトラップを避けながら、曲線と放物線の両方を操り6交点を完成させよう！',
        initialCurve: { a: -2.4, b: 1.2 },
        initialLine: { m: 0, c: 0 },
        initialParabola: { p: 1.1, q: 0.0, r: -2.4 },
        targets: [
            { pos: { x: -1.87, y: 0.48 }, radius: 0.26 },
            { pos: { x: -1.87, y: -0.48 }, radius: 0.26 },
            { pos: { x: -0.42, y: 1.13 }, radius: 0.26 },
            { pos: { x: -0.42, y: -1.13 }, radius: 0.26 },
            { pos: { x: 2.28, y: 1.79 }, radius: 0.26 },
            { pos: { x: 2.28, y: -1.79 }, radius: 0.26 },
        ],
        traps: [
            { pos: { x: -1.2, y: 0.0 }, radius: 0.24 },
            { pos: { x: 0.4, y: 0.0 }, radius: 0.24 },
        ],
    },
];
