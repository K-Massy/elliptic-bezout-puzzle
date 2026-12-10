import './style.css';
import GUI from 'lil-gui';
import {
    type EllipticCurveParams,
    type LineParams,
    type Point,
    calcDiscriminant,
    findLineIntersections,
} from './math/ellipticCurve';
import { CanvasRenderer } from './renderer/canvasRenderer';

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const renderer = new CanvasRenderer(canvas);

// 初期パラメータ
const curveParams: EllipticCurveParams = {
    a: -3.0,
    b: 1.0,
};

const lineParams: LineParams = {
    m: 0.4,
    c: 0.5,
};

// 直線を操作するための2つの制御点（x = -2 と x = 2 上に配置）
const lineCtrl1: Point = { x: -2.0, y: lineParams.m * -2.0 + lineParams.c };
const lineCtrl2: Point = { x: 2.0, y: lineParams.m * 2.0 + lineParams.c };

// 楕円曲線の係数 (a, b) を直感的に動かすための制御点
const curveCtrl: Point = { x: curveParams.a, y: curveParams.b };

// ドラッグ状態管理
type DragTarget = 'line1' | 'line2' | 'curve' | null;
let dragging: DragTarget = null;
let hovered: DragTarget = null;

// デバッグ用GUI（マウス操作とリアルタイム同期）
const gui = new GUI({ title: 'Parameters' });
const curveFolder = gui.addFolder('Elliptic Curve (y² = x³ + ax + b)');
curveFolder.add(curveParams, 'a', -6, 4, 0.05).name('a').listen().onChange((v: number) => {
    curveCtrl.x = v;
});
curveFolder.add(curveParams, 'b', -5, 5, 0.05).name('b').listen().onChange((v: number) => {
    curveCtrl.y = v;
});

const lineFolder = gui.addFolder('Line (y = mx + c)');
lineFolder.add(lineParams, 'm', -3, 3, 0.05).name('m (slope)').listen().onChange(syncHandlesFromLine);
lineFolder.add(lineParams, 'c', -4, 4, 0.05).name('c (intercept)').listen().onChange(syncHandlesFromLine);

// 2つの制御点から直線の傾き m と切片 c を計算
function updateLineFromHandles() {
    const dx = lineCtrl2.x - lineCtrl1.x;
    if (Math.abs(dx) < 0.05) return; // 垂直になりすぎるのを防止
    lineParams.m = (lineCtrl2.y - lineCtrl1.y) / dx;
    lineParams.c = lineCtrl1.y - lineParams.m * lineCtrl1.x;
}

// スライダー操作時に制御点の位置を合わせる
function syncHandlesFromLine() {
    lineCtrl1.y = lineParams.m * lineCtrl1.x + lineParams.c;
    lineCtrl2.y = lineParams.m * lineCtrl2.x + lineParams.c;
}

// マウス位置から一番近いハンドルを判定（ピクセル距離 20px 以内）
function hitTest(sx: number, sy: number): DragTarget {
    const targets: { id: DragTarget; pos: Point }[] = [
        { id: 'line1', pos: lineCtrl1 },
        { id: 'line2', pos: lineCtrl2 },
        { id: 'curve', pos: curveCtrl },
    ];

    for (const t of targets) {
        const screenPos = renderer.toScreen(t.pos.x, t.pos.y);
        const dist = Math.hypot(sx - screenPos.x, sy - screenPos.y);
        if (dist <= 20) return t.id;
    }
    return null;
}

// マウスイベント登録
canvas.addEventListener('pointerdown', (e) => {
    const target = hitTest(e.clientX, e.clientY);
    if (target) {
        dragging = target;
        canvas.setPointerCapture(e.pointerId);
    }
});

canvas.addEventListener('pointermove', (e) => {
    if (!dragging) {
        hovered = hitTest(e.clientX, e.clientY);
        canvas.style.cursor = hovered ? 'grab' : 'default';
        return;
    }

    canvas.style.cursor = 'grabbing';
    const mathPos = renderer.toMath(e.clientX, e.clientY);

    if (dragging === 'line1') {
        lineCtrl1.x = mathPos.x;
        lineCtrl1.y = mathPos.y;
        updateLineFromHandles();
    } else if (dragging === 'line2') {
        lineCtrl2.x = mathPos.x;
        lineCtrl2.y = mathPos.y;
        updateLineFromHandles();
    } else if (dragging === 'curve') {
        curveCtrl.x = Math.max(-6, Math.min(4, mathPos.x));
        curveCtrl.y = Math.max(-5, Math.min(5, mathPos.y));
        curveParams.a = curveCtrl.x;
        curveParams.b = curveCtrl.y;
    }
});

canvas.addEventListener('pointerup', (e) => {
    if (dragging) {
        dragging = null;
        canvas.releasePointerCapture(e.pointerId);
        canvas.style.cursor = hovered ? 'grab' : 'default';
    }
});

// メインループ
function loop() {
    renderer.clear();
    renderer.drawGrid();

    const intersections = findLineIntersections(curveParams, lineParams);
    const discriminant = calcDiscriminant(curveParams);

    renderer.drawEllipticCurve(curveParams);
    renderer.drawLine(lineParams);
    renderer.drawIntersections(intersections);

    // 操作用ハンドルの描画
    renderer.drawHandles([
        { pos: lineCtrl1, color: '#f472b6', label: 'Line A', isHovered: hovered === 'line1' || dragging === 'line1' },
        { pos: lineCtrl2, color: '#f472b6', label: 'Line B', isHovered: hovered === 'line2' || dragging === 'line2' },
        { pos: curveCtrl, color: '#38bdf8', label: 'Curve (a, b)', isHovered: hovered === 'curve' || dragging === 'curve' },
    ]);

    renderer.drawHUD(curveParams, lineParams, intersections, discriminant);

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
