import * as vscode from 'vscode';
import { AICodeInsertion } from '../../core/types/ExtensionState';
import { ClaudeService } from '../llm/ClaudeService';
import { TextManipulator } from '../../core/utils/TextManipulator';
import { DecorationManager } from '../../ui/decorations/DecorationManager';
import { ProgressStorage, AnswerRecord } from '../../data/storage/ProgressStorage';
import { QuestionSessionManager } from './QuestionSessionManager';

/**
 * Represents an active annotation challenge
 */
export interface ActiveChallenge {
    id: string;
    document: vscode.TextDocument;
    questionLine: number;
    highlightedLines: number[];
    question: string;
    code: string;
    timestamp: Date;
    startTime: number; // timestamp in ms for tracking time to answer
}

/**
 * Orchestrates the Code Annotation Challenge flow
 */
export class AnnotationChallenge {
    private claudeService: ClaudeService;
    private decorationManager: DecorationManager;
    private progressStorage: ProgressStorage;
    private activeChallenges: Map<string, ActiveChallenge> = new Map();
    private _onChallengeCreated = new vscode.EventEmitter<ActiveChallenge>();
    public readonly onChallengeCreated = this._onChallengeCreated.event;
    private _onChallengeCompleted = new vscode.EventEmitter<{challenge: ActiveChallenge, result: any}>();
    public readonly onChallengeCompleted = this._onChallengeCompleted.event;
    private aiCodeDetector?: any; // Optional reference to AICodeDetector to pause detection
    private questionSessionManager?: QuestionSessionManager; // Optional reference to QuestionSessionManager
    
    // Feature 2 & 3: Document change listener for auto-validation and skip detection
    private documentChangeDisposable: vscode.Disposable | undefined;

    constructor(private context: vscode.ExtensionContext) {
        this.context = context;
        this.claudeService = new ClaudeService();
        this.decorationManager = new DecorationManager();
        this.progressStorage = new ProgressStorage(context);
        this.context.subscriptions.push(this.decorationManager);
    }

    /**
     * Set reference to AICodeDetector to enable pausing detection
     */
    public setAICodeDetector(detector: any): void {
        this.aiCodeDetector = detector;
    }

    /**
     * Set reference to QuestionSessionManager to notify on question completion
     */
    public setQuestionSessionManager(manager: QuestionSessionManager): void {
        this.questionSessionManager = manager;
    }

    /**
     * Create a challenge from detected AI code
     */
    public async createChallenge(insertion: AICodeInsertion): Promise<void> {
        try {
            // Get the document
            const document = await this.getDocument(insertion.document);
            if (!document) {
                console.error('Document not found:', insertion.document);
                return;
            }

            // Open and show the document to the user
            await vscode.window.showTextDocument(document, {
                viewColumn: vscode.ViewColumn.Active,
                preserveFocus: false,
                preview: false
            });

            // Step 1: Get difficulty from settings
            const config = vscode.workspace.getConfiguration('vibeteacher');
            const difficulty = config.get<'basic' | 'intermediate' | 'advanced'>('difficulty', 'intermediate');

            // Step 2: Extract ALL the code (will be sent to AI for analysis)
            const code = this.extractCode(document, insertion.startLine, insertion.endLine);

            if (code.trim().length === 0) {
                console.log('No code to analyze');
                return;
            }

            // Step 3: Generate question AND get lines to highlight from Claude
            // Claude will receive the full code and decide which lines are relevant
            const questionData = await this.claudeService.generateQuestion(
                code,
                insertion.language,
                difficulty,
                [] // targetLines parameter is kept for backwards compatibility but not used anymore
            );

            // Step 4: Convert relative line numbers (from code block) to absolute (in document)
            // Claude returns 0-indexed line numbers relative to the code block
            const linesToHighlight = questionData.linesToHighlight.map(
                lineNum => insertion.startLine + lineNum
            );

            if (linesToHighlight.length === 0) {
                console.log('No suitable lines to highlight');
                return;
            }

            // Pause AI detection before inserting our own comments
            if (this.aiCodeDetector) {
                this.aiCodeDetector.pauseDetection();
            }

            // Step 5: Insert the question comment and get number of lines inserted
            const insertedLines = await TextManipulator.insertQuestion(
                document,
                insertion.startLine,
                questionData.question
            );

            // Resume AI detection after insertion
            if (this.aiCodeDetector) {
                // Use a longer delay to ensure all auto-save events have been processed
                // This prevents detecting our own inserted questions as AI-generated code
                setTimeout(() => {
                    if (this.aiCodeDetector) {
                        this.aiCodeDetector.resumeDetection();
                    }
                }, 1500);
            }

            if (insertedLines === 0) {
                console.error('Failed to insert question');
                return;
            }

            // Navigate to the question line
            const editor = vscode.window.activeTextEditor;
            if (editor && editor.document === document) {
                const questionPosition = new vscode.Position(insertion.startLine, 0);
                editor.selection = new vscode.Selection(questionPosition, questionPosition);
                editor.revealRange(
                    new vscode.Range(questionPosition, questionPosition),
                    vscode.TextEditorRevealType.InCenter
                );
            }

            // Step 5b: Decorate the comment block with purple color
            // The comment block spans from insertion.startLine to insertion.startLine + insertedLines - 1
            const commentBlockEndLine = insertion.startLine + insertedLines - 1;
            this.decorationManager.decorateCommentBlock(
                document,
                insertion.startLine,
                commentBlockEndLine
            );

            // Step 6: Dynamically adjust highlighted lines based on actual lines inserted
            // Note: We need to subtract 1 because the inserted question block creates an offset
            // The linesToHighlight are based on the original code position, and after insertion
            // they are shifted down by insertedLines, but there's a 1-line offset to correct
            const adjustedLines = linesToHighlight.map(line => line + insertedLines - 1);

            // Step 7: Highlight the adjusted lines
            if (DecorationManager.isHighlightingEnabled()) {
                this.decorationManager.highlightLines(document, adjustedLines);
            }

            // Create and store the challenge with adjusted lines
            const challenge: ActiveChallenge = {
                id: this.generateChallengeId(),
                document,
                questionLine: insertion.startLine,
                highlightedLines: adjustedLines,
                question: questionData.question,
                code,
                timestamp: new Date(),
                startTime: Date.now()
            };

            this.activeChallenges.set(challenge.id, challenge);
            this._onChallengeCreated.fire(challenge);

            // Feature 2 & 3: Set up document change listener for auto-validation and skip detection
            this.setupDocumentChangeListener(challenge);

            console.log('Challenge created:', challenge.id);
        } catch (error: any) {
            console.error('Error creating challenge:', error);
            vscode.window.showErrorMessage(`Error creando pausa educativa: ${error.message}`);
        }
    }

