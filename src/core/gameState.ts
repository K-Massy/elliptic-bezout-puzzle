import {
    calcDiscriminant,
    findLineIntersections,
    findParabolaIntersections,
    type EllipticCurveParams,
    type LineParams,
    type ParabolaParams,
    type Point,
} from '../math/ellipticCurve';
import { WORLD1_STAGES, type StageData } from '../stages/world1';

export class GameState {
    public currentStageIndex = 0;
    public currentStage: StageData = WORLD1_STAGES[0];

    public curveParams: EllipticCurveParams = { a: -3, b: 1 };
    public lineParams: LineParams = { m: 0.2, c: -1.2 };
    public parabolaParams: ParabolaParams = { p: 0.4, q: 0, r: -2.2 };

    // ドラッグ操作用のハンドル座標（数学座標）
    public lineCtrl1: Point = { x: -1.5, y: -1.5 };
    public lineCtrl2: Point = { x: 1.5, y: -0.9 };
    public curveCtrl: Point = { x: -3, y: 1 };
    public parabolaVertexCtrl: Point = { x: -2.2, y: 0 }; // 放物線の頂点ハンドル
    public parabolaOpenCtrl: Point = { x: -1.8, y: 1 };   // 放物線の開き具合ハンドル

    public holdTimer = 0;
    public readonly requiredHoldTime = 0.6;
    public isCleared = false;

    public get isParabolaStage(): boolean {
        return Boolean(this.currentStage.initialParabola);
    }

    public loadStage(index: number): void {
        this.currentStageIndex = index % WORLD1_STAGES.length;
        this.currentStage = WORLD1_STAGES[this.currentStageIndex];

        // ★ = { ... } ではなく Object.assign で既存オブジェクトの中身だけ更新する（GUIとの参照を保つ）
        Object.assign(this.curveParams, this.currentStage.initialCurve);
        Object.assign(this.lineParams, this.currentStage.initialLine);
        if (this.currentStage.initialParabola) {
            Object.assign(this.parabolaParams, this.currentStage.initialParabola);
        }

        this.curveCtrl = { x: this.curveParams.a, y: this.curveParams.b };
        this.syncHandlesFromLine();
        this.syncHandlesFromParabola();

        this.holdTimer = 0;
        this.isCleared = false;
    }

    public resetStage(): void {
        this.loadStage(this.currentStageIndex);
    }

    public syncHandlesFromLine(): void {
        this.lineCtrl1 = { x: -1.5, y: this.lineParams.m * -1.5 + this.lineParams.c };
        this.lineCtrl2 = { x: 1.5, y: this.lineParams.m * 1.5 + this.lineParams.c };
    }

    public updateLineFromHandles(): void {
        const dx = this.lineCtrl2.x - this.lineCtrl1.x;
        if (Math.abs(dx) < 0.05) return;
        this.lineParams.m = (this.lineCtrl2.y - this.lineCtrl1.y) / dx;
        this.lineParams.c = this.lineCtrl1.y - this.lineParams.m * this.lineCtrl1.x;
    }

    // 放物線パラメータ (p, q, r) から2つのハンドル位置を同期
    public syncHandlesFromParabola(): void {
        const { p, q, r } = this.parabolaParams;
        const vy = Math.abs(p) > 1e-4 ? -q / (2 * p) : 0;
        const vx = p * vy * vy + q * vy + r;
        this.parabolaVertexCtrl = { x: vx, y: vy };
        this.parabolaOpenCtrl = { x: p * 1 * 1 + q * 1 + r, y: 1 };
    }

    // 頂点ハンドルと開き具合ハンドルから (p, q, r) を逆算
    public updateParabolaFromHandles(): void {
        const vx = this.parabolaVertexCtrl.x;
        const vy = this.parabolaVertexCtrl.y;
        const dy = 1.0; // 頂点から y 方向に 1.0 離れた点で開き具合を決める
        this.parabolaOpenCtrl.y = vy + dy;

        const p = (this.parabolaOpenCtrl.x - vx) / (dy * dy);
        this.parabolaParams.p = Math.abs(p) < 0.02 ? (p >= 0 ? 0.02 : -0.02) : p;
        this.parabolaParams.q = -2 * this.parabolaParams.p * vy;
        this.parabolaParams.r = vx + this.parabolaParams.p * vy * vy;
    }

    public evaluate(dt: number) {
        const intersections = this.isParabolaStage
            ? findParabolaIntersections(this.curveParams, this.parabolaParams)
            : findLineIntersections(this.curveParams, this.lineParams);
        const discriminant = calcDiscriminant(this.curveParams);

        const targetHits = this.currentStage.targets.map((target) => {
            const reqMult = target.requiredMultiplicity ?? 1;
            return intersections.some(
                (pt) =>
                    Math.hypot(pt.x - target.pos.x, pt.y - target.pos.y) <= target.radius &&
                    (pt.multiplicity ?? 1) >= reqMult
            );
        });

        const trapHits = this.currentStage.traps.map((trap) =>
            intersections.some((pt) => Math.hypot(pt.x - trap.pos.x, pt.y - trap.pos.y) <= trap.radius)
        );

        const allTargetsHit = targetHits.every(Boolean);
        const anyTrapHit = trapHits.some(Boolean);

        if (allTargetsHit && !anyTrapHit && !this.isCleared) {
            this.holdTimer += dt;
            if (this.holdTimer >= this.requiredHoldTime) {
                this.isCleared = true;
                return { intersections, discriminant, targetHits, trapHits, justCleared: true };
            }
        } else if (!this.isCleared) {
            this.holdTimer = 0;
        }

        return { intersections, discriminant, targetHits, trapHits, justCleared: false };
    }
}
