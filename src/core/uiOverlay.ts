import GUI from 'lil-gui';
import { WORLD1_STAGES, type StageData } from '../stages/world1'; // ★WORLD1_STAGESを追加
import type { GameState } from './gameState';

export class UIOverlay {
    private stageSelectEl: HTMLSelectElement; // ★追加
    private stageTitleEl: HTMLHeadingElement;
    private stageHintEl: HTMLParagraphElement;
    private clearBannerEl: HTMLDivElement;
    private currentHint = '';

    constructor(
        state: GameState,
        onNextStage: () => void,
        onResetStage: () => void,
        onSelectStage: (index: number) => void // ★追加
    ) {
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

        // ★追加：ステージセレクター（ドロップダウン）
        this.stageSelectEl = document.createElement('select');
        this.stageSelectEl.style.cssText = `
      pointer-events: auto; background: rgba(30, 41, 59, 0.9); color: #38bdf8;
      border: 1px solid #475569; border-radius: 6px; padding: 3px 8px;
      font-size: 12px; font-weight: bold; cursor: pointer; outline: none;
    `;
        WORLD1_STAGES.forEach((st, idx) => {
            const opt = document.createElement('option');
            opt.value = String(idx);
            // タイトルから "1-1" などのステージ番号部分を抽出して表示
            opt.textContent = st.title.split(':')[0] || `Stage ${idx + 1}`;
            this.stageSelectEl.appendChild(opt);
        });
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

        this.clearBannerEl = document.createElement('div');
        this.clearBannerEl.style.cssText = `
      display: none; background: rgba(15, 23, 42, 0.9); border: 2px solid #10b981;
      border-radius: 12px; padding: 16px 24px; pointer-events: auto;
      box-shadow: 0 0 25px rgba(16, 185, 129, 0.4);
    `;
        this.clearBannerEl.innerHTML = `
      <div style="font-size: 22px; font-weight: bold; color: #34d399; margin-bottom: 10px;">
        STAGE CLEAR!
      </div>
      <button id="next-stage-btn" style="
        background: #10b981; color: #0f172a; border: none; padding: 8px 20px;
        font-size: 14px; font-weight: bold; border-radius: 6px; cursor: pointer;
      ">Next Stage →</button>
    `;
        overlay.appendChild(this.clearBannerEl);

        document.getElementById('next-stage-btn')?.addEventListener('click', onNextStage);

        window.addEventListener('keydown', (e) => {
            if (e.key === 'r' || e.key === 'R') {
                onResetStage();
            }
        });

        this.setupDebugGUI(state);
    }

    private setupDebugGUI(state: GameState): void {
        const gui = new GUI({ title: 'Parameters (Debug)' });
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
    }

    public updateStage(stage: StageData, stageIndex = 0): void { // ★stageIndex引数を追加
        this.stageSelectEl.value = String(stageIndex); // ★ドロップダウンの表示を同期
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

    public showClear(): void {
        this.clearBannerEl.style.display = 'block';
    }
}
