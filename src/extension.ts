import * as vscode from 'vscode';
import { StateManager } from './core/config/StateManager';
import { StatusBarManager } from './ui/sidebar/StatusBarManager';
import { SidebarProvider } from './ui/sidebar/SidebarProvider';
import { AICodeDetector } from './services/analyzer/AICodeDetector';
import { AnnotationChallenge } from './services/quiz/AnnotationChallenge';
import { ExtensionStatus } from './core/types/ExtensionState';

export function activate(context: vscode.ExtensionContext) {
    console.log('VibeTeacher extension is now active!');

    // Initialize state manager
    const stateManager = StateManager.initialize(context);
    context.subscriptions.push(stateManager);

    // Initialize status bar
    const statusBarManager = new StatusBarManager(context);
    context.subscriptions.push(statusBarManager);

    // Initialize AI code detector
    const aiCodeDetector = new AICodeDetector(context);
    context.subscriptions.push(aiCodeDetector);

    // Initialize annotation challenge
    const annotationChallenge = new AnnotationChallenge(context);
    context.subscriptions.push(annotationChallenge);
    
    // Connect AICodeDetector with AnnotationChallenge to prevent double detection
    annotationChallenge.setAICodeDetector(aiCodeDetector);

    // Register sidebar provider
    const sidebarProvider = new SidebarProvider(context, statusBarManager, annotationChallenge);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            SidebarProvider.viewType,
            sidebarProvider
        )
    );

    // Register toggle command
    const toggleCommand = vscode.commands.registerCommand(
        'vibeteacher.toggleActivation',
        async () => {
            await stateManager.toggle();
        }
    );
    context.subscriptions.push(toggleCommand);

    // Register validate answer command
    const validateCommand = vscode.commands.registerCommand(
        'vibeteacher.validateAnswer',
        async () => {
            const currentChallenge = annotationChallenge.getCurrentChallenge();
            if (currentChallenge) {
                await annotationChallenge.validateChallenge(currentChallenge.id);
            } else {
                vscode.window.showWarningMessage('No hay ninguna pregunta activa para validar');
            }
        }
    );
    context.subscriptions.push(validateCommand);

    // Feature 3: Register skip question command
    const skipCommand = vscode.commands.registerCommand(
        'vibeteacher.skipQuestion',
        async () => {
            const currentChallenge = annotationChallenge.getCurrentChallenge();
            if (currentChallenge) {
                await annotationChallenge.skipChallenge(currentChallenge.id);
            } else {
                vscode.window.showWarningMessage('No hay ninguna pregunta activa para omitir');
            }
        }
    );
    context.subscriptions.push(skipCommand);

    // Feature 4: Register diagnostics command
    const diagnosticCommand = vscode.commands.registerCommand(
        'vibeteacher.diagnostics',
        () => {
            const isActive = stateManager.isActive;
            vscode.window.showInformationMessage(
                `VibeTeacher: ${isActive ? 'ACTIVO ✅' : 'INACTIVO ❌'}\n` +
                `Presiona el botón en la sidebar para ${isActive ? 'desactivar' : 'activar'}`
            );
        }
    );
    context.subscriptions.push(diagnosticCommand);

    // Feature 5: Register debug command to check if extension is detecting changes
    const debugCommand = vscode.commands.registerCommand(
        'vibeteacher.debug',
        async () => {
            const isActive = stateManager.isActive;
            const activeEditor = vscode.window.activeTextEditor;
            const fileName = activeEditor?.document.fileName ?? 'No file open';
            
            // Get workspace folder
            const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
            const workspacePath = workspaceFolder?.uri.fsPath ?? 'No workspace';

            // Show debug info
            const debugInfo = `
📊 VIBETEACHER DEBUG INFO
━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ Extension Active: ${isActive ? '✅' : '❌'}
✓ Active File: ${fileName}
✓ Workspace: ${workspacePath}
✓ Language: ${activeEditor?.document.languageId ?? 'N/A'}

INSTRUCTIONS FOR CLAUDE CODE:
1. Use the "Code" tool to generate a new file
2. VibeTeacher should detect it automatically
3. Check the output panel for debug logs

💡 If detection fails, check:
- Is VibeTeacher ENABLED? (Look at status bar)
- Are Claude Code files in the same workspace?
- Check the OUTPUT console for error logs
            `.trim();
            
            vscode.window.showInformationMessage(debugInfo);
            console.log(debugInfo);
        }
    );
    context.subscriptions.push(debugCommand);

    // Handle AI code detections - create challenges
    aiCodeDetector.onAICodeDetected(async (insertion) => {
        console.log('[Extension] AI code detected event received:', insertion);
        console.log(`[Extension] File: ${insertion.document}`);
        console.log(`[Extension] Lines: ${insertion.startLine}-${insertion.endLine}`);
        statusBarManager.updateStatus(ExtensionStatus.Processing);
        
        try {
            // Create annotation challenge
            await annotationChallenge.createChallenge(insertion);
            statusBarManager.updateStatus(ExtensionStatus.QuestionActive);
        } catch (error) {
            console.error('Error creating challenge:', error);
            statusBarManager.updateStatus(ExtensionStatus.Active);
        }
    });

    // Handle challenge creation
    annotationChallenge.onChallengeCreated((challenge) => {
        console.log('Challenge created:', challenge.id);
        statusBarManager.updateStatus(ExtensionStatus.QuestionActive);
        sidebarProvider.updateCurrentChallenge(challenge);
    });

    // Handle challenge completion
    annotationChallenge.onChallengeCompleted(({ challenge, result }) => {
        console.log('Challenge completed:', challenge.id, result);
        
        if (result.isCorrect) {
            statusBarManager.updateStatus(ExtensionStatus.Active);
            sidebarProvider.updateCurrentChallenge(undefined);
        } else {
            // Keep question active status for retry
            statusBarManager.updateStatus(ExtensionStatus.QuestionActive);
        }
    });

    // Listen to state changes to clean up when deactivated
    stateManager.onStateChange(async (isActive) => {
        if (!isActive) {
            // Clean up all active challenges
            const challenges = annotationChallenge.getActiveChallenges();
            for (const challenge of challenges) {
                await annotationChallenge.cleanupChallenge(challenge.id);
            }
            statusBarManager.updateStatus(ExtensionStatus.Inactive);
            sidebarProvider.updateCurrentChallenge(undefined);
        } else {
            statusBarManager.updateStatus(ExtensionStatus.Active);
        }
    });

    console.log('VibeTeacher initialized successfully');
}

export function deactivate() {
    console.log('VibeTeacher deactivated');
}