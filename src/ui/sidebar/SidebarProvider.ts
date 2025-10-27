import * as vscode from 'vscode';
import { StateManager } from '../../core/config/StateManager';
import { ExtensionStatus } from '../../core/types/ExtensionState';
import { ActiveChallenge } from '../../services/quiz/AnnotationChallenge';
import { ProgressStorage } from '../../data/storage/ProgressStorage';

/**
 * Provides the sidebar webview for VibeTeacher
 */
export class SidebarProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'vibeteacher.sidebar';
    private _view?: vscode.WebviewView;
    private currentChallenge?: ActiveChallenge;
    private progressStorage: ProgressStorage;
    private studyWalkthroughDetector?: any; // Will be StudyWalkthroughDetector
    private studyWalkthroughManager?: any; // Will be StudyWalkthroughManager
    private isStudyWalkthroughEnabled: boolean = false;
    private studyPortionCount: number = 0;
    private _isReviewModeEnabled: boolean = false;
    private walkthroughProgress?: { current: number; total: number; isFirst: boolean; isLast: boolean };
    private _cachedPortionMode: string = 'all';

    constructor(
        private readonly context: vscode.ExtensionContext,
        private readonly statusBarManager: any, // Will be StatusBarManager
        private readonly annotationChallenge: any // Will be AnnotationChallenge
    ) {
        this.progressStorage = new ProgressStorage(context);
    }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ): void {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this.context.extensionUri]
        };

        webviewView.webview.html = this.getHtmlContent(webviewView.webview);

        // Inicializar caché de configuración de modo de porciones
        const config = vscode.workspace.getConfiguration('vibeteacher');
        this._cachedPortionMode = config.get('studyPortionMode', 'all');

        // Handle messages from the webview
        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.type) {
                case 'toggleActivation':
                    await this.handleToggleActivation();
                    break;
                case 'getState':
                    await this.sendStateUpdate();
                    break;
                case 'validateAnswer':
                    await this.handleValidateAnswer();
                    break;
                case 'updateConfig':
                    await this.handleConfigUpdate(message.config);
                    break;
                case 'toggleStudyWalkthrough':
                    await this.handleToggleStudyWalkthrough();
                    break;
                case 'startWalkthrough':
                    await this.handleStartWalkthrough();
                    break;
                case 'nextFragment':
                    await this.handleNextFragment();
                    break;
                case 'previousFragment':
                    await this.handlePreviousFragment();
                    break;
                case 'finishWalkthrough':
                    await this.handleFinishWalkthrough();
                    break;
                case 'toggleReviewMode':
                    await this.handleToggleReviewMode();
                    break;
                case 'togglePortionMode':
                    await this.handleTogglePortionMode(message.mode);
                    break;
            }
        });

        // Send initial state
        this.sendStateUpdate();

        // Listen to state changes
        StateManager.getInstance().onStateChange(() => {
            this.sendStateUpdate();
        });

        // Escuchar cambios de configuración externos
        this.context.subscriptions.push(
            vscode.workspace.onDidChangeConfiguration((e) => {
                if (e.affectsConfiguration('vibeteacher.studyPortionMode')) {
                    // Solo actualizar si no hay walkthrough activo
                    if (!this.studyWalkthroughManager?.isWalkthroughActive?.()) {
                        const config = vscode.workspace.getConfiguration('vibeteacher');
                        this._cachedPortionMode = config.get('studyPortionMode', 'all');
                        this.sendStateUpdate();
                    }
                }
            })
        );
    }

    private async handleToggleActivation(): Promise<void> {
        const stateManager = StateManager.getInstance();
        await stateManager.toggle();
    }

    private async handleValidateAnswer(): Promise<void> {
        if (this.currentChallenge) {
            await vscode.commands.executeCommand('vibeteacher.validateAnswer');
            // Update stats after validation
            setTimeout(() => this.sendStateUpdate(), 500);
        }
    }

    private async handleConfigUpdate(config: any): Promise<void> {
        const vsConfig = vscode.workspace.getConfiguration('vibeteacher');
        if (config.difficulty) {
            await vsConfig.update('difficulty', config.difficulty, vscode.ConfigurationTarget.Global);
        }
        if (config.quizFrequency) {
            await vsConfig.update('quizFrequency', config.quizFrequency, vscode.ConfigurationTarget.Global);
        }
        vscode.window.showInformationMessage('Configuración actualizada');
    }

    private async handleToggleStudyWalkthrough(): Promise<void> {
        if (!this.studyWalkthroughDetector) {
            vscode.window.showWarningMessage('Study Walkthrough no está disponible');
            return;
        }

        // Exclusión mutua: al activar Study Walkthrough, desactivar Review Mode
        if (!this.isStudyWalkthroughEnabled && this._isReviewModeEnabled) {
            this._isReviewModeEnabled = false;
            vscode.window.showInformationMessage('Review Mode desactivado (Study Walkthrough activado)');
        }

        this.isStudyWalkthroughEnabled = !this.isStudyWalkthroughEnabled;
        
        if (this.isStudyWalkthroughEnabled) {
            this.studyWalkthroughDetector.enableDetection();
            vscode.window.showInformationMessage('Study Walkthrough activado - comenzando a detectar fragmentos');
        } else {
            this.studyWalkthroughDetector.disableDetection();
            vscode.window.showInformationMessage('Study Walkthrough desactivado');
        }

        await this.sendStateUpdate();
    }

    private async handleToggleReviewMode(): Promise<void> {
        // Exclusión mutua: al activar Review Mode, desactivar Study Walkthrough
        if (!this._isReviewModeEnabled && this.isStudyWalkthroughEnabled) {
            this.isStudyWalkthroughEnabled = false;
            if (this.studyWalkthroughDetector) {
                this.studyWalkthroughDetector.disableDetection();
            }
            vscode.window.showInformationMessage('Study Walkthrough desactivado (Review Mode activado)');
        }

        // Toggle Review Mode
        this._isReviewModeEnabled = !this._isReviewModeEnabled;
        
        if (this._isReviewModeEnabled) {
            vscode.window.showInformationMessage('Review Mode activado - detectando código generado por IA');
        } else {
            vscode.window.showInformationMessage('Review Mode desactivado');
        }

        await this.sendStateUpdate();
    }

    private async handleStartWalkthrough(): Promise<void> {
        if (!this.studyWalkthroughDetector) {
            vscode.window.showWarningMessage('Study Walkthrough no está disponible');
            return;
        }

        const fragments = this.studyWalkthroughDetector.getDetectedFragments();
        
        if (fragments.length === 0) {
            vscode.window.showWarningMessage('No hay fragmentos detectados para iniciar el estudio');
            return;
        }

        try {
            await this.studyWalkthroughManager.startWalkthrough(fragments);
            console.log('[SidebarProvider] ✅ Walkthrough iniciado con fragmentos');
        } catch (error) {
            console.error('[SidebarProvider] Error starting walkthrough:', error);
            vscode.window.showErrorMessage('Error iniciando el estudio');
        }
    }

    /**
     * Asigna el detector de Study Walkthrough
     */
    public setStudyWalkthroughDetector(detector: any): void {
        this.studyWalkthroughDetector = detector;
        
        // Escuchar cambios de estado de detección
        if (detector && detector.onDetectionStateChanged) {
            detector.onDetectionStateChanged((state: any) => {
                this.studyPortionCount = state.portionCount;
                this.sendStateUpdate();
            });
        }
    }

    /**
     * Asigna el manager de Study Walkthrough
     */
    public setStudyWalkthroughManager(manager: any): void {
        this.studyWalkthroughManager = manager;
        
        // Escuchar cambios de estado del walkthrough
        if (manager && manager.onWalkthroughStateChanged) {
            manager.onWalkthroughStateChanged((state: any) => {
                this.walkthroughProgress = {
                    current: state.currentIndex + 1,
                    total: state.totalSteps,
                    isFirst: state.currentIndex === 0,
                    isLast: state.currentIndex === state.totalSteps - 1
                };
                this.sendStateUpdate();
            });
        }
    }

    private async handleNextFragment(): Promise<void> {
        if (this.studyWalkthroughManager) {
            await vscode.commands.executeCommand('vibeteacher.nextStep');
        }
    }

    private async handlePreviousFragment(): Promise<void> {
        if (this.studyWalkthroughManager) {
            await vscode.commands.executeCommand('vibeteacher.previousStep');
        }
    }

    private async handleFinishWalkthrough(): Promise<void> {
        if (this.studyWalkthroughManager) {
            await vscode.commands.executeCommand('vibeteacher.finishWalkthrough');
        }
    }

    private async handleTogglePortionMode(mode?: string): Promise<void> {
        if (!mode) {
            return;
        }
        
        // Actualizar caché local PRIMERO
        this._cachedPortionMode = mode;
        
        // Luego actualizar VSCode settings para persistencia
        const config = vscode.workspace.getConfiguration('vibeteacher');
        await config.update('studyPortionMode', mode, vscode.ConfigurationTarget.Global);
        
        // Enviar actualización de estado
        await this.sendStateUpdate();
        
        console.log(`[SidebarProvider] Portion mode changed to: ${mode}`);
    }

    /**
     * Actualiza la UI del walkthrough en el sidebar
     */
    public async updateWalkthroughUI(): Promise<void> {
        await this.sendStateUpdate();
    }

    private async sendStateUpdate(): Promise<void> {
        if (this._view) {
            const stateManager = StateManager.getInstance();
            const config = vscode.workspace.getConfiguration('vibeteacher');
            
            // Sincronizar caché con settings solo si no hay walkthrough activo
            if (!this.studyWalkthroughManager?.isWalkthroughActive?.()) {
                this._cachedPortionMode = config.get('studyPortionMode', 'all');
            }
            
            this._view.webview.postMessage({
                type: 'stateUpdate',
                isActive: stateManager.isActive,
                hasActiveChallenge: !!this.currentChallenge,
                challenge: this.currentChallenge ? {
                    question: this.currentChallenge.question,
                    lines: this.currentChallenge.highlightedLines
                } : null,
                studyWalkthrough: {
                    isEnabled: this.isStudyWalkthroughEnabled,
                    fragmentCount: this.studyPortionCount,
                    isWalkthroughActive: this.studyWalkthroughManager?.isWalkthroughActive?.() ?? false,
                    progress: this.walkthroughProgress,
                    currentFile: this.studyWalkthroughManager?.getCurrentStep?.()?.parentFragment?.filePath
                },
                reviewMode: {
                    isEnabled: this._isReviewModeEnabled
                },
                config: {
                    difficulty: config.get('difficulty', 'medium'),
                    frequency: config.get('quizFrequency', 'medium'),
                    studyPortionMode: this._cachedPortionMode
                }
            });
        }
    }

    public updateCurrentChallenge(challenge?: ActiveChallenge): void {
        this.currentChallenge = challenge;
        this.sendStateUpdate();
    }

    /**
     * Refresh statistics display
     */
    public async refreshStats(): Promise<void> {
        await this.sendStateUpdate();
    }

    /**
     * Check if Review Mode is enabled
     */
    public isReviewModeEnabled(): boolean {
        return this._isReviewModeEnabled;
    }

    private getHtmlContent(webview: vscode.Webview): string {
        const styleUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this.context.extensionUri, 'src', 'ui', 'styles', 'sidebar.css')
        );

        return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VibeTeacher</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: var(--vscode-font-family);
            font-size: var(--vscode-font-size);
            color: var(--vscode-foreground);
            background-color: var(--vscode-sidebar-background);
            padding: 16px;
        }

        .header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 24px;
            padding-bottom: 16px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }

        .logo-section {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .logo {
            width: 32px;
            height: 32px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
            transition: all 0.3s ease;
        }

        .logo.active {
            background: linear-gradient(135deg, #9333ea 0%, #c084fc 100%);
            box-shadow: 0 0 12px rgba(147, 51, 234, 0.3);
        }

        .logo.inactive {
            background: var(--vscode-button-secondaryBackground);
            opacity: 0.5;
        }

        .title {
            font-size: 18px;
            font-weight: 600;
        }

        .toggle-container {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-bottom: 24px;
            padding: 16px;
            background: var(--vscode-editor-background);
            border-radius: 8px;
            border: 1px solid var(--vscode-panel-border);
        }

        .toggle-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }

        .toggle-label {
            font-weight: 500;
            font-size: 14px;
            flex: 1;
            min-width: 0;
        }

        .toggle-switch {
            position: relative;
            width: 48px;
            height: 24px;
            background: var(--vscode-button-secondaryBackground);
            border-radius: 12px;
            cursor: pointer;
            transition: background 0.3s ease;
            flex-shrink: 0;
        }

        .toggle-switch.active {
            background: linear-gradient(135deg, #9333ea 0%, #c084fc 100%);
        }

        .toggle-slider {
            position: absolute;
            top: 2px;
            left: 2px;
            width: 20px;
            height: 20px;
            background: white;
            border-radius: 50%;
            transition: transform 0.3s ease;
        }

        .toggle-switch.active .toggle-slider {
            transform: translateX(24px);
        }

        .toggle-description {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            line-height: 1.4;
        }

        .stats-section {
            margin-bottom: 24px;
        }

        .section-title {
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 12px;
            color: var(--vscode-foreground);
        }

        .stats-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
        }

        .stat-card {
            padding: 10px;
            background: var(--vscode-editor-background);
            border-radius: 6px;
            border: 1px solid var(--vscode-panel-border);
            text-align: center;
        }

        .stat-value {
            font-size: 20px;
            font-weight: 700;
            color: #9333ea;
            margin-bottom: 2px;
        }

        .stat-label {
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .placeholder-message {
            padding: 16px;
            background: var(--vscode-editor-background);
            border-radius: 8px;
            border: 1px dashed var(--vscode-panel-border);
            text-align: center;
            color: var(--vscode-descriptionForeground);
            font-size: 13px;
            line-height: 1.5;
        }

        .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 4px 10px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 500;
        }

        .status-badge.active {
            background: rgba(147, 51, 234, 0.15);
            color: #c084fc;
        }

        .status-badge.inactive {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-descriptionForeground);
        }

        .status-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: currentColor;
        }

        .challenge-card {
            padding: 16px;
            background: var(--vscode-editor-background);
            border-radius: 8px;
            border: 2px solid rgba(147, 51, 234, 0.5);
        }

        .challenge-question {
            font-size: 13px;
            line-height: 1.6;
            margin-bottom: 16px;
            color: #9333ea;
        }

        .validate-button {
            width: 100%;
            padding: 10px 16px;
            background: linear-gradient(135deg, #9333ea 0%, #c084fc 100%);
            color: white;
            border: none;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
        }

        .validate-button:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(147, 51, 234, 0.4);
        }

        .validate-button:active {
            transform: translateY(0);
        }

        .recent-item {
            padding: 8px 12px;
            background: var(--vscode-editor-background);
            border-radius: 4px;
            border-left: 3px solid;
            margin-bottom: 8px;
            font-size: 12px;
        }

        .recent-item.correct {
            border-left-color: #10b981;
        }

        .recent-item.incorrect {
            border-left-color: #ef4444;
        }

        .recent-item-question {
            color: var(--vscode-foreground);
            margin-bottom: 4px;
        }

        .recent-item-time {
            color: var(--vscode-descriptionForeground);
            font-size: 10px;
        }

        .config-panel {
            padding: 12px;
            background: var(--vscode-editor-background);
            border-radius: 8px;
            border: 1px solid var(--vscode-panel-border);
        }

        .config-item {
            margin-bottom: 12px;
        }

        .config-item:last-child {
            margin-bottom: 0;
        }

        .config-item label {
            display: block;
            font-size: 12px;
            font-weight: 500;
            margin-bottom: 6px;
            color: var(--vscode-foreground);
        }

        .config-select {
            width: 100%;
            padding: 6px 8px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            font-size: 13px;
            cursor: pointer;
        }

        .config-select:focus {
            outline: 1px solid rgba(147, 51, 234, 0.5);
        }

        .walkthrough-container {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-bottom: 24px;
            padding: 16px;
            background: var(--vscode-editor-background);
            border-radius: 8px;
            border: 1px solid var(--vscode-panel-border);
        }

        .walkthrough-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }

        .walkthrough-toggle {
            position: relative;
            width: 48px;
            height: 24px;
            background: var(--vscode-button-secondaryBackground);
            border-radius: 12px;
            cursor: pointer;
            transition: background 0.3s ease;
            flex-shrink: 0;
            border: none;
            padding: 0;
        }

        .walkthrough-toggle.active {
            background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
        }

        .walkthrough-slider {
            position: absolute;
            top: 2px;
            left: 2px;
            width: 20px;
            height: 20px;
            background: white;
            border-radius: 50%;
            transition: transform 0.3s ease;
        }

        .walkthrough-toggle.active .walkthrough-slider {
            transform: translateX(24px);
        }

        .walkthrough-counter {
            padding: 8px 12px;
            background: rgba(59, 130, 246, 0.15);
            border-radius: 6px;
            text-align: center;
            font-size: 12px;
            font-weight: 600;
            color: #60a5fa;
            margin-bottom: 8px;
        }

        .walkthrough-button {
            width: 100%;
            padding: 10px 16px;
            background: linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%);
            color: white;
            border: none;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
        }

        .walkthrough-button:hover:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
        }

        .walkthrough-button:active:not(:disabled) {
            transform: translateY(0);
        }

        .walkthrough-button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }

        .review-container {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-bottom: 24px;
            padding: 16px;
            background: var(--vscode-editor-background);
            border-radius: 8px;
            border: 1px solid var(--vscode-panel-border);
        }

        .review-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }

        .review-toggle {
            position: relative;
            width: 48px;
            height: 24px;
            background: var(--vscode-button-secondaryBackground);
            border-radius: 12px;
            cursor: pointer;
            transition: background 0.3s ease;
            flex-shrink: 0;
            border: none;
            padding: 0;
        }

        .review-toggle.active {
            background: linear-gradient(135deg, #9333ea 0%, #c084fc 100%);
        }

        .review-toggle:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }

        .review-slider {
            position: absolute;
            top: 2px;
            left: 2px;
            width: 20px;
            height: 20px;
            background: white;
            border-radius: 50%;
            transition: transform 0.3s ease;
        }

        .review-toggle.active .review-slider {
            transform: translateX(24px);
        }

        .settings-button {
            background: var(--vscode-button-secondaryBackground);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            padding: 6px 10px;
            cursor: pointer;
            transition: all 0.2s ease;
            font-size: 16px;
            color: var(--vscode-foreground);
        }

        .settings-button:hover {
            background: var(--vscode-button-secondaryHoverBackground);
            border-color: var(--vscode-panel-border);
        }

        .settings-button:active {
            transform: translateY(-1px);
        }

        .portion-mode-menu {
            margin-top: 16px;
            padding: 12px;
            background: var(--vscode-editor-background);
            border-radius: 8px;
            border: 1px solid var(--vscode-panel-border);
        }

        .portion-mode-title {
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 12px;
            color: var(--vscode-foreground);
        }

        .portion-mode-option {
            display: block;
            width: 100%;
            padding: 8px 12px;
            background: var(--vscode-button-secondaryBackground);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 4px;
            font-size: 13px;
            color: var(--vscode-foreground);
            cursor: pointer;
            transition: all 0.2s ease;
            text-align: left;
        }

        .portion-mode-option:hover {
            background: var(--vscode-button-secondaryHoverBackground);
            border-color: var(--vscode-panel-border);
        }

        .portion-mode-option:active {
            background: var(--vscode-button-secondaryActiveBackground);
            border-color: var(--vscode-panel-border);
        }

        .portion-mode-option.active {
            background: linear-gradient(135deg, #9333ea 0%, #c084fc 100%);
            color: white;
            font-weight: 600;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="logo-section">
            <div class="logo inactive" id="logo">
                🎓
            </div>
            <div class="title">VibeTeacher</div>
        </div>
        <button class="settings-button" id="settingsButton" title="Configurar modo de porciones">
            ⚙️
        </button>
    </div>

    <div class="portion-mode-menu" id="portionModeMenu" style="display: none;">
        <div class="portion-mode-title">Modo de Porciones</div>
        <button class="portion-mode-option" data-mode="all">
            ✓ Todas las porciones
        </button>
        <button class="portion-mode-option" data-mode="half">
            Mitad de porciones
        </button>
        <button class="portion-mode-option" data-mode="single">
            Una porción
        </button>
    </div>

    <div class="toggle-container">
        <div class="toggle-header">
            <span class="toggle-label">Estado de la extensión</span>
            <div class="toggle-switch" id="toggleSwitch">
                <div class="toggle-slider"></div>
            </div>
        </div>
        <div class="toggle-description" id="toggleDescription">
            La extensión está inactiva. Actívala para comenzar a aprender.
        </div>
        <div style="margin-top: 8px;">
            <span class="status-badge inactive" id="statusBadge">
                <span class="status-dot"></span>
                <span>Inactivo</span>
            </span>
        </div>
    </div>

    <div class="walkthrough-container" id="walkthroughContainer" style="display: none;">
        <div class="walkthrough-header">
            <span class="toggle-label">Study Walkthrough</span>
            <button class="walkthrough-toggle" id="walkthroughToggle">
                <div class="walkthrough-slider"></div>
            </button>
        </div>
        
        <div id="walkthroughDetectingUI">
            <div class="walkthrough-counter" id="walkthroughCounter">
                0 fragmentos detectados
            </div>
            <button class="walkthrough-button" id="startWalkthroughButton" disabled>
                ▶ Iniciar estudio
            </button>
        </div>

        <div id="walkthroughActiveUI" style="display: none;">
            <div class="walkthrough-counter" id="walkthroughProgress">
                Paso 0 de 0
            </div>
            <div class="toggle-description" id="walkthroughFileInfo" style="margin-bottom: 12px;">
                Archivo actual
            </div>
            <div style="display: flex; gap: 8px; margin-bottom: 8px;">
                <button class="walkthrough-button" id="previousStepButton" style="flex: 1;">
                    ⬅️ Anterior
                </button>
                <button class="walkthrough-button" id="nextStepButton" style="flex: 1;">
                    ➡️ Siguiente
                </button>
            </div>
            <button class="walkthrough-button" id="finishWalkthroughButton" style="background: linear-gradient(135deg, #ef4444 0%, #f87171 100%);">
                ⏹ Finalizar estudio
            </button>
        </div>
    </div>

    <div class="review-container" id="reviewContainer" style="display: none;">
        <div class="review-header">
            <span class="toggle-label">Review Mode</span>
            <button class="review-toggle" id="reviewToggle" disabled>
                <div class="review-slider"></div>
            </button>
        </div>
        <div class="toggle-description">
            Detecta código generado por IA y hace preguntas sobre él
        </div>
    </div>

    <div class="stats-section" id="challengeSection" style="display: none;">
        <div class="section-title">Pregunta Activa</div>
        <div class="challenge-card">
            <div class="challenge-question" id="challengeQuestion">
                Cargando pregunta...
            </div>
            <button class="validate-button" id="validateButton">
                ✓ Validar Respuesta
            </button>
        </div>
    </div>

    <div class="stats-section" id="configSection" style="display: none;">
        <div class="section-title">⚙️ Configuración</div>
        <div class="config-panel">
            <div class="config-item">
                <label>Dificultad:</label>
                <select id="difficultySelect" class="config-select">
                    <option value="easy">Básico</option>
                    <option value="medium">Intermedio</option>
                    <option value="hard">Avanzado</option>
                </select>
            </div>
            <div class="config-item">
                <label>Frecuencia:</label>
                <select id="frequencySelect" class="config-select">
                    <option value="low">Baja</option>
                    <option value="medium">Media</option>
                    <option value="high">Alta</option>
                </select>
            </div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        
        const toggleSwitch = document.getElementById('toggleSwitch');
        const logo = document.getElementById('logo');
        const statusBadge = document.getElementById('statusBadge');
        const toggleDescription = document.getElementById('toggleDescription');
        const challengeSection = document.getElementById('challengeSection');
        const challengeQuestion = document.getElementById('challengeQuestion');
        const validateButton = document.getElementById('validateButton');
        const difficultySelect = document.getElementById('difficultySelect');
        const frequencySelect = document.getElementById('frequencySelect');
        
        // Study Walkthrough elements
        const walkthroughContainer = document.getElementById('walkthroughContainer');
        const walkthroughToggle = document.getElementById('walkthroughToggle');
        const walkthroughCounter = document.getElementById('walkthroughCounter');
        const startWalkthroughButton = document.getElementById('startWalkthroughButton');
        const walkthroughDetectingUI = document.getElementById('walkthroughDetectingUI');
        const walkthroughActiveUI = document.getElementById('walkthroughActiveUI');
        const walkthroughProgress = document.getElementById('walkthroughProgress');
        const walkthroughFileInfo = document.getElementById('walkthroughFileInfo');
        const previousStepButton = document.getElementById('previousStepButton');
        const nextStepButton = document.getElementById('nextStepButton');
        const finishWalkthroughButton = document.getElementById('finishWalkthroughButton');

        // Review Mode elements
        const reviewContainer = document.getElementById('reviewContainer');
        const reviewToggle = document.getElementById('reviewToggle');

        // Portion Mode elements
        const portionModeMenu = document.getElementById('portionModeMenu');
        const settingsButton = document.getElementById('settingsButton');

        // Request initial state
        vscode.postMessage({ type: 'getState' });

        // Handle toggle click
        toggleSwitch.addEventListener('click', () => {
            vscode.postMessage({ type: 'toggleActivation' });
        });

        // Handle validate button click
        validateButton.addEventListener('click', () => {
            vscode.postMessage({ type: 'validateAnswer' });
        });

        // Handle config changes
        difficultySelect.addEventListener('change', () => {
            vscode.postMessage({
                type: 'updateConfig',
                config: {
                    difficulty: difficultySelect.value
                }
            });
        });

        frequencySelect.addEventListener('change', () => {
            vscode.postMessage({
                type: 'updateConfig',
                config: {
                    quizFrequency: frequencySelect.value
                }
            });
        });

        // Handle Study Walkthrough toggle
        walkthroughToggle.addEventListener('click', () => {
            vscode.postMessage({ type: 'toggleStudyWalkthrough' });
        });

        // Handle Start Walkthrough button
        startWalkthroughButton.addEventListener('click', () => {
            vscode.postMessage({ type: 'startWalkthrough' });
        });

        // Handle Previous Step button
        previousStepButton.addEventListener('click', () => {
            vscode.postMessage({ type: 'previousFragment' });
        });

        // Handle Next Step button
        nextStepButton.addEventListener('click', () => {
            vscode.postMessage({ type: 'nextFragment' });
        });

        // Handle Finish Walkthrough button
        finishWalkthroughButton.addEventListener('click', () => {
            vscode.postMessage({ type: 'finishWalkthrough' });
        });

        // Handle Review Mode toggle
        reviewToggle.addEventListener('click', () => {
            vscode.postMessage({ type: 'toggleReviewMode' });
        });

        // Handle Settings button click
        settingsButton.addEventListener('click', () => {
            const isVisible = portionModeMenu.style.display !== 'none';
            portionModeMenu.style.display = isVisible ? 'none' : 'block';
        });

        // Handle Portion Mode option clicks
        const portionModeOptions = document.querySelectorAll('.portion-mode-option');
        portionModeOptions.forEach(option => {
            option.addEventListener('click', async () => {
                const mode = option.getAttribute('data-mode');
                
                // Update UI to show selected mode
                portionModeOptions.forEach(opt => opt.classList.remove('active'));
                option.classList.add('active');
                
                // Send message to backend to handle the configuration update
                vscode.postMessage({ 
                    type: 'togglePortionMode', 
                    mode: mode 
                });
            });
        });

        // Handle messages from extension
        window.addEventListener('message', event => {
            const message = event.data;
            
            if (message.type === 'stateUpdate') {
                updateUI(message);
            }
        });

        function updateUI(data) {
            const { isActive, hasActiveChallenge, challenge, config, studyWalkthrough, reviewMode } = data;

            // Update activation state
            if (isActive) {
                toggleSwitch.classList.add('active');
                logo.classList.remove('inactive');
                logo.classList.add('active');
                statusBadge.classList.remove('inactive');
                statusBadge.classList.add('active');
                statusBadge.innerHTML = '<span class="status-dot"></span><span>Activo</span>';
                toggleDescription.textContent = 'VibeTeacher está monitoreando tu código y creará pausas educativas cuando detecte código generado por IA.';
                walkthroughContainer.style.display = 'flex';
                reviewContainer.style.display = 'flex'; // Show review mode when active
                portionModeMenu.style.display = 'block'; // Show portion mode menu when active
            } else {
                toggleSwitch.classList.remove('active');
                logo.classList.remove('active');
                logo.classList.add('inactive');
                statusBadge.classList.remove('active');
                statusBadge.classList.add('inactive');
                statusBadge.innerHTML = '<span class="status-dot"></span><span>Inactivo</span>';
                toggleDescription.textContent = 'La extensión está inactiva. Actívala para comenzar a aprender.';
                walkthroughContainer.style.display = 'none';
                reviewContainer.style.display = 'none'; // Hide review mode when inactive
                portionModeMenu.style.display = 'none'; // Hide portion mode menu when inactive
            }

            // Update Study Walkthrough state
            if (studyWalkthrough) {
                if (studyWalkthrough.isEnabled) {
                    walkthroughToggle.classList.add('active');
                    reviewToggle.disabled = true; // Disable review mode when walkthrough is active
                } else {
                    walkthroughToggle.classList.remove('active');
                    reviewToggle.disabled = isActive ? false : true; // Enable review mode only if extension is active
                }
                
                // Show/hide UI based on walkthrough active state
                if (studyWalkthrough.isWalkthroughActive && studyWalkthrough.progress) {
                    walkthroughDetectingUI.style.display = 'none';
                    walkthroughActiveUI.style.display = 'flex';
                    walkthroughActiveUI.style.flexDirection = 'column';

                    // Update progress
                    const progress = studyWalkthrough.progress;
                    walkthroughProgress.textContent = "Paso " + progress.current + " de " + progress.total;

                    // Update file info - extract filename from path
                    const filePath = studyWalkthrough.currentFile || '';
                    const fileName = filePath.split(/[\\\/]/).pop() || 'Archivo desconocido';
                    walkthroughFileInfo.textContent = "📄 " + fileName;

                    // Enable/disable navigation buttons
                    previousStepButton.disabled = progress.isFirst;
                    nextStepButton.disabled = progress.isLast;
                } else {
                    walkthroughDetectingUI.style.display = 'flex';
                    walkthroughDetectingUI.style.flexDirection = 'column';
                    walkthroughActiveUI.style.display = 'none';

                    const count = studyWalkthrough.fragmentCount;
                    walkthroughCounter.textContent = count === 1 
                        ? '1 paso (porción) por estudiar' 
                        : count + ' pasos (porciones) por estudiar';
                    
                    startWalkthroughButton.disabled = count === 0;
                }
            }

            // Update Review Mode state
            if (reviewMode) {
                if (reviewMode.isEnabled) {
                    reviewToggle.classList.add('active');
                    walkthroughToggle.disabled = true; // Disable walkthrough when review mode is active
                } else {
                    reviewToggle.classList.remove('active');
                    walkthroughToggle.disabled = isActive ? false : true; // Enable walkthrough only if extension is active
                }
            }

            // Update challenge section
            if (hasActiveChallenge && challenge) {
                challengeSection.style.display = 'block';
                challengeQuestion.textContent = challenge.question;
            } else {
                challengeSection.style.display = 'none';
            }

            // Update config
            if (config) {
                difficultySelect.value = config.difficulty;
                frequencySelect.value = config.frequency;
                
                // Update portion mode indicator
                const currentMode = config.studyPortionMode || 'all';
                portionModeOptions.forEach(option => {
                    const optionMode = option.getAttribute('data-mode');
                    if (optionMode === currentMode) {
                        option.classList.add('active');
                    } else {
                        option.classList.remove('active');
                    }
                });
            }
        }

        function formatTimeAgo(date) {
            const seconds = Math.floor((new Date() - date) / 1000);
            if (seconds < 60) return 'Hace un momento';
            const minutes = Math.floor(seconds / 60);
            if (minutes < 60) return 'Hace ' + minutes + ' min';
            const hours = Math.floor(minutes / 60);
            if (hours < 24) return 'Hace ' + hours + 'h';
            const days = Math.floor(hours / 24);
            return 'Hace ' + days + 'd';
        }
    </script>
</body>
</html>`;
    }

    /**
     * Update the sidebar with new data
     */
    public updateStats(stats: any): void {
        if (this._view) {
            this._view.webview.postMessage({
                type: 'updateStats',
                stats
            });
        }
    }
}

