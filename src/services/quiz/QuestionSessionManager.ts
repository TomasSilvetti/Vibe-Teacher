import * as vscode from 'vscode';
import { AICodeInsertion } from '../../core/types/ExtensionState';
import { StateManager } from '../../core/config/StateManager';

/**
 * Represents a code fragment detected as AI-generated
 */
export interface CodeFragment {
    insertion: AICodeInsertion;
    filePath: string;
    timestamp: Date;
    used: boolean; // marca si ya se usó en esta sesión
}

/**
 * Manages the pool of accumulated code fragments and orchestrates question sessions
 */
export class QuestionSessionManager {
    private static instance: QuestionSessionManager;
    private fragmentPool: CodeFragment[] = [];
    private sessionTimeout: NodeJS.Timeout | undefined;
    private questionsAnswered: number = 0;
    private lastUsedFile: string = '';
    private readonly SESSION_IDLE_TIME = 5000; // 5 segundos de inactividad

    private _onSessionStarted = new vscode.EventEmitter<void>();
    public readonly onSessionStarted = this._onSessionStarted.event;

    private _onSessionEnded = new vscode.EventEmitter<void>();
    public readonly onSessionEnded = this._onSessionEnded.event;

    private _onNextFragmentReady = new vscode.EventEmitter<CodeFragment>();
    public readonly onNextFragmentReady = this._onNextFragmentReady.event;

    private constructor() {}

    public static getInstance(): QuestionSessionManager {
        if (!QuestionSessionManager.instance) {
            QuestionSessionManager.instance = new QuestionSessionManager();
        }
        return QuestionSessionManager.instance;
    }

    /**
     * Add a fragment to the pool
     */
    public addFragment(insertion: AICodeInsertion): void {
        const fragment: CodeFragment = {
            insertion,
            filePath: insertion.document,
            timestamp: new Date(),
            used: false
        };

        const fileKey = `${insertion.document}-${insertion.startLine}`;
        
        // Avoid duplicates
        const isDuplicate = this.fragmentPool.some(
            f => `${f.insertion.document}-${f.insertion.startLine}` === fileKey
        );

        if (isDuplicate) {
            console.log(`[QuestionSessionManager] 📋 Duplicado ignorado: ${fileKey}`);
            return;
        }

        this.fragmentPool.push(fragment);
        console.log(`[QuestionSessionManager] 📦 Fragmento agregado. Pool actual: ${this.fragmentPool.length}`);

        // Resetear timer de sesión
        this.resetSessionTimeout();
    }

    /**
     * Start a new question session
     */
    public async startSession(): Promise<void> {
        const stateManager = StateManager.getInstance();
        
        if (this.fragmentPool.length === 0) {
            console.log('[QuestionSessionManager] ⚠️  No hay fragmentos para iniciar sesión');
            return;
        }

        await stateManager.setQuestionSessionActive(true);
        this.questionsAnswered = 0;
        this.lastUsedFile = '';

        console.log(`[QuestionSessionManager] 🎯 Sesión iniciada con ${this.fragmentPool.length} fragmentos`);
        this._onSessionStarted.fire();

        // Obtener y emitir primer fragmento
        const firstFragment = this.getNextFragment();
        if (firstFragment) {
            this._onNextFragmentReady.fire(firstFragment);
        }
    }

    /**
     * Get the next fragment following priority rules
     */
    public getNextFragment(): CodeFragment | undefined {
        if (this.fragmentPool.length === 0) {
            return undefined;
        }

        // Obtener fragmentos no usados
        const unusedFragments = this.fragmentPool.filter(f => !f.used);
        
        if (unusedFragments.length === 0) {
            console.log('[QuestionSessionManager] ✅ Se han usado todos los fragmentos');
            return undefined;
        }

        let selectedFragment: CodeFragment;

        // Estrategia 1: Si tenemos un último archivo, intentar obtener del archivo diferente
        if (this.lastUsedFile) {
            const differentFileFragments = unusedFragments.filter(f => f.filePath !== this.lastUsedFile);
            if (differentFileFragments.length > 0) {
                const randomIdx = Math.floor(Math.random() * differentFileFragments.length);
                selectedFragment = differentFileFragments[randomIdx];
                console.log(`[QuestionSessionManager] 📂 Seleccionado fragmento de archivo diferente`);
            } else {
                // Estrategia 2: Si no hay archivos diferentes, usar del mismo (con más fragmentos)
                const randomIdx = Math.floor(Math.random() * unusedFragments.length);
                selectedFragment = unusedFragments[randomIdx];
                console.log(`[QuestionSessionManager] 📂 Usando fragmento del mismo archivo`);
            }
        } else {
            // Primera selección: aleatorio
            const randomIdx = Math.floor(Math.random() * unusedFragments.length);
            selectedFragment = unusedFragments[randomIdx];
            console.log(`[QuestionSessionManager] 📂 Primera selección: fragmento aleatorio`);
        }

        selectedFragment.used = true;
        this.lastUsedFile = selectedFragment.filePath;

        console.log(`[QuestionSessionManager] 📌 Fragmento seleccionado: ${selectedFragment.filePath}`);
        return selectedFragment;
    }

