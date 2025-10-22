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

    // Feature 1: Accumulation of AI code insertions
    private pendingInsertions: AICodeInsertion[] = [];
    private sessionTimer: NodeJS.Timeout | undefined;
    private readonly SESSION_TIMEOUT = 5000; // 5 seconds

    // Feature 2: Prevent duplicate detections
    private recentlyProcessedFiles: Set<string> = new Set();
    private readonly FILE_PROCESS_COOLDOWN = 2000; // 2 seconds

    // Feature 3: Track known files to detect new ones
    private knownFiles: Set<string> = new Set();

    // Feature 5: Callback to check if a file has an active challenge
    private hasActiveChallengeForFile?: (filePath: string) => boolean;

    // Feature 6: Callback to check if Review Mode is enabled
    private isReviewModeChecker?: () => boolean;

    constructor(private context: vscode.ExtensionContext) {
        this.initialize();
    }

    private initialize(): void {
        // Listen to document changes (for incremental writes like Cursor Chat)
        const disposable = vscode.workspace.onDidChangeTextDocument(
            (event) => this.handleDocumentChange(event)
        );
        this.context.subscriptions.push(disposable);
        console.log('[AICodeDetector] ✅ Registered onDidChangeTextDocument listener');

        // Listen to file creation events (for Claude Code and similar tools)
        const fileCreationDisposable = vscode.workspace.onDidCreateFiles(
            (event) => this.handleFileCreation(event)
        );
        this.context.subscriptions.push(fileCreationDisposable);
        console.log('[AICodeDetector] ✅ Registered onDidCreateFiles listener');

        // Listen to file save events (for Claude Code modifying existing files)
        const fileSaveDisposable = vscode.workspace.onDidSaveTextDocument(
            (document) => this.handleFileSave(document)
        );
        this.context.subscriptions.push(fileSaveDisposable);
        console.log('[AICodeDetector] ✅ Registered onDidSaveTextDocument listener');

        // Listen to document open events (fallback for Claude Code file creation)
        const openDisposable = vscode.workspace.onDidOpenTextDocument(
            (document) => this.handleDocumentOpen(document)
        );
        this.context.subscriptions.push(openDisposable);
        console.log('[AICodeDetector] ✅ Registered onDidOpenTextDocument listener');

        // Initialize known files from current workspace
        this.initializeKnownFiles();

        // Start polling for new files (for Claude Code that doesn't fire standard events)
        this.startPollingForNewFiles();
    }

    // Feature 4: File stabilization system to wait for Claude Code to finish
    private fileStabilizationTimers: Map<string, NodeJS.Timeout> = new Map();
    private readonly FILE_STABILIZATION_DELAY = 2000; // Wait 2 seconds for file to stabilize

    /**
     * Initialize the set of known files in the workspace
     */
    private async initializeKnownFiles(): Promise<void> {
        try {
            const files = await vscode.workspace.findFiles('**/*.{ts,tsx,js,jsx,py,java,go,rb,php,cs,cpp,c,rs,swift,kt}', '**/node_modules/**');
            for (const file of files) {
                this.knownFiles.add(file.fsPath);
            }
            console.log(`[AICodeDetector] 📚 Initialized with ${this.knownFiles.size} known files`);
        } catch (error) {
            console.error('[AICodeDetector] Error initializing known files:', error);
        }
    }

    /**
     * Handles document open events (fallback for Claude Code file creation)
     */
    private handleDocumentOpen(document: vscode.TextDocument): void {
        // Only process if extension is active
        const stateManager = StateManager.getInstance();
        if (!stateManager.isActive) {
            return;
        }

        // Skip if ignoring changes
        if (this.isIgnoringChanges) {
            return;
        }

        const filePath = document.fileName;
        
        // Check if this is a NEW file (not in our known files set)
        if (!this.knownFiles.has(filePath)) {
            console.log(`[AICodeDetector] 📂 New file opened (not in known files): ${filePath}`);
            
            // Add to known files
            this.knownFiles.add(filePath);

            // Set up stabilization timer to wait for Claude Code to finish
            this.setupFileStabilization(document);
        }
    }

    /**
     * Handle document changes with debouncing to wait for Claude Code to finish writing
     */
    private handleDocumentChange(event: vscode.TextDocumentChangeEvent): void {
        // Only process if extension is active
        const stateManager = StateManager.getInstance();
        if (!stateManager.isActive) {
            return;
        }

        const filePath = event.document.fileName;
        
        // Check if this file is NEW (not in known files)
        if (!this.knownFiles.has(filePath)) {
            console.log(`[AICodeDetector] 📝 File change detected (NEW FILE): ${filePath}`);
            
            // Add to known files
            this.knownFiles.add(filePath);

            // CRITICAL: Set up stabilization timer for this new file
            // This prevents showing questions while Claude Code is still writing
            this.setupFileStabilization(event.document);
            return;
        }

        // If file is already known, we track changes to reset stabilization timer
        // (this is for incremental writes like Cursor Chat on existing files)
        const existingTimer = this.fileStabilizationTimers.get(filePath);
        if (existingTimer) {
            console.log(`[AICodeDetector] 🔄 File still changing, resetting stabilization timer: ${filePath}`);
            clearTimeout(existingTimer);
            this.fileStabilizationTimers.delete(filePath);
            
            // Reset the stabilization timer
            this.setupFileStabilization(event.document);
            return;
        }

        // For already-processed files, do the original change detection
        console.log(`[AICodeDetector] Processing document: ${event.document.fileName}`);
        console.log(`[AICodeDetector] Extension active: ${stateManager.isActive}`);
        console.log(`[AICodeDetector] Content changes: ${event.contentChanges.length}`);

        // Skip if we're ignoring changes (VibeTeacher is inserting its own comments)
        if (this.isIgnoringChanges) {
            console.log('[AICodeDetector] Ignoring changes (VibeTeacher insertion in progress)');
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
                this.accumulateInsertion(insertion);
                console.log('AI code detected:', insertion);
            }
        }
    }

    /**
     * Setup file stabilization for a document
     * Waits for FILE_STABILIZATION_DELAY without changes before processing
     */
    private setupFileStabilization(document: vscode.TextDocument): void {
        const filePath = document.fileName;

        // Clear any existing timer
        const existingTimer = this.fileStabilizationTimers.get(filePath);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }

        // Set new stabilization timer
        const stabilizationTimer = setTimeout(async () => {
            console.log(`[AICodeDetector] ⏱️  File stabilized: ${filePath} (waited ${this.FILE_STABILIZATION_DELAY}ms for Claude Code to finish)`);
            
            this.fileStabilizationTimers.delete(filePath);

            // Reopen the document to get the latest content
            try {
                const uri = vscode.Uri.file(filePath);
                const latestDocument = await vscode.workspace.openTextDocument(uri);
                const content = latestDocument.getText();

                // Check if it looks like AI-generated
                if (this.isAIGeneratedFile(content, filePath)) {
                    const insertion = this.createAICodeInsertionFromFile(latestDocument);
                    this.accumulateInsertion(insertion);
                    console.log('[AICodeDetector] 🤖 AI-generated file detected (after stabilization):', insertion);
                } else {
                    console.log('[AICodeDetector] ❌ File did not match AI detection heuristics');
                }
            } catch (error) {
                console.error('[AICodeDetector] Error processing stabilized file:', error);
            }
        }, this.FILE_STABILIZATION_DELAY);

        this.fileStabilizationTimers.set(filePath, stabilizationTimer);
        console.log(`[AICodeDetector] ⏳ Waiting ${this.FILE_STABILIZATION_DELAY}ms for file to stabilize before processing...`);
    }

    /**
     * Handles file creation events (for tools like Claude Code)
     */
    private async handleFileCreation(event: vscode.FileCreateEvent): Promise<void> {
        console.log(`[AICodeDetector] 📁 File creation event received: ${event.files.length} file(s)`);
        
        // Only process if extension is active
        const stateManager = StateManager.getInstance();
        if (!stateManager.isActive) {
            console.log('[AICodeDetector] ⚠️  Extension not active, skipping file creation');
            return;
        }

        console.log(`[AICodeDetector] Files created: ${event.files.length}`);

        for (const uri of event.files) {
            console.log(`[AICodeDetector] 📄 Processing created file: ${uri.fsPath}`);

            // Skip if ignoring changes
            if (this.isIgnoringChanges) {
                console.log('[AICodeDetector] Ignoring changes (VibeTeacher insertion in progress)');
                continue;
            }

            try {
                // Read the file content
                const document = await vscode.workspace.openTextDocument(uri);
                const content = document.getText();
                console.log(`[AICodeDetector] 📖 File read successfully, language: ${document.languageId}, lines: ${document.lineCount}`);

                // Check if it's AI-generated
                if (this.isAIGeneratedFile(content, uri.fsPath)) {
                    const insertion = this.createAICodeInsertionFromFile(document);
                    this.accumulateInsertion(insertion);
                    console.log('[AICodeDetector] 🤖 AI-generated file detected (creation):', insertion);
                } else {
                    console.log('[AICodeDetector] ❌ File did not match AI detection heuristics');
                }
            } catch (error) {
                console.error(`[AICodeDetector] Error reading created file: ${error}`);
            }
        }
    }

    /**
     * Handles file save events (for tools like Claude Code modifying existing files)
     */
    private handleFileSave(document: vscode.TextDocument): void {
        console.log(`[AICodeDetector] 💾 File save event: ${document.fileName}`);
        
        // Only process if extension is active
        const stateManager = StateManager.getInstance();
        if (!stateManager.isActive) {
            console.log('[AICodeDetector] ⚠️  Extension not active, skipping file save');
            return;
        }

        console.log(`[AICodeDetector] File saved: ${document.fileName}`);

        // Skip if ignoring changes
        if (this.isIgnoringChanges) {
            console.log('[AICodeDetector] Ignoring changes (VibeTeacher insertion in progress)');
            return;
        }

        // Get file content
        const content = document.getText();

        // Check if it's AI-generated
        if (this.isAIGeneratedFile(content, document.fileName)) {
            const insertion = this.createAICodeInsertionFromFile(document);
            this.accumulateInsertion(insertion);
            console.log('[AICodeDetector] 🤖 AI-generated file detected (save):', insertion);
        } else {
            console.log('[AICodeDetector] ❌ File did not match AI detection heuristics');
        }
    }

    /**
     * Accumulate insertions and manage session timeout for random selection
     */
    private accumulateInsertion(insertion: AICodeInsertion): void {
        // CRITICAL: Check if Review Mode is enabled
        // If Review Mode is disabled, don't process this insertion
        if (this.isReviewModeChecker && !this.isReviewModeChecker()) {
            console.log(`[AICodeDetector] ⏭️ Review Mode disabled, skipping detection: ${insertion.document}`);
            return;
        }

        // CRITICAL: Check if there's already an active challenge for this file
        // This is MORE reliable than time-based cooldown and prevents duplicate questions
        if (this.hasActiveChallengeForFile && this.hasActiveChallengeForFile(insertion.document)) {
            console.log(`[AICodeDetector] ⏭️ File already has active challenge, skipping: ${insertion.document}`);
            return;
        }

        const fileKey = `${insertion.document}-${insertion.startLine}`;
        
        // Check if this file was recently processed
        if (this.recentlyProcessedFiles.has(fileKey)) {
            console.log(`[AICodeDetector] Skipping duplicate detection for: ${insertion.document}`);
            return;
        }

        // Mark as processed
        this.recentlyProcessedFiles.add(fileKey);
        setTimeout(() => {
            this.recentlyProcessedFiles.delete(fileKey);
        }, this.FILE_PROCESS_COOLDOWN);

        // Add to pending insertions
        this.pendingInsertions.push(insertion);

        console.log(`[AICodeDetector] Accumulated insertions: ${this.pendingInsertions.length}`);
        console.log(`[AICodeDetector] File: ${insertion.document}`);

        // Clear existing timer
        if (this.sessionTimer) {
            clearTimeout(this.sessionTimer);
        }

        // Set new timer to process accumulated insertions after session timeout
        this.sessionTimer = setTimeout(() => {
            this.processAccumulatedInsertions();
        }, this.SESSION_TIMEOUT);
    }

    /**
     * Process accumulated insertions by selecting a random one
     */
    private processAccumulatedInsertions(): void {
        if (this.pendingInsertions.length === 0) {
            console.log('[AICodeDetector] No pending insertions to process');
            return;
        }

        console.log(`[AICodeDetector] Processing ${this.pendingInsertions.length} accumulated insertions`);

        // Group insertions by file (document path)
        const fileGroups = new Map<string, AICodeInsertion[]>();
        for (const insertion of this.pendingInsertions) {
            const fileName = insertion.document;
            if (!fileGroups.has(fileName)) {
                fileGroups.set(fileName, []);
            }
            fileGroups.get(fileName)!.push(insertion);
        }

        // Select a random file from all modified files
        const fileNames = Array.from(fileGroups.keys());
        console.log(`[AICodeDetector] Modified files: ${fileNames.length}`);
        fileNames.forEach((name, idx) => {
            console.log(`[AICodeDetector]   ${idx + 1}. ${name}`);
        });

        const randomFileIndex = Math.floor(Math.random() * fileNames.length);
        const selectedFile = fileNames[randomFileIndex];

        // Select a random insertion from the selected file
        const insertions = fileGroups.get(selectedFile)!;
        const randomIndex = Math.floor(Math.random() * insertions.length);
        const selectedInsertion = insertions[randomIndex];

        console.log(`[AICodeDetector] 🎲 Selected random file (${randomFileIndex + 1}/${fileNames.length}): ${selectedFile}`);
        console.log(`[AICodeDetector] 🎲 Selected insertion (${randomIndex + 1}/${insertions.length}):`, selectedInsertion);

        // Emit the selected insertion
        this._onAICodeDetected.fire(selectedInsertion);

        // Clear pending insertions
        this.pendingInsertions = [];
        this.sessionTimer = undefined;
    }

    /**
     * Determines if a change is likely AI-generated
     */
    private isAIGeneratedChange(change: vscode.TextDocumentContentChangeEvent): boolean {
        const text = change.text;
        
        // Count lines in the inserted text
        const lines = text.split('\n');
        const lineCount = lines.length;

        console.log(`[AICodeDetector] Analyzing change: "${text.substring(0, 100)}..."`);
        console.log(`[AICodeDetector] Line count: ${lineCount}, Threshold: ${this.AI_DETECTION_THRESHOLD_LINES}`);

        // Heuristic 1: Large insertion (>5 lines)
        if (lineCount > this.AI_DETECTION_THRESHOLD_LINES) {
            console.log('[AICodeDetector] ✅ Detected by heuristic 1 (>5 lines)');
            return true;
        }

        // Heuristic 2: Multi-line insertion with substantial content
        // (at least 3 lines with more than 20 characters each)
        if (lineCount >= 3) {
            const substantialLines = lines.filter(line => line.trim().length > 20);
            if (substantialLines.length >= 3) {
                console.log(`[AICodeDetector] ✅ Detected by heuristic 2 (3+ substantial lines)`);
                return true;
            }
        }

        // Heuristic 3: Single large line (>200 characters) - often from AI
        if (lineCount === 1 && text.length > 200) {
            console.log('[AICodeDetector] ✅ Detected by heuristic 3 (single large line >200 chars)');
            return true;
        }

        // Heuristic 4: Relaxed detection (2+ lines) - FOR DEBUGGING
        if (lineCount >= 2) {
            console.log('[AICodeDetector] ✅ Detected by relaxed heuristic (2+ lines)');
            return true;
        }

        console.log('[AICodeDetector] ❌ Not detected by any heuristic');
        return false;
    }

    /**
     * Analyzes if an entire file content appears to be AI-generated
     * Used for newly created files or saved files
     */
    private isAIGeneratedFile(content: string, fileName: string): boolean {
        // Skip excluded file types
        if (this.isExcludedFile(fileName)) {
            console.log(`[AICodeDetector] File excluded by extension: ${fileName}`);
            return false;
        }

        // CRITICAL: Skip files that already have VibeTeacher questions
        // This prevents the loop where VibeTeacher detects its own questions
        if (this.isVibeTeacherComment(content)) {
            console.log(`[AICodeDetector] ⏭️  File already has VibeTeacher questions, skipping to avoid loop`);
            return false;
        }

        const lines = content.split('\n');
        const lineCount = lines.length;

        console.log(`[AICodeDetector] Analyzing file: ${fileName}`);
        console.log(`[AICodeDetector] Total lines: ${lineCount}`);

        // Heuristic 1: File with substantial code (>10 lines)
        if (lineCount > 10) {
            const codeLines = lines.filter(line => {
                const trimmed = line.trim();
                return trimmed.length > 0 && 
                       !trimmed.startsWith('//') && 
                       !trimmed.startsWith('/*') && 
                       !trimmed.startsWith('*');
            });
            
            if (codeLines.length > 5) {
                console.log(`[AICodeDetector] ✅ File detected: ${codeLines.length} code lines`);
                return true;
            }
        }

        // Heuristic 2: Relaxed for smaller files (>5 lines with content)
        if (lineCount >= 5) {
            const substantialLines = lines.filter(line => line.trim().length > 20);
            if (substantialLines.length >= 3) {
                console.log(`[AICodeDetector] ✅ File detected: ${substantialLines.length} substantial lines`);
                return true;
            }
        }

        console.log(`[AICodeDetector] ❌ File not detected as AI-generated`);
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
     * Creates an AICodeInsertion from a complete file
     */
    private createAICodeInsertionFromFile(document: vscode.TextDocument): AICodeInsertion {
        const lineCount = document.lineCount;
        const content = document.getText();

        return {
            document: document.fileName,
            startLine: 0,
            endLine: lineCount - 1,
            content: content,
            timestamp: new Date(),
            language: document.languageId
        };
    }

    /**
     * Checks if a file should be excluded from AI detection
     */
    private isExcludedFile(fileName: string): boolean {
        // More permissive - only exclude documentation and config files
        const excluded = ['.md', '.txt', '.json', '.env', '.gitignore', '.yml', '.yaml', '.lock', '.log'];
        const isExcluded = excluded.some(ext => fileName.endsWith(ext));
        
        if (isExcluded) {
            console.log(`[AICodeDetector] 📋 File excluded by extension: ${fileName}`);
        }
        
        return isExcluded;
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
     * Set callback to check if a file has an active challenge
     * This prevents creating duplicate challenges for the same file
     */
    public setActiveChallengeChecker(checker: (filePath: string) => boolean): void {
        this.hasActiveChallengeForFile = checker;
        console.log('[AICodeDetector] ✅ Active challenge checker registered');
    }

    /**
     * Set callback to check if Review Mode is enabled
     * When Review Mode is disabled, AI code detection is ignored
     */
    public setReviewModeChecker(checker: () => boolean): void {
        this.isReviewModeChecker = checker;
        console.log('[AICodeDetector] ✅ Review Mode checker registered');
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
        if (this.sessionTimer) {
            clearTimeout(this.sessionTimer);
        }
        this._onAICodeDetected.dispose();
    }

    /**
     * Start polling for new files every 3 seconds
     * This is a fallback for Claude Code which may not fire standard VSCode events
     */
    private startPollingForNewFiles(): void {
        setInterval(async () => {
            const stateManager = StateManager.getInstance();
            if (!stateManager.isActive || this.isIgnoringChanges) {
                return;
            }

            try {
                const files = await vscode.workspace.findFiles(
                    '**/*.{ts,tsx,js,jsx,py,java,go,rb,php,cs,cpp,c,rs,swift,kt}',
                    '**/node_modules/**'
                );

                for (const file of files) {
                    const filePath = file.fsPath;
                    
                    // Check if this is a NEW file
                    if (!this.knownFiles.has(filePath)) {
                        console.log(`[AICodeDetector] 🔍 POLLING: New file detected: ${filePath}`);
                        
                        // Add to known files
                        this.knownFiles.add(filePath);

                        try {
                            const document = await vscode.workspace.openTextDocument(file);
                            const content = document.getText();

                            // Check if it looks like AI-generated
                            if (this.isAIGeneratedFile(content, filePath)) {
                                const insertion = this.createAICodeInsertionFromFile(document);
                                this.accumulateInsertion(insertion);
                                console.log('[AICodeDetector] 🤖 AI-generated file detected (polling):', insertion);
                            }
                        } catch (error) {
                            console.error('[AICodeDetector] Error processing polled file:', error);
                        }
                    }
                }
            } catch (error) {
                console.error('[AICodeDetector] Error polling for files:', error);
            }
        }, 3000); // Poll every 3 seconds
    }
}

