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

    // Handle AI code detections - create challenges
    aiCodeDetector.onAICodeDetected(async (insertion) => {
        console.log('AI code detected in extension:', insertion);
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