    /**
     * Mark a question as completed and decide whether to continue
     */
    public async completeQuestion(): Promise<boolean> {
        this.questionsAnswered++;

        const config = vscode.workspace.getConfiguration('vibeteacher');
        const questionsPerSession = config.get<'low' | 'medium' | 'high'>('questionsPerSession', 'medium');
        const questionsPerSessionMap = { low: 1, medium: 2, high: 3 };
        const targetQuestions = questionsPerSessionMap[questionsPerSession];

        console.log(`[QuestionSessionManager] ✅ Pregunta completada: ${this.questionsAnswered}/${targetQuestions}`);

        // Verificar si se alcanzó el límite
        if (this.questionsAnswered >= targetQuestions) {
            console.log('[QuestionSessionManager] 🎉 Sesión completada: límite de preguntas alcanzado');
            await this.endSession();
            return false;
        }

        // Intentar obtener siguiente fragmento
        const nextFragment = this.getNextFragment();
        if (nextFragment) {
            console.log('[QuestionSessionManager] ➡️  Continuando con siguiente fragmento');
            this._onNextFragmentReady.fire(nextFragment);
            return true;
        } else {
            console.log('[QuestionSessionManager] ⚠️  No hay más fragmentos disponibles');
            const message = `Solo se pudieron generar ${this.questionsAnswered} pregunta${this.questionsAnswered > 1 ? 's' : ''} (solo ${this.fragmentPool.length} fragmento${this.fragmentPool.length > 1 ? 's' : ''} detectado${this.fragmentPool.length > 1 ? 's' : ''})`;
            vscode.window.showInformationMessage(message);
            await this.endSession();
            return false;
        }
    }

    /**
     * End the current session
     */
    public async endSession(): Promise<void> {
        const stateManager = StateManager.getInstance();
        await stateManager.setQuestionSessionActive(false);

        // Limpiar pool
        this.fragmentPool = [];
        this.questionsAnswered = 0;
        this.lastUsedFile = '';

        console.log('[QuestionSessionManager] 🛑 Sesión finalizada');
        this._onSessionEnded.fire();
    }

    /**
     * Reset the session timeout
     */
    private resetSessionTimeout(): void {
        // Limpiar timer existente
        if (this.sessionTimeout) {
            clearTimeout(this.sessionTimeout);
        }

        // Solo iniciar timer si no hay sesión activa
        const stateManager = StateManager.getInstance();
        if (stateManager.isQuestionSessionActive) {
            return;
        }

        // Configurar nuevo timer
        this.sessionTimeout = setTimeout(() => {
            console.log(`[QuestionSessionManager] ⏱️  Tiempo de inactividad alcanzado (${this.SESSION_IDLE_TIME}ms)`);
            this.startSession().catch(err => {
                console.error('[QuestionSessionManager] Error iniciando sesión:', err);
            });
        }, this.SESSION_IDLE_TIME);

        console.log(`[QuestionSessionManager] ⏳ Temporizador de sesión: ${this.SESSION_IDLE_TIME}ms`);
    }

    /**
     * Get current session stats
     */
    public getSessionStats(): { fragmentsInPool: number; questionsAnswered: number; lastUsedFile: string } {
        return {
            fragmentsInPool: this.fragmentPool.length,
            questionsAnswered: this.questionsAnswered,
            lastUsedFile: this.lastUsedFile
        };
    }

    /**
     * Reset the session (useful when extension deactivates)
     */
    public async reset(): Promise<void> {
        if (this.sessionTimeout) {
            clearTimeout(this.sessionTimeout);
        }
        this.fragmentPool = [];
        this.questionsAnswered = 0;
        this.lastUsedFile = '';
    }

    /**
     * Dispose resources
     */
    public dispose(): void {
        if (this.sessionTimeout) {
            clearTimeout(this.sessionTimeout);
        }
        this._onSessionStarted.dispose();
        this._onSessionEnded.dispose();
        this._onNextFragmentReady.dispose();
    }
}
