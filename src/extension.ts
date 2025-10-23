import * as vscode from 'vscode';
import { StateManager } from './core/config/StateManager';
import { StatusBarManager } from './ui/sidebar/StatusBarManager';
import { SidebarProvider } from './ui/sidebar/SidebarProvider';
import { AICodeDetector } from './services/analyzer/AICodeDetector';
import { AnnotationChallenge } from './services/quiz/AnnotationChallenge';
import { ExtensionStatus } from './core/types/ExtensionState';
import { StudyWalkthroughDetector } from './services/study/StudyWalkthroughDetector';
import { StudyWalkthroughManager } from './services/study/StudyWalkthroughManager';
import { DecorationManager } from './ui/decorations/DecorationManager';
import { ClaudeService } from './services/llm/ClaudeService';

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

    // Initialize Study Walkthrough detector
    const studyWalkthroughDetector = new StudyWalkthroughDetector(context);
    context.subscriptions.push(studyWalkthroughDetector);

    // Initialize decoration manager
    const decorationManager = new DecorationManager();
    context.subscriptions.push(decorationManager);

    // Initialize Claude Service
    const claudeService = new ClaudeService();

    // Initialize Study Walkthrough manager
    const walkthroughManager = new StudyWalkthroughManager(context, decorationManager, stateManager, claudeService, studyWalkthroughDetector);
    context.subscriptions.push(walkthroughManager);

    // Initialize annotation challenge
    const annotationChallenge = new AnnotationChallenge(context);
    context.subscriptions.push(annotationChallenge);
    
    // Connect AICodeDetector with AnnotationChallenge to prevent double detection
    annotationChallenge.setAICodeDetector(aiCodeDetector);

    // Set up active challenge checker to prevent duplicate questions on the same file
    aiCodeDetector.setActiveChallengeChecker((filePath: string) => {
        const activeChallenges = annotationChallenge.getActiveChallenges();
        return activeChallenges.some(challenge => challenge.document.fileName === filePath);
    });

    // Set up review mode checker to control AI detection
    // Review Mode allows AI code detection when enabled
    aiCodeDetector.setReviewModeChecker(() => {
        return sidebarProvider.isReviewModeEnabled();
    });

    // Register sidebar provider
    const sidebarProvider = new SidebarProvider(context, statusBarManager, annotationChallenge);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(
            SidebarProvider.viewType,
            sidebarProvider
        )
    );

    // Assign Study Walkthrough detector to sidebar
    sidebarProvider.setStudyWalkthroughDetector(studyWalkthroughDetector);
    // Assign Study Walkthrough manager to sidebar
    sidebarProvider.setStudyWalkthroughManager(walkthroughManager);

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

    // Register start walkthrough command
    const startWalkthroughCommand = vscode.commands.registerCommand(
        'vibeteacher.startWalkthrough',
        async () => {
            const fragments = studyWalkthroughDetector.getDetectedFragments();
            
            if (fragments.length === 0) {
                vscode.window.showWarningMessage('No hay fragmentos detectados');
                return;
            }

            await walkthroughManager.startWalkthrough(fragments);
            await sidebarProvider.updateWalkthroughUI();
        }
    );
    context.subscriptions.push(startWalkthroughCommand);

    // Register next fragment command (Ctrl+Shift+N)
    const nextFragmentCommand = vscode.commands.registerCommand(
        'vibeteacher.nextFragment',
        async () => {
            if (walkthroughManager.isWalkthroughActive()) {
                await walkthroughManager.navigateNext();
                await sidebarProvider.updateWalkthroughUI();
            }
        }
    );
    context.subscriptions.push(nextFragmentCommand);

    // Register previous fragment command (Ctrl+Shift+P)
    const previousFragmentCommand = vscode.commands.registerCommand(
        'vibeteacher.previousFragment',
        async () => {
            if (walkthroughManager.isWalkthroughActive()) {
                await walkthroughManager.navigatePrevious();
                await sidebarProvider.updateWalkthroughUI();
            }
        }
    );
    context.subscriptions.push(previousFragmentCommand);

    // Register finish walkthrough command
    const finishWalkthroughCommand = vscode.commands.registerCommand(
        'vibeteacher.finishWalkthrough',
        async () => {
            if (walkthroughManager.isWalkthroughActive()) {
                await walkthroughManager.finishWalkthrough();
                await sidebarProvider.updateWalkthroughUI();
            }
        }
    );
    context.subscriptions.push(finishWalkthroughCommand);

    // Listen to walkthrough state changes
    walkthroughManager.onWalkthroughStateChanged(async (state) => {
        console.log('[Extension] Walkthrough state changed:', state);
        await sidebarProvider.updateWalkthroughUI();
    });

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
            // Automatically enable Study Walkthrough when extension is activated
            console.log('[Extension] Activating Study Walkthrough automatically');
            studyWalkthroughDetector.enableDetection();
            // Trigger UI update
            sidebarProvider.refreshStats();
        }
    });

    console.log('VibeTeacher initialized successfully');
}

export function deactivate() {
    console.log('VibeTeacher deactivated');
}