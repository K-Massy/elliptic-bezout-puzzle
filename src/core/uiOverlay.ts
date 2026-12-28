import GUI from 'lil-gui';
import { WORLD1_STAGES, type StageData } from '../stages/world1';
import type { GameState } from './gameState';

const STORAGE_KEY = 'elliptic-bezout-cleared-ids';

export class UIOverlay {
    private stageSelectEl: HTMLSelectElement;
    private stageTitleEl: HTMLHeadingElement;
    private stageHintEl: HTMLParagraphElement;
    private clearBannerEl: HTMLDivElement;
    private clearTitleEl: HTMLDivElement;
    private nextStageBtnEl: HTMLButtonElement;
    private gui: GUI;
    private currentHint = '';
    private clearedIds: Set<number>;

    constructor(
        state: GameState,
        onNextStage: () => void,
        onResetStage: () => void,
        onSelectStage: (index: number) => void
    ) {
        this.clearedIds = this.loadClearedIds();

        const overlay = document.createElement('div');
        overlay.style.cssText = `
      position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
      text-align: center; color: #f8fafc; font-family: sans-serif;
      pointer-events: none; user-select: none; width: 90%; max-width: 680px;
    `;
        document.body.appendChild(overlay);

        // ステージ選択・タイトル・リセットボタンを横並びにするヘッダー行
        const headerRow = document.createElement('div');
        headerRow.style.cssText = `
      display: flex; align-items: center; justify-content: center;
      flex-wrap: wrap; gap: 10px; margin-bottom: 6px;
    `;
        overlay.appendChild(headerRow);

        // ステージセレクター（ドロップダウン）
        this.stageSelectEl = document.createElement('select');
        this.stageSelectEl.style.cssText = `
      pointer-events: auto; background: rgba(30, 41, 59, 0.9); color: #38bdf8;
      border: 1px solid #475569; border-radius: 6px; padding: 3px 8px;
      font-size: 12px; font-weight: bold; cursor: pointer; outline: none;
    `;
        WORLD1_STAGES.forEach((_, idx) => {
            const opt = document.createElement('option');
            opt.value = String(idx);
            this.stageSelectEl.appendChild(opt);
        });
        this.refreshStageOptions();
        this.stageSelectEl.addEventListener('change', () => {
            onSelectStage(Number(this.stageSelectEl.value));
        });
        headerRow.appendChild(this.stageSelectEl);

        this.stageTitleEl = document.createElement('h2');
        this.stageTitleEl.style.cssText = 'font-size: 18px; margin: 0; color: #38bdf8;';
        headerRow.appendChild(this.stageTitleEl);

        const resetBtn = document.createElement('button');
        resetBtn.textContent = 'Reset (R)';
        resetBtn.style.cssText = `
      pointer-events: auto; background: rgba(30, 41, 59, 0.85); color: #cbd5e1;
      border: 1px solid #475569; border-radius: 6px; padding: 3px 10px;
      font-size: 12px; cursor: pointer;
    `;
        resetBtn.addEventListener('click', onResetStage);
        headerRow.appendChild(resetBtn);

        this.stageHintEl = document.createElement('p');
        this.stageHintEl.style.cssText = 'font-size: 14px; color: #cbd5e1; margin-bottom: 12px;';
        overlay.appendChild(this.stageHintEl);

        // クリアバナー
        this.clearBannerEl = document.createElement('div');
        this.clearBannerEl.style.cssText = `
      display: none; background: rgba(15, 23, 42, 0.92); border: 2px solid #10b981;
      border-radius: 12px; padding: 18px 24px; pointer-events: auto;
      box-shadow: 0 0 28px rgba(16, 185, 129, 0.45);
    `;

        this.clearTitleEl = document.createElement('div');
        this.clearTitleEl.style.cssText = 'font-size: 22px; font-weight: bold; color: #34d399; margin-bottom: 10px;';
        this.clearBannerEl.appendChild(this.clearTitleEl);

        this.nextStageBtnEl = document.createElement('button');
        this.nextStageBtnEl.style.cssText = `
      background: #10b981; color: #0f172a; border: none; padding: 8px 20px;
      font-size: 14px; font-weight: bold; border-radius: 6px; cursor: pointer;
    `;
        this.nextStageBtnEl.addEventListener('click', onNextStage);
        this.clearBannerEl.appendChild(this.nextStageBtnEl);

        overlay.appendChild(this.clearBannerEl);

        // キーボードショートカット（R: リセット, H: デバッグGUI表示切替）
        window.addEventListener('keydown', (e) => {
            if (e.key === 'r' || e.key === 'R') {
                onResetStage();
            } else if (e.key === 'h' || e.key === 'H') {
                const isHidden = this.gui.domElement.style.display === 'none';
                this.gui.domElement.style.display = isHidden ? '' : 'none';
            }
        });

        this.gui = this.setupDebugGUI(state);
    }

