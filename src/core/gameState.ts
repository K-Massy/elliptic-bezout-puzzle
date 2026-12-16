import {
    type EllipticCurveParams,
    type LineParams,
    type Point,
    calcDiscriminant,
    findLineIntersections,
} from '../math/ellipticCurve';
import { WORLD1_STAGES, type StageData } from '../stages/world1';

export class GameState {
    public currentStageIndex = 0;
    public currentStage: StageData = WORLD1_STAGES[0];
    public isCleared = false;
    public holdTimer = 0;
    public readonly requiredHoldTime = 0.6;

    public curveParams: EllipticCurveParams = { a: -3.0, b: 1.0 };
    public lineParams: LineParams = { m: 0.4, c: 0.5 };

    public lineCtrl1: Point = { x: -2.0, y: 0 };
    public lineCtrl2: Point = { x: 2.0, y: 0 };
    public curveCtrl: Point = { x: -3.0, y: 1.0 };

    public loadStage(index: number): void {
        this.currentStageIndex = index % WORLD1_STAGES.length;
        this.currentStage = WORLD1_STAGES[this.currentStageIndex];
        this.isCleared = false;
        this.holdTimer = 0;

        this.curveParams.a = this.currentStage.initialCurve.a;
        this.curveParams.b = this.currentStage.initialCurve.b;
        this.curveCtrl.x = this.curveParams.a;
        this.curveCtrl.y = this.curveParams.b;

        this.lineParams.m = this.currentStage.initialLine.m;
        this.lineParams.c = this.currentStage.initialLine.c;
        this.lineCtrl1.x = -2.0;
        this.lineCtrl2.x = 2.0;
        this.syncHandlesFromLine();
    }

    public resetStage(): void {
        this.loadStage(this.currentStageIndex);
    }

    public updateLineFromHandles(): void {
        const dx = this.lineCtrl2.x - this.lineCtrl1.x;
        if (Math.abs(dx) < 0.05) return;
        this.lineParams.m = (this.lineCtrl2.y - this.lineCtrl1.y) / dx;
        this.lineParams.c = this.lineCtrl1.y - this.lineParams.m * this.lineCtrl1.x;
    }

    public syncHandlesFromLine(): void {
        this.lineCtrl1.y = this.lineParams.m * this.lineCtrl1.x + this.lineParams.c;
        this.lineCtrl2.y = this.lineParams.m * this.lineCtrl2.x + this.lineParams.c;
    }

    public evaluate(dt: number) {
        const intersections = findLineIntersections(this.curveParams, this.lineParams);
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
            intersections.some(
                (pt) => Math.hypot(pt.x - trap.pos.x, pt.y - trap.pos.y) <= trap.radius
            )
        );

        let justCleared = false;
        if (!this.isCleared) {
            if (targetHits.every(Boolean) && !trapHits.some(Boolean)) {
                this.holdTimer += dt;
                if (this.holdTimer >= this.requiredHoldTime) {
                    this.isCleared = true;
                    justCleared = true;
                }
            } else {
                this.holdTimer = 0;
            }
        }

        return { intersections, discriminant, targetHits, trapHits, justCleared };
    }
}
