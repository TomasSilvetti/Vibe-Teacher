import * as vscode from 'vscode';
import { TextManipulator } from './TextManipulator';
import { DecorationManager } from '../../ui/decorations/DecorationManager';

/**
 * Manages cleanup of temporary VibeTeacher artifacts
 */
export class CleanupManager {
    private static debugMode: boolean = false;

    /**
     * Enable or disable debug mode (keeps comments for debugging)
     */
    public static setDebugMode(enabled: boolean): void {
        CleanupManager.debugMode = enabled;
    }

    /**
     * Clean up all VibeTeacher artifacts from a document
     */
    public static async cleanupDocument(
        document: vscode.TextDocument,
        decorationManager: DecorationManager
    ): Promise<void> {
        if (CleanupManager.debugMode) {
            console.log('Debug mode enabled - skipping cleanup');
            return;
        }

        // Find all VibeTeacher comment blocks
        const blocks = TextManipulator.findQuestionBlocks(document);

        // Remove each block (in reverse order to maintain line numbers)
        for (let i = blocks.length - 1; i >= 0; i--) {
            const block = blocks[i];
            await TextManipulator.removeQuestionBlock(document, block.startLine);
        }

        // Clear all decorations
        decorationManager.clearHighlights(document);

        console.log(`Cleaned up ${blocks.length} question blocks from ${document.fileName}`);
    }

    /**
     * Clean up a specific question block
     */
    public static async cleanupQuestionBlock(
        document: vscode.TextDocument,
        startLine: number,
        decorationManager: DecorationManager
    ): Promise<void> {
        if (CleanupManager.debugMode) {
            console.log('Debug mode enabled - skipping cleanup');
            return;
        }

        // Remove the comment block
        await TextManipulator.removeQuestionBlock(document, startLine);

        // Clear decorations for this document
        decorationManager.clearHighlights(document);

        console.log(`Cleaned up question block at line ${startLine} in ${document.fileName}`);
    }

    /**
     * Clean up all VibeTeacher artifacts from all open documents
     */
    public static async cleanupAllDocuments(
        decorationManager: DecorationManager
    ): Promise<void> {
        if (CleanupManager.debugMode) {
            console.log('Debug mode enabled - skipping cleanup');
            return;
        }

        const documents = vscode.workspace.textDocuments;
        let totalCleaned = 0;

        for (const document of documents) {
            const blocks = TextManipulator.findQuestionBlocks(document);
            if (blocks.length > 0) {
                await CleanupManager.cleanupDocument(document, decorationManager);
                totalCleaned += blocks.length;
            }
        }

        // Clear all decorations
        decorationManager.clearAllHighlights();

        console.log(`Cleaned up ${totalCleaned} question blocks from all documents`);
    }

    /**
     * Check if a document has any VibeTeacher artifacts
     */
    public static hasArtifacts(document: vscode.TextDocument): boolean {
        const blocks = TextManipulator.findQuestionBlocks(document);
        return blocks.length > 0;
    }

    /**
     * Get count of VibeTeacher artifacts in a document
     */
    public static getArtifactCount(document: vscode.TextDocument): number {
        const blocks = TextManipulator.findQuestionBlocks(document);
        return blocks.length;
    }
}


