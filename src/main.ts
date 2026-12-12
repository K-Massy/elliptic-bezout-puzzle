import './style.css';
import { GameState } from './core/gameState';
import { InputHandler } from './core/inputHandler';
import { UIOverlay } from './core/uiOverlay';
import { CanvasRenderer } from './renderer/canvasRenderer';

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const renderer = new CanvasRenderer(canvas);
const state = new GameState();
const input = new InputHandler(canvas, renderer, state);

const ui = new UIOverlay(state, () => {
    startStage(state.currentStageIndex + 1);
});

function startStage(index: number) {
    state.loadStage(index);
    ui.updateStage(state.currentStage);
}

startStage(0);

let lastTime = performance.now();

function loop(now: number) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    const { intersections, discriminant, targetHits, trapHits, justCleared } = state.evaluate(dt);

    if (justCleared) {
        input.dragging = null;
        ui.showClear();
    }

    renderer.clear();
    renderer.drawGrid();
    renderer.drawEllipticCurve(state.curveParams);
    renderer.drawLine(state.lineParams);
    renderer.drawNodes(state.currentStage.targets, targetHits, 'target');
    renderer.drawNodes(state.currentStage.traps, trapHits, 'trap');
    renderer.drawIntersections(intersections);
    renderer.drawHandles(input.getActiveHandles());
    renderer.drawHUD(state.curveParams, state.lineParams, intersections, discriminant);

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
