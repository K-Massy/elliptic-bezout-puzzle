import type { Point } from '../math/ellipticCurve';
import type { CanvasRenderer } from '../renderer/canvasRenderer';
import type { GameState } from './gameState';

export type DragTarget = 'line1' | 'line2' | 'curve' | 'parabolaVertex' | 'parabolaOpen' | null;

export class InputHandler {
    private canvas: HTMLCanvasElement;
    private renderer: CanvasRenderer;
    private state: GameState;
    public dragging: DragTarget = null;
    public hovered: DragTarget = null;

    constructor(canvas: HTMLCanvasElement, renderer: CanvasRenderer, state: GameState) {
        this.canvas = canvas;
        this.renderer = renderer;
        this.state = state;
        this.bindEvents();
    }

    private hitTest(sx: number, sy: number): DragTarget {
        const {
            currentStage,
            isParabolaStage,
            lineCtrl1,
            lineCtrl2,
            curveCtrl,
            parabolaVertexCtrl,
            parabolaOpenCtrl,
        } = this.state;

        const targets: { id: DragTarget; pos: Point; locked?: boolean }[] = [];

        if (isParabolaStage) {
            targets.push(
                { id: 'parabolaVertex', pos: parabolaVertexCtrl, locked: currentStage.lockParabola },
                { id: 'parabolaOpen', pos: parabolaOpenCtrl, locked: currentStage.lockParabola }
            );
        } else {
            targets.push(
                { id: 'line1', pos: lineCtrl1, locked: currentStage.lockLine },
                { id: 'line2', pos: lineCtrl2, locked: currentStage.lockLine }
            );
        }
        targets.push({ id: 'curve', pos: curveCtrl, locked: currentStage.lockCurve });

        for (const t of targets) {
            if (t.locked) continue;
            const screenPos = this.renderer.toScreen(t.pos.x, t.pos.y);
            if (Math.hypot(sx - screenPos.x, sy - screenPos.y) <= 22) return t.id;
        }
        return null;
    }

    private bindEvents(): void {
        this.canvas.addEventListener('pointerdown', (e) => {
            if (this.state.isCleared) return;
            const target = this.hitTest(e.clientX, e.clientY);
            if (target) {
                this.dragging = target;
                this.canvas.setPointerCapture(e.pointerId);
            }
        });

        this.canvas.addEventListener('pointermove', (e) => {
            if (!this.dragging) {
                this.hovered = this.state.isCleared ? null : this.hitTest(e.clientX, e.clientY);
                this.canvas.style.cursor = this.hovered ? 'grab' : 'default';
                return;
            }

            this.canvas.style.cursor = 'grabbing';
            const mathPos = this.renderer.toMath(e.clientX, e.clientY);

            if (this.dragging === 'line1') {
                this.state.lineCtrl1.x = mathPos.x;
                this.state.lineCtrl1.y = mathPos.y;
                this.state.updateLineFromHandles();
            } else if (this.dragging === 'line2') {
                this.state.lineCtrl2.x = mathPos.x;
                this.state.lineCtrl2.y = mathPos.y;
                this.state.updateLineFromHandles();
            } else if (this.dragging === 'parabolaVertex') {
                this.state.parabolaVertexCtrl.x = mathPos.x;
                this.state.parabolaVertexCtrl.y = mathPos.y;
                this.state.updateParabolaFromHandles();
            } else if (this.dragging === 'parabolaOpen') {
                this.state.parabolaOpenCtrl.x = mathPos.x;
                this.state.updateParabolaFromHandles();
            } else if (this.dragging === 'curve') {
                this.state.curveCtrl.x = Math.max(-6, Math.min(4, mathPos.x));
                this.state.curveCtrl.y = Math.max(-5, Math.min(5, mathPos.y));
                this.state.curveParams.a = this.state.curveCtrl.x;
                this.state.curveParams.b = this.state.curveCtrl.y;
            }
        });

        this.canvas.addEventListener('pointerup', (e) => {
            if (this.dragging) {
                this.dragging = null;
                this.canvas.releasePointerCapture(e.pointerId);
                this.canvas.style.cursor = this.hovered ? 'grab' : 'default';
            }
        });
    }

    public getActiveHandles() {
        const {
            currentStage,
            isParabolaStage,
            lineCtrl1,
            lineCtrl2,
            curveCtrl,
            parabolaVertexCtrl,
            parabolaOpenCtrl,
        } = this.state;
        const handles = [];

        if (isParabolaStage) {
            if (!currentStage.lockParabola) {
                handles.push(
                    { pos: parabolaVertexCtrl, color: '#fb923c', label: 'Vertex', isHovered: this.hovered === 'parabolaVertex' || this.dragging === 'parabolaVertex' },
                    { pos: parabolaOpenCtrl, color: '#fb923c', label: 'Width', isHovered: this.hovered === 'parabolaOpen' || this.dragging === 'parabolaOpen' }
                );
            }
        } else if (!currentStage.lockLine) {
            handles.push(
                { pos: lineCtrl1, color: '#f472b6', label: 'Line A', isHovered: this.hovered === 'line1' || this.dragging === 'line1' },
                { pos: lineCtrl2, color: '#f472b6', label: 'Line B', isHovered: this.hovered === 'line2' || this.dragging === 'line2' }
            );
        }

        if (!currentStage.lockCurve) {
            handles.push(
                { pos: curveCtrl, color: '#38bdf8', label: 'Curve (a, b)', isHovered: this.hovered === 'curve' || this.dragging === 'curve' }
            );
        }
        return handles;
    }
}