    /**
     * Feature 2 & 3: Setup document change listener for auto-validation and skip detection
     */
    private setupDocumentChangeListener(challenge: ActiveChallenge): void {
        // Remove previous listener if any
        if (this.documentChangeDisposable) {
            this.documentChangeDisposable.dispose();
        }

        this.documentChangeDisposable = vscode.workspace.onDidChangeTextDocument(async (event) => {
            // Only process if it's the active challenge document
            if (event.document !== challenge.document) {
                return;
            }

            // Check for skip keyword first
            if (TextManipulator.containsSkipKeyword(
                challenge.document,
                challenge.questionLine,
                challenge.questionLine + 20
            )) {
                console.log('Skip keyword detected, skipping challenge:', challenge.id);
                await this.skipChallenge(challenge.id);
                return;
            }

            // Check for answer keyword
            if (TextManipulator.containsAnswerKeyword(
                challenge.document,
                challenge.questionLine,
                challenge.questionLine + 20
            )) {
                console.log('Answer keyword detected, auto-validating challenge:', challenge.id);
                await this.validateChallenge(challenge.id);
            }
        });

        this.context.subscriptions.push(this.documentChangeDisposable);
    }

    /**
     * Validate the user's answer for a challenge
     */
    public async validateChallenge(challengeId: string): Promise<void> {
        const challenge = this.activeChallenges.get(challengeId);
        if (!challenge) {
            vscode.window.showErrorMessage('No se encontró la pregunta activa');
            return;
        }

        try {
            // Extract user's response
            const userAnswer = TextManipulator.extractResponse(
                challenge.document,
                challenge.questionLine,
                challenge.questionLine + 10
            );

            if (!userAnswer) {
                vscode.window.showWarningMessage('Por favor, escribe tu respuesta antes de validar');
                return;
            }

            // Show processing message
            vscode.window.showInformationMessage('Validando tu respuesta...');

            // Validate with Claude
            const result = await this.claudeService.validateAnswer(
                challenge.question,
                userAnswer,
                challenge.code,
                challenge.document.languageId
            );

            // Calculate time to answer
            const timeToAnswer = Math.round((Date.now() - challenge.startTime) / 1000);

            // Save to progress storage
            const answerRecord: AnswerRecord = {
                id: this.generateChallengeId(),
                timestamp: new Date(),
                questionType: 'annotation',
                question: challenge.question,
                userAnswer,
                isCorrect: result.isCorrect,
                feedback: result.feedback,
                language: challenge.document.languageId,
                fileName: challenge.document.fileName,
                timeToAnswer
            };
            await this.progressStorage.saveAnswer(answerRecord);

            // Show result to user
            if (result.isCorrect) {
                vscode.window.showInformationMessage(
                    `✅ ¡Correcto! ${result.feedback}`,
                    'Ver explicación'
                ).then(selection => {
                    if (selection === 'Ver explicación') {
                        vscode.window.showInformationMessage(result.explanation);
                    }
                });

                // Clean up on correct answer
                await this.cleanupChallenge(challengeId);
            } else {
                vscode.window.showWarningMessage(
                    `❌ ${result.feedback}`,
                    'Ver explicación',
                    'Intentar de nuevo'
                ).then(selection => {
                    if (selection === 'Ver explicación') {
                        vscode.window.showInformationMessage(result.explanation);
                    }
                });
            }

            // Fire completion event
            this._onChallengeCompleted.fire({ challenge, result });

        } catch (error: any) {
            console.error('Error validating challenge:', error);
            vscode.window.showErrorMessage(`Error validando respuesta: ${error.message}`);
        }
    }

