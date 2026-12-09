import './style.css';
import GUI from 'lil-gui';
import {
    type EllipticCurveParams,
    type LineParams,
    calcDiscriminant,
    findLineIntersections,
} from './math/ellipticCurve';
import { CanvasRenderer } from './renderer/canvasRenderer';

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const renderer = new CanvasRenderer(canvas);

// 初期パラメータ（交点が3つ綺麗に出る設定）
const curveParams: EllipticCurveParams = {
    a: -3.0,
    b: 1.0,
};

const lineParams: LineParams = {
    m: 0.4,
    c: 0.5,
};

// デバッグ・実験用スライダーUI
const gui = new GUI({ title: 'Parameters' });
const curveFolder = gui.addFolder('Elliptic Curve (y² = x³ + ax + b)');
curveFolder.add(curveParams, 'a', -6, 4, 0.05).name('a');
curveFolder.add(curveParams, 'b', -5, 5, 0.05).name('b');

const lineFolder = gui.addFolder('Line (y = mx + c)');
lineFolder.add(lineParams, 'm', -3, 3, 0.05).name('m (slope)');
lineFolder.add(lineParams, 'c', -4, 4, 0.05).name('c (intercept)');

function loop() {
    renderer.clear();
    renderer.drawGrid();

    const intersections = findLineIntersections(curveParams, lineParams);
    const discriminant = calcDiscriminant(curveParams);

    renderer.drawEllipticCurve(curveParams);
    renderer.drawLine(lineParams);
    renderer.drawIntersections(intersections);
    renderer.drawHUD(curveParams, lineParams, intersections, discriminant);

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
