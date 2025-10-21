import * as vscode from 'vscode';

/**
 * Manages the global state of the VibeTeacher extension
 */
export class StateManager {
    private static instance: StateManager;
    private context: vscode.ExtensionContext;
    private _isActive: boolean = false;
    private _onStateChange = new vscode.EventEmitter<boolean>();
    public readonly onStateChange = this._onStateChange.event;

    private constructor(context: vscode.ExtensionContext) {
        this.context = context;
        // Load persisted state
        this._isActive = this.context.workspaceState.get('vibeteacher.isActive', false);
    }

    public static initialize(context: vscode.ExtensionContext): StateManager {
        if (!StateManager.instance) {
            StateManager.instance = new StateManager(context);
        }
        return StateManager.instance;
    }

    public static getInstance(): StateManager {
        if (!StateManager.instance) {
            throw new Error('StateManager not initialized. Call initialize() first.');
        }
        return StateManager.instance;
    }

    /**
     * Get the current active state
     */
    public get isActive(): boolean {
        return this._isActive;
    }

    /**
     * Set the active state and persist it
     */
    public async setActive(active: boolean): Promise<void> {
        if (this._isActive !== active) {
            this._isActive = active;
            await this.context.workspaceState.update('vibeteacher.isActive', active);
            this._onStateChange.fire(active);
            
            // Show notification
            if (active) {
                vscode.window.showInformationMessage('VibeTeacher activado');
            } else {
                vscode.window.showInformationMessage('VibeTeacher desactivado');
            }
        }
    }

    /**
     * Toggle the active state
     */
    public async toggle(): Promise<void> {
        await this.setActive(!this._isActive);
    }

    /**
     * Get the question session active state
     */
    public get isQuestionSessionActive(): boolean {
        return this.context.workspaceState.get('vibeteacher.isQuestionSessionActive', false);
    }

    /**
     * Set the question session active state
     */
    public async setQuestionSessionActive(active: boolean): Promise<void> {
        await this.context.workspaceState.update('vibeteacher.isQuestionSessionActive', active);
    }

    /**
     * Dispose resources
     */
    public dispose(): void {
        this._onStateChange.dispose();
    }
}

