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

const ui = new UIOverlay(
    state,
    () => {
        state.loadStage(state.currentStageIndex + 1);
        ui.updateStage(state.currentStage, state.currentStageIndex);
    },
    () => {
        state.resetStage();
        ui.updateStage(state.currentStage, state.currentStageIndex);
    },
    (index: number) => {
        state.loadStage(index);
        ui.updateStage(state.currentStage, state.currentStageIndex);
    }
);

// 初回ロード時の呼び出しも同様に更新してください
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
    ui.setTrapWarning(!state.isCleared && trapHits.some(Boolean));

    if (justCleared) {
        input.dragging = null;
        ui.showClear();
    }

    renderer.clear();
    renderer.drawGrid();
    renderer.drawEllipticCurve(state.curveParams);
    if (state.isParabolaStage) {
        renderer.drawParabola(state.parabolaParams);
    } else {
        renderer.drawLine(state.lineParams);
    }

    const holdProgress = state.isCleared ? 1 : state.holdTimer / state.requiredHoldTime;
    renderer.drawNodes(state.currentStage.targets, targetHits, 'target', holdProgress);
    renderer.drawNodes(state.currentStage.traps, trapHits, 'trap');

    renderer.drawIntersections(intersections);
    renderer.drawHandles(input.getActiveHandles());
    renderer.drawHUD(
        state.curveParams,
        state.lineParams,
        intersections,
        discriminant,
        state.isParabolaStage ? state.parabolaParams : undefined
    );

    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
