import type { EllipticCurveParams, LineParams, Point } from '../math/ellipticCurve';

export interface TargetNode {
    pos: Point;
    radius: number; // 当たり判定の半径（数学座標単位）
}

export interface StageData {
    id: number;
    title: string;
    hint: string;
    initialCurve: EllipticCurveParams;
    initialLine: LineParams;
    lockCurve?: boolean; // 曲線を固定して直線だけ動かすステージ用
    lockLine?: boolean;  // 直線を固定して曲線だけ曲げるステージ用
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
];
