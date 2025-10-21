import * as vscode from 'vscode';
import { AICodeInsertion } from '../../core/types/ExtensionState';
import { StateManager } from '../../core/config/StateManager';

/**
 * Detects AI-generated code insertions by monitoring document changes
 */
export class AICodeDetector {
    private _onAICodeDetected = new vscode.EventEmitter<AICodeInsertion>();
    public readonly onAICodeDetected = this._onAICodeDetected.event;

    private lastChangeTimestamp: number = 0;
    private readonly AI_DETECTION_THRESHOLD_LINES = 5;
    private readonly EXCLUDED_EXTENSIONS = ['.md', '.txt', '.json', '.env', '.gitignore', '.yml', '.yaml'];
    private isIgnoringChanges: boolean = false;

    constructor(private context: vscode.ExtensionContext) {
        this.initialize();
    }

    private initialize(): void {
        // Listen to document changes
        const disposable = vscode.workspace.onDidChangeTextDocument(
            (event) => this.handleDocumentChange(event)
        );
        this.context.subscriptions.push(disposable);
    }

    private handleDocumentChange(event: vscode.TextDocumentChangeEvent): void {
        // Only process if extension is active
        const stateManager = StateManager.getInstance();
        if (!stateManager.isActive) {
            return;
        }

        // Skip if we're ignoring changes (VibeTeacher is inserting its own comments)
        if (this.isIgnoringChanges) {
            return;
        }

        // Skip if no content changes
        if (event.contentChanges.length === 0) {
            return;
        }

        const document = event.document;

        // Skip excluded file types
        if (this.isExcludedFile(document.fileName)) {
            return;
        }

        // Analyze each change
        for (const change of event.contentChanges) {
            // Skip if the change is a VibeTeacher comment
            if (this.isVibeTeacherComment(change.text)) {
                console.log('Skipping VibeTeacher comment insertion');
                continue;
            }

            if (this.isAIGeneratedChange(change)) {
                const insertion = this.createAICodeInsertion(document, change);
                this._onAICodeDetected.fire(insertion);
                console.log('AI code detected:', insertion);
            }
        }
    }

    /**
     * Determines if a change is likely AI-generated
     */
    private isAIGeneratedChange(change: vscode.TextDocumentContentChangeEvent): boolean {
        const text = change.text;
        
        // Count lines in the inserted text
        const lines = text.split('\n');
        const lineCount = lines.length;

        // Heuristic 1: Large insertion (>5 lines)
        if (lineCount > this.AI_DETECTION_THRESHOLD_LINES) {
            return true;
        }

        // Heuristic 2: Multi-line insertion with substantial content
        // (at least 3 lines with more than 20 characters each)
        if (lineCount >= 3) {
            const substantialLines = lines.filter(line => line.trim().length > 20);
            if (substantialLines.length >= 3) {
                return true;
            }
        }

        // Heuristic 3: Single large line (>200 characters) - often from AI
        if (lineCount === 1 && text.length > 200) {
            return true;
        }

        return false;
    }

    /**
     * Creates an AICodeInsertion object from a document change
     */
    private createAICodeInsertion(
        document: vscode.TextDocument,
        change: vscode.TextDocumentContentChangeEvent
    ): AICodeInsertion {
        const startLine = change.range.start.line;
        const endLine = startLine + change.text.split('\n').length - 1;

        return {
            document: document.fileName,
            startLine,
            endLine,
            content: change.text,
            timestamp: new Date(),
            language: document.languageId
        };
    }

    /**
     * Checks if a file should be excluded from AI detection
     */
    private isExcludedFile(fileName: string): boolean {
        return this.EXCLUDED_EXTENSIONS.some(ext => fileName.endsWith(ext));
    }

    /**
     * Checks if text contains VibeTeacher comments
     */
    private isVibeTeacherComment(text: string): boolean {
        return text.includes('VibeTeacher:') || 
               text.includes('>>> Respuesta:') || 
               text.includes('<<<') ||
               text.includes('(Las líneas');
    }

    /**
     * Temporarily disable change detection (used when VibeTeacher inserts its own comments)
     */
    public pauseDetection(): void {
        this.isIgnoringChanges = true;
    }

    /**
     * Resume change detection
     */
    public resumeDetection(): void {
        this.isIgnoringChanges = false;
    }

    /**
     * Dispose resources
     */
    public dispose(): void {
        this._onAICodeDetected.dispose();
    }
}

