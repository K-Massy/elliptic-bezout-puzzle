import type {
    EllipticCurveParams,
    LineParams,
    Point,
    ParabolaParams,
} from '../math/ellipticCurve';

import type { TargetNode } from '../stages/world1'; // ← 追加

export class CanvasRenderer {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private width = 0;
    private height = 0;
    private scale = 60; // 1数学単位 = 60px

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas 2D context not available');
        this.ctx = context;
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    public resize(): void {
        const dpr = window.devicePixelRatio || 1;
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width * dpr;
        this.canvas.height = this.height * dpr;
        this.canvas.style.width = `${this.width}px`;   // ← この1行を追加
        this.canvas.style.height = `${this.height}px`; // ← この1行を追加
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // 数学座標 -> 画面ピクセル座標
    public toScreen(x: number, y: number): Point {
        return {
            x: this.width / 2 + x * this.scale,
            y: this.height / 2 - y * this.scale,
        };
    }

    // 画面ピクセル座標 -> 数学座標
    public toMath(sx: number, sy: number): Point {
        return {
            x: (sx - this.width / 2) / this.scale,
            y: (this.height / 2 - sy) / this.scale,
        };
    }

    public clear(): void {
        this.ctx.fillStyle = '#0d1117';
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    public drawGrid(): void {
        const ctx = this.ctx;
        const halfW = this.width / 2 / this.scale;
        const halfH = this.height / 2 / this.scale;

        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';

        // グリッド線
        for (let x = Math.floor(-halfW); x <= Math.ceil(halfW); x++) {
            const p1 = this.toScreen(x, -halfH);
            const p2 = this.toScreen(x, halfH);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
        }
        for (let y = Math.floor(-halfH); y <= Math.ceil(halfH); y++) {
            const p1 = this.toScreen(-halfW, y);
            const p2 = this.toScreen(halfW, y);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
        }

        // 座標軸 (X軸, Y軸)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.5;
        const origin = this.toScreen(0, 0);
        ctx.beginPath();
        ctx.moveTo(0, origin.y);
        ctx.lineTo(this.width, origin.y);
        ctx.moveTo(origin.x, 0);
        ctx.lineTo(origin.x, this.height);
        ctx.stroke();
    }

    /**
     * 楕円曲線 y^2 = x^3 + ax + b を等高線スキャン(マーチングスクエア簡易版)で途切れなく描画
     */
    public drawEllipticCurve(curve: EllipticCurveParams): void {
        const ctx = this.ctx;
        const { a, b } = curve;
        const step = 4; // ピクセル解像度（小さいほど滑らか）

        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#0284c7';
        ctx.shadowBlur = 10;

        const f = (x: number, y: number) => y * y - (x * x * x + a * x + b);

        ctx.beginPath();
        for (let sx = 0; sx < this.width; sx += step) {
            for (let sy = 0; sy < this.height; sy += step) {
                const p00 = this.toMath(sx, sy);
                const p10 = this.toMath(sx + step, sy);
                const p01 = this.toMath(sx, sy + step);
                const p11 = this.toMath(sx + step, sy + step);

                const v00 = f(p00.x, p00.y);
                const v10 = f(p10.x, p10.y);
                const v01 = f(p01.x, p01.y);
                const v11 = f(p11.x, p11.y);

                // 4隅の符号がすべて同じなら曲線はこのセルを通らない
                if (
                    (v00 > 0 && v10 > 0 && v01 > 0 && v11 > 0) ||
                    (v00 < 0 && v10 < 0 && v01 < 0 && v11 < 0)
                ) {
                    continue;
                }

                // セル内のゼロ交差点を線形補間で結ぶ
                const pts: Point[] = [];
                const interp = (aVal: number, bVal: number, aPos: number, bPos: number) =>
                    aPos + (bPos - aPos) * (aVal / (aVal - bVal));

                if ((v00 > 0) !== (v10 > 0)) pts.push({ x: interp(v00, v10, sx, sx + step), y: sy });
                if ((v10 > 0) !== (v11 > 0)) pts.push({ x: sx + step, y: interp(v10, v11, sy, sy + step) });
                if ((v01 > 0) !== (v11 > 0)) pts.push({ x: interp(v01, v11, sx, sx + step), y: sy + step });
                if ((v00 > 0) !== (v01 > 0)) pts.push({ x: sx, y: interp(v00, v01, sy, sy + step) });

                if (pts.length >= 2) {
                    ctx.moveTo(pts[0].x, pts[0].y);
                    ctx.lineTo(pts[1].x, pts[1].y);
                }
            }
        }
        ctx.stroke();
        ctx.restore();
    }

    public drawLine(line: LineParams): void {
        const ctx = this.ctx;
        const halfW = this.width / 2 / this.scale + 1;
        const p1 = this.toScreen(-halfW, line.m * -halfW + line.c);
        const p2 = this.toScreen(halfW, line.m * halfW + line.c);

        ctx.save();
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
    }

    public drawParabola(parabola: ParabolaParams): void {
        const ctx = this.ctx;
        const halfH = this.height / 2 / this.scale + 1;
        const step = 0.05;

        ctx.save();
        ctx.strokeStyle = '#fb923c'; // 鮮やかなオレンジの破線
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();

        let first = true;
        for (let y = -halfH; y <= halfH; y += step) {
            const x = parabola.p * y * y + parabola.q * y + parabola.r;
            const s = this.toScreen(x, y);
            if (first) {
                ctx.moveTo(s.x, s.y);
                first = false;
            } else {
                ctx.lineTo(s.x, s.y);
            }
        }
        ctx.stroke();
        ctx.restore();
    }

    public drawIntersections(points: Point[]): void {
        const ctx = this.ctx;
        ctx.save();

        const margin = 28; // 画面端からの余白(px)

        points.forEach((pt, idx) => {
            const s = this.toScreen(pt.x, pt.y);
            const isOffscreen =
                s.x < 0 || s.x > this.width || s.y < 0 || s.y > this.height;

            if (!isOffscreen) {
                const mult = pt.multiplicity ?? 1;

                // 重解（接点）の場合は追加のパルス外輪を描画
                if (mult >= 2) {
                    ctx.strokeStyle = '#fb923c';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(s.x, s.y, 13, 0, Math.PI * 2);
                    ctx.stroke();
                }

                // 外側の光輪
                ctx.fillStyle = mult >= 2 ? 'rgba(251, 146, 60, 0.35)' : 'rgba(250, 204, 21, 0.25)';
                ctx.beginPath();
                ctx.arc(s.x, s.y, 14, 0, Math.PI * 2);
                ctx.fill();

                // コア点
                ctx.fillStyle = mult >= 2 ? '#fb923c' : '#facc15';
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(s.x, s.y, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // 座標ラベル（重解なら [×2] を表示）
                ctx.fillStyle = mult >= 2 ? '#fed7aa' : '#fef08a';
                ctx.font = '12px monospace';
                const multTag = mult >= 2 ? ` [×${mult} Tangent]` : '';
                ctx.fillText(
                    `P${idx + 1} (${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})${multTag}`,
                    s.x + 12,
                    s.y - 10
                );
            } else {
                // --- 画面外：画面端インジケーター描画 ---
                const cx = this.width / 2;
                const cy = this.height / 2;
                const dx = s.x - cx;
                const dy = s.y - cy;
                const angle = Math.atan2(dy, dx);

                // 画面中心から交点へのベクトルと、余白付き画面枠との交点を求める
                const maxW = cx - margin;
                const maxH = cy - margin;
                const scaleX = dx !== 0 ? Math.abs(maxW / dx) : Infinity;
                const scaleY = dy !== 0 ? Math.abs(maxH / dy) : Infinity;
                const t = Math.min(scaleX, scaleY);

                const ix = cx + dx * t;
                const iy = cy + dy * t;

                // 方向を示す三角形マーカー
                ctx.save();
                ctx.translate(ix, iy);
                ctx.rotate(angle);

                ctx.fillStyle = '#facc15';
                ctx.strokeStyle = '#0d1117';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(10, 0);
                ctx.lineTo(-7, -7);
                ctx.lineTo(-4, 0);
                ctx.lineTo(-7, 7);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                // ラベル（P1, P2...）を矢印の少し内側に表示
                const labelX = ix - Math.cos(angle) * 22;
                const labelY = iy - Math.sin(angle) * 22;
                ctx.fillStyle = '#fef08a';
                ctx.font = 'bold 11px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`P${idx + 1}`, labelX, labelY);
            }
        });

        ctx.restore();
    }

    public drawHUD(
        curve: EllipticCurveParams,
        line: LineParams,
        intersections: Point[],
        discriminant: number,
        parabola?: ParabolaParams
    ): void {
        const ctx = this.ctx;
        ctx.save();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '14px monospace';

        const secondEq = parabola
            ? `Parabola:       x = (${parabola.p.toFixed(2)})y² + (${parabola.q.toFixed(2)})y + (${parabola.r.toFixed(2)})`
            : `Line:           y = (${line.m.toFixed(2)})x + (${line.c.toFixed(2)})`;
        const maxLabel = parabola ? 'Bézout max 6' : 'Bézout max 3';

        const lines = [
            `Elliptic Curve: y² = x³ + (${curve.a.toFixed(2)})x + (${curve.b.toFixed(2)})`,
            secondEq,
            `Discriminant Δ: ${discriminant.toFixed(2)} ${discriminant > 0 ? '(2 Components / Loop)' : '(1 Component)'}`,
            `Real Intersections (${maxLabel}): ${intersections.length}`,
        ];

        lines.forEach((text, i) => {
            ctx.fillText(text, 20, 30 + i * 22);
        });
        ctx.restore();
    }

    /**
     * ドラッグ可能なコントロールハンドルを描画する
     */
    public drawHandles(
        handles: { pos: Point; color: string; label: string; isHovered: boolean }[]
    ): void {
        const ctx = this.ctx;
        ctx.save();

        for (const h of handles) {
            const s = this.toScreen(h.pos.x, h.pos.y);
            const radius = h.isHovered ? 10 : 7;

            // 外側のリング（ホバー時に大きく光る）
            ctx.beginPath();
            ctx.arc(s.x, s.y, radius + 4, 0, Math.PI * 2);
            ctx.strokeStyle = h.color;
            ctx.lineWidth = h.isHovered ? 2.5 : 1.5;
            ctx.stroke();

            // 内側の塗りつぶし
            ctx.beginPath();
            ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
            ctx.fillStyle = h.isHovered ? '#ffffff' : h.color;
            ctx.fill();

            // ラベル
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '11px monospace';
            ctx.fillText(h.label, s.x + 14, s.y + 4);
        }

        ctx.restore();
    }

    /**
     * ターゲット（緑）とトラップ（赤）を描画する
     */
    public drawNodes(
        nodes: TargetNode[],
        hitStates: boolean[],
        type: 'target' | 'trap',
        holdProgress = 0
    ): void {
        const ctx = this.ctx;
        ctx.save();

        nodes.forEach((node, i) => {
            const s = this.toScreen(node.pos.x, node.pos.y);
            const rPx = node.radius * this.scale;
            const isHit = hitStates[i];

            const baseColor = type === 'target' ? '#10b981' : '#ef4444'; // 緑 or 赤
            const glowColor = type === 'target' ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)';

            // ヒット時の塗りつぶしオーラ
            if (isHit) {
                ctx.beginPath();
                ctx.arc(s.x, s.y, rPx + 6, 0, Math.PI * 2);
                ctx.fillStyle = glowColor;
                ctx.fill();
            }

            // ターゲット円（点線または実線）
            ctx.beginPath();
            ctx.arc(s.x, s.y, rPx, 0, Math.PI * 2);
            ctx.strokeStyle = isHit ? '#ffffff' : baseColor;
            ctx.lineWidth = isHit ? 3 : 2;
            if (!isHit) ctx.setLineDash([4, 4]);
            ctx.stroke();
            ctx.setLineDash([]);

            // ホールド進行度ゲージ（ターゲットかつ進行中のみ表示）
            if (type === 'target' && holdProgress > 0) {
                const startAngle = -Math.PI / 2; // 12時の位置からスタート
                const endAngle = startAngle + Math.PI * 2 * Math.min(holdProgress, 1);

                ctx.beginPath();
                ctx.arc(s.x, s.y, rPx + 9, startAngle, endAngle);
                ctx.strokeStyle = '#34d399';
                ctx.lineWidth = 3.5;
                ctx.lineCap = 'round';
                ctx.stroke();
            }

            // ★追加：トラップ接触時の警告演出（広がる赤い波紋＋ラベル）
            if (type === 'trap' && isHit) {
                const pulse = (performance.now() % 800) / 800; // 0.8秒周期で0→1へループ
                const rippleRadius = rPx + 4 + pulse * 18;
                const alpha = 1 - pulse;

                ctx.beginPath();
                ctx.arc(s.x, s.y, rippleRadius, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(248, 113, 113, ${alpha.toFixed(2)})`;
                ctx.lineWidth = 2.5;
                ctx.stroke();

                ctx.fillStyle = '#fca5a5';
                ctx.font = 'bold 11px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'top';
                ctx.fillText('TRAP!', s.x, s.y + rPx + 8);
            }

            // 中心の小さな印（トラップは × マーク、ターゲットは小円）
            if (type === 'trap') {
                ctx.beginPath();
                ctx.moveTo(s.x - 5, s.y - 5);
                ctx.lineTo(s.x + 5, s.y + 5);
                ctx.moveTo(s.x + 5, s.y - 5);
                ctx.lineTo(s.x - 5, s.y + 5);
                ctx.strokeStyle = baseColor;
                ctx.lineWidth = 2;
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
                ctx.fillStyle = isHit ? '#ffffff' : baseColor;
                ctx.fill();
            }
            // 接線ターゲット（requiredMultiplicity >= 2）は内側に二重リングを描画
            if (type === 'target' && (node.requiredMultiplicity ?? 1) >= 2) {
                ctx.beginPath();
                ctx.arc(s.x, s.y, rPx * 0.62, 0, Math.PI * 2);
                ctx.strokeStyle = isHit ? '#ffffff' : '#34d399';
                ctx.lineWidth = 1.5;
                if (!isHit) ctx.setLineDash([3, 3]);
                ctx.stroke();
                ctx.setLineDash([]);
            }
        });
        ctx.restore();
    }
}
