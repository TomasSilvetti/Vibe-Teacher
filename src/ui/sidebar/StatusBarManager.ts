import * as vscode from 'vscode';
import { ExtensionStatus } from '../../core/types/ExtensionState';
import { StateManager } from '../../core/config/StateManager';

/**
 * Manages the status bar item that shows the extension state
 */
export class StatusBarManager {
    private statusBarItem: vscode.StatusBarItem;
    private currentStatus: ExtensionStatus = ExtensionStatus.Inactive;

    constructor(private context: vscode.ExtensionContext) {
        this.statusBarItem = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right,
            100
        );
        this.statusBarItem.command = 'vibeteacher.toggleActivation';
        this.context.subscriptions.push(this.statusBarItem);
        
        // Initialize with current state
        const stateManager = StateManager.getInstance();
        this.updateStatus(stateManager.isActive ? ExtensionStatus.Active : ExtensionStatus.Inactive);
        
        // Listen to state changes
        stateManager.onStateChange((isActive) => {
            this.updateStatus(isActive ? ExtensionStatus.Active : ExtensionStatus.Inactive);
        });
        
        this.statusBarItem.show();
    }

    /**
     * Update the status bar with a new status
     */
    public updateStatus(status: ExtensionStatus): void {
        this.currentStatus = status;
        
        switch (status) {
            case ExtensionStatus.Active:
                this.statusBarItem.text = '$(check-all) VibeTeacher';
                this.statusBarItem.tooltip = 'VibeTeacher está activo y monitoreando código IA';
                this.statusBarItem.backgroundColor = undefined;
                break;
                
            case ExtensionStatus.Inactive:
                this.statusBarItem.text = '$(circle-slash) VibeTeacher';
                this.statusBarItem.tooltip = 'VibeTeacher está inactivo. Click para activar';
                this.statusBarItem.backgroundColor = undefined;
                break;
                
            case ExtensionStatus.Processing:
                this.statusBarItem.text = '$(loading~spin) VibeTeacher';
                this.statusBarItem.tooltip = 'Procesando código detectado...';
                this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
                break;
                
            case ExtensionStatus.QuestionActive:
                this.statusBarItem.text = '$(question) VibeTeacher';
                this.statusBarItem.tooltip = 'Pregunta activa - Responde en el editor';
                this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.prominentBackground');
                break;
                
            case ExtensionStatus.Error:
                this.statusBarItem.text = '$(warning) VibeTeacher';
                this.statusBarItem.tooltip = 'Error en VibeTeacher - Revisa la configuración';
                this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
                break;
        }
    }

    /**
     * Get the current status
     */
    public getStatus(): ExtensionStatus {
        return this.currentStatus;
    }

    /**
     * Dispose the status bar item
     */
    public dispose(): void {
        this.statusBarItem.dispose();
    }
}

