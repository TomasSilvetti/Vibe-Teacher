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
            }
        });

        // Send initial state
        this.sendStateUpdate();

        // Listen to state changes
        StateManager.getInstance().onStateChange(() => {
            this.sendStateUpdate();
        });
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
        if (config.questionsPerSession) {
            await vsConfig.update('questionsPerSession', config.questionsPerSession, vscode.ConfigurationTarget.Global);
        }
        if (config.questionGenerationMode) {
            await vsConfig.update('questionGenerationMode', config.questionGenerationMode, vscode.ConfigurationTarget.Global);
        }
        vscode.window.showInformationMessage('Configuración actualizada');
    }

    private async sendStateUpdate(): Promise<void> {
        if (this._view) {
            const stateManager = StateManager.getInstance();
            const config = vscode.workspace.getConfiguration('vibeteacher');
            
            // Get statistics
            const todayStats = await this.progressStorage.getTodayStats();
            const recentAnswers = await this.progressStorage.getRecentAnswers(5);
            const accuracy = await this.progressStorage.getTodayAccuracy();
            const streak = await this.progressStorage.getCurrentStreak();
            
            this._view.webview.postMessage({
                type: 'stateUpdate',
                isActive: stateManager.isActive,
                hasActiveChallenge: !!this.currentChallenge,
                challenge: this.currentChallenge ? {
                    question: this.currentChallenge.question,
                    lines: this.currentChallenge.highlightedLines
                } : null,
                stats: {
                    todayPauses: todayStats.pausesCompleted,
                    todayAccuracy: accuracy,
                    streak: streak,
                    recentAnswers: recentAnswers.map(a => ({
                        question: a.question.substring(0, 50) + '...',
                        isCorrect: a.isCorrect,
                        timestamp: a.timestamp
                    }))
                },
                config: {
                    difficulty: config.get('difficulty', 'medium'),
                    frequency: config.get('quizFrequency', 'medium'),
                    questionsPerSession: config.get('questionsPerSession', 'medium'),
                    questionGenerationMode: config.get('questionGenerationMode', 'automatic')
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

    <div class="stats-section">
        <div class="section-title">Estadísticas de hoy</div>
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-value" id="todayPauses">0</div>
                <div class="stat-label">Pausas</div>
            </div>
            <div class="stat-card">
                <div class="stat-value" id="todayAccuracy">-</div>
                <div class="stat-label">Precisión</div>
            </div>
            <div class="stat-card">
                <div class="stat-value" id="currentStreak">0</div>
                <div class="stat-label">Racha</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">🎓</div>
                <div class="stat-label">Nivel</div>
            </div>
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

    <div class="stats-section">
        <div class="section-title">Actividad reciente</div>
        <div id="recentActivity">
            <div class="placeholder-message" id="activityPlaceholder">
                No hay actividad reciente. Activa VibeTeacher y comienza a codificar con asistencia de IA para ver tus pausas educativas aquí.
            </div>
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
            <div class="config-item">
                <label>Preguntas por sesión:</label>
                <select id="questionsPerSessionSelect" class="config-select">
                    <option value="low">Baja (1)</option>
                    <option value="medium">Media (2)</option>
                    <option value="high">Alta (3)</option>
                </select>
            </div>
            <div class="config-item">
                <label>Generación de preguntas:</label>
                <select id="questionGenerationModeSelect" class="config-select">
                    <option value="automatic">Automática</option>
                    <option value="manual">Manual</option>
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
        const todayPauses = document.getElementById('todayPauses');
        const todayAccuracy = document.getElementById('todayAccuracy');
        const currentStreak = document.getElementById('currentStreak');
        const recentActivity = document.getElementById('recentActivity');
        const difficultySelect = document.getElementById('difficultySelect');
        const frequencySelect = document.getElementById('frequencySelect');
        const questionsPerSessionSelect = document.getElementById('questionsPerSessionSelect');
        const questionGenerationModeSelect = document.getElementById('questionGenerationModeSelect');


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

        questionsPerSessionSelect.addEventListener('change', () => {
            vscode.postMessage({
                type: 'updateConfig',
                config: {
                    questionsPerSession: questionsPerSessionSelect.value
                }
            });
        });

        questionGenerationModeSelect.addEventListener('change', () => {
            vscode.postMessage({
                type: 'updateConfig',
                config: {
                    questionGenerationMode: questionGenerationModeSelect.value
                }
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
            const { isActive, hasActiveChallenge, challenge, stats, config } = data;

            // Update activation state
            if (isActive) {
                toggleSwitch.classList.add('active');
                logo.classList.remove('inactive');
                logo.classList.add('active');
                statusBadge.classList.remove('inactive');
                statusBadge.classList.add('active');
                statusBadge.innerHTML = '<span class="status-dot"></span><span>Activo</span>';
                toggleDescription.textContent = 'VibeTeacher está monitoreando tu código y creará pausas educativas cuando detecte código generado por IA.';
            } else {
                toggleSwitch.classList.remove('active');
                logo.classList.remove('active');
                logo.classList.add('inactive');
                statusBadge.classList.remove('active');
                statusBadge.classList.add('inactive');
                statusBadge.innerHTML = '<span class="status-dot"></span><span>Inactivo</span>';
                toggleDescription.textContent = 'La extensión está inactiva. Actívala para comenzar a aprender.';
            }

            // Update challenge section
            if (hasActiveChallenge && challenge) {
                challengeSection.style.display = 'block';
                challengeQuestion.textContent = challenge.question;
            } else {
                challengeSection.style.display = 'none';
            }

            // Update statistics
            if (stats) {
                todayPauses.textContent = stats.todayPauses;
                todayAccuracy.textContent = stats.todayAccuracy > 0 ? stats.todayAccuracy + '%' : '-';
                currentStreak.textContent = stats.streak + (stats.streak === 1 ? ' día' : ' días');

                // Update recent activity
                if (stats.recentAnswers && stats.recentAnswers.length > 0) {
                    let html = '';
                    stats.recentAnswers.forEach(answer => {
                        const className = answer.isCorrect ? 'correct' : 'incorrect';
                        const icon = answer.isCorrect ? '✓' : '✗';
                        const timeAgo = formatTimeAgo(new Date(answer.timestamp));
                        html += \`
                            <div class="recent-item \${className}">
                                <div class="recent-item-question">\${icon} \${answer.question}</div>
                                <div class="recent-item-time">\${timeAgo}</div>
                            </div>
                        \`;
                    });
                    recentActivity.innerHTML = html;
                } else {
                    recentActivity.innerHTML = '<div class="placeholder-message">No hay actividad reciente.</div>';
                }
            }

            // Update config
            if (config) {
                difficultySelect.value = config.difficulty;
                frequencySelect.value = config.frequency;
                questionsPerSessionSelect.value = config.questionsPerSession;
                questionGenerationModeSelect.value = config.questionGenerationMode;
            }
        }

        function formatTimeAgo(date) {
            const seconds = Math.floor((new Date() - date) / 1000);
            if (seconds < 60) return 'Hace un momento';
            const minutes = Math.floor(seconds / 60);
            if (minutes < 60) return \`Hace \${minutes} min\`;
            const hours = Math.floor(minutes / 60);
            if (hours < 24) return \`Hace \${hours}h\`;
            const days = Math.floor(hours / 24);
            return \`Hace \${days}d\`;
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