    private loadClearedIds(): Set<number> {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return new Set();
            return new Set(JSON.parse(raw) as number[]);
        } catch {
            return new Set();
        }
    }

    private saveClearedIds(): void {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.clearedIds]));
        } catch {
            // localStorage制限環境では無視
        }
    }

    public resetProgress(): void {
        this.clearedIds.clear();
        localStorage.removeItem(STORAGE_KEY);
        this.refreshStageOptions();
    }

    private refreshStageOptions(): void {
        Array.from(this.stageSelectEl.options).forEach((opt, idx) => {
            const st = WORLD1_STAGES[idx];
            const baseLabel = st.title.split(':')[0] || `Stage ${idx + 1}`;
            opt.textContent = this.clearedIds.has(st.id) ? `✓ ${baseLabel}` : baseLabel;
        });
    }

    private setupDebugGUI(state: GameState): GUI {
        const gui = new GUI({ title: 'Parameters (Debug / H to toggle)' });
        gui.close();

        const curveFolder = gui.addFolder('Elliptic Curve');
        curveFolder.add(state.curveParams, 'a', -6, 4, 0.05).listen().onChange((v: number) => {
            state.curveCtrl.x = v;
        });
        curveFolder.add(state.curveParams, 'b', -5, 5, 0.05).listen().onChange((v: number) => {
            state.curveCtrl.y = v;
        });

        const lineFolder = gui.addFolder('Line');
        lineFolder.add(state.lineParams, 'm', -3, 3, 0.05).listen().onChange(() => state.syncHandlesFromLine());
        lineFolder.add(state.lineParams, 'c', -4, 4, 0.05).listen().onChange(() => state.syncHandlesFromLine());

        const parabolaFolder = gui.addFolder('Parabola');
        parabolaFolder.add(state.parabolaParams, 'p', -2, 2, 0.05).listen().onChange(() => state.syncHandlesFromParabola());
        parabolaFolder.add(state.parabolaParams, 'q', -2, 2, 0.05).listen().onChange(() => state.syncHandlesFromParabola());
        parabolaFolder.add(state.parabolaParams, 'r', -4, 4, 0.05).listen().onChange(() => state.syncHandlesFromParabola());

        // ★追加：クリア履歴のリセットボタン
        gui.add({ resetProgress: () => this.resetProgress() }, 'resetProgress').name('Reset Clear History');

        return gui;
    }

    public updateStage(stage: StageData, stageIndex = 0): void {
        this.stageSelectEl.value = String(stageIndex);
        this.stageTitleEl.textContent = stage.title;
        this.currentHint = stage.hint;
        this.stageHintEl.textContent = stage.hint;
        this.stageHintEl.style.color = '#cbd5e1';
        this.clearBannerEl.style.display = 'none';
    }

    public setTrapWarning(isTriggered: boolean): void {
        if (isTriggered) {
            this.stageHintEl.textContent = '⚠ トラップに接触中！交点をトラップから離してください';
            this.stageHintEl.style.color = '#f87171';
        } else {
            this.stageHintEl.textContent = this.currentHint;
            this.stageHintEl.style.color = '#cbd5e1';
        }
    }

    public showClear(stage: StageData, stageIndex: number): void {
        this.clearedIds.add(stage.id);
        this.saveClearedIds();
        this.refreshStageOptions();

        const isLastStage = stageIndex >= WORLD1_STAGES.length - 1;
        if (isLastStage) {
            this.clearTitleEl.innerHTML = `
                🎉 ALL STAGES CLEAR! 🎉<br>
                <span style="font-size: 13px; font-weight: normal; color: #cbd5e1;">
                    ベズーの定理（3×1=3, 重解, 3×2=6）の全ステージを制覇しました！
                </span>
            `;
            this.nextStageBtnEl.textContent = 'Play Again (from 1-1) ↺';
        } else {
            this.clearTitleEl.textContent = 'STAGE CLEAR!';
            this.nextStageBtnEl.textContent = 'Next Stage →';
        }

        this.clearBannerEl.style.display = 'block';
    }
}