    /**
     * Feature 3: Skip a challenge
     */
    public async skipChallenge(challengeId: string): Promise<void> {
        const challenge = this.activeChallenges.get(challengeId);
        if (!challenge) {
            console.warn('Challenge not found for skip:', challengeId);
            return;
        }

        try {
            // Calculate time spent on this challenge
            const timeToAnswer = Math.round((Date.now() - challenge.startTime) / 1000);

            // Save to progress storage as skipped
            const answerRecord: AnswerRecord = {
                id: this.generateChallengeId(),
                timestamp: new Date(),
                questionType: 'annotation',
                question: challenge.question,
                userAnswer: '',
                isCorrect: false,
                feedback: 'Pregunta omitida',
                language: challenge.document.languageId,
                fileName: challenge.document.fileName,
                timeToAnswer,
                skipped: true // Mark as skipped
            };
            await this.progressStorage.saveAnswer(answerRecord);

            // Show message
            vscode.window.showInformationMessage('Pregunta omitida. ¡Sigue adelante!');

            // Clean up the challenge
            await this.cleanupChallenge(challengeId);

            // Fire completion event
            this._onChallengeCompleted.fire({ challenge, result: { isCorrect: false, skipped: true } });

        } catch (error: any) {
            console.error('Error skipping challenge:', error);
            vscode.window.showErrorMessage(`Error omitiendo pregunta: ${error.message}`);
        }
    }

    /**
     * Clean up a challenge (remove comments and highlights)
     */
    public async cleanupChallenge(challengeId: string): Promise<void> {
        const challenge = this.activeChallenges.get(challengeId);
        if (!challenge) {
            return;
        }

        // Dispose document change listener
        if (this.documentChangeDisposable) {
            this.documentChangeDisposable.dispose();
            this.documentChangeDisposable = undefined;
        }

        // Pause AI detection before removing our own comments
        if (this.aiCodeDetector) {
            this.aiCodeDetector.pauseDetection();
        }

        // Remove comments
        await TextManipulator.removeQuestionBlock(
            challenge.document,
            challenge.questionLine
        );

        // Resume AI detection after removal
        if (this.aiCodeDetector) {
            setTimeout(() => {
                if (this.aiCodeDetector) {
                    this.aiCodeDetector.resumeDetection();
                }
            }, 100);
        }

        // Clear highlights
        this.decorationManager.clearHighlights(challenge.document);

        // Remove from active challenges
        this.activeChallenges.delete(challengeId);

        // Notify QuestionSessionManager that a question was completed
        if (this.questionSessionManager) {
            this.questionSessionManager.completeQuestion().catch(err => {
                console.error('[AnnotationChallenge] Error notifying SessionManager:', err);
            });
        }

        console.log('Challenge cleaned up:', challengeId);
    }

    /**
     * Get the current active challenge (if any)
     */
    public getCurrentChallenge(): ActiveChallenge | undefined {
        // Return the most recent challenge
        const challenges = Array.from(this.activeChallenges.values());
        return challenges.length > 0 ? challenges[challenges.length - 1] : undefined;
    }

    /**
     * Get all active challenges
     */
    public getActiveChallenges(): ActiveChallenge[] {
        return Array.from(this.activeChallenges.values());
    }

    /**
     * Extract code from a document
     */
    private extractCode(
        document: vscode.TextDocument,
        startLine: number,
        endLine: number
    ): string {
        const lines: string[] = [];
        for (let i = startLine; i <= endLine && i < document.lineCount; i++) {
            lines.push(document.lineAt(i).text);
        }
        return lines.join('\n');
    }

    /**
     * Get document by file path
     */
    private async getDocument(filePath: string): Promise<vscode.TextDocument | undefined> {
        // Try to find in open documents
        const openDoc = vscode.workspace.textDocuments.find(doc => doc.fileName === filePath);
        if (openDoc) {
            return openDoc;
        }

        // Try to open the document
        try {
            const uri = vscode.Uri.file(filePath);
            return await vscode.workspace.openTextDocument(uri);
        } catch (error) {
            console.error('Error opening document:', error);
            return undefined;
        }
    }

    /**
     * Generate a unique challenge ID
     */
    private generateChallengeId(): string {
        return `challenge-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Dispose resources
     */
    public dispose(): void {
        if (this.documentChangeDisposable) {
            this.documentChangeDisposable.dispose();
        }
        this._onChallengeCreated.dispose();
        this._onChallengeCompleted.dispose();
        this.decorationManager.dispose();
    }
}

