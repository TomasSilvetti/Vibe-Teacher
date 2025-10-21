import * as vscode from 'vscode';

/**
 * Manages visual decorations (highlights) for code lines
 */
export class DecorationManager {
    private decorationType: vscode.TextEditorDecorationType;
    private activeDecorations: Map<string, vscode.Range[]> = new Map();

    constructor() {
        this.decorationType = vscode.window.createTextEditorDecorationType({
            backgroundColor: new vscode.ThemeColor('editor.wordHighlightBackground'),
            borderRadius: '3px',
            borderWidth: '1px',
            borderStyle: 'solid',
            borderColor: new vscode.ThemeColor('editorInfo.foreground'),
            isWholeLine: true,
            overviewRulerColor: 'rgba(147, 51, 234, 0.7)',
            overviewRulerLane: vscode.OverviewRulerLane.Right,
            light: {
                backgroundColor: 'rgba(147, 51, 234, 0.1)',
                borderColor: 'rgba(147, 51, 234, 0.5)'
            },
            dark: {
                backgroundColor: 'rgba(147, 51, 234, 0.15)',
                borderColor: 'rgba(192, 132, 252, 0.5)'
            }
        });
    }

    /**
     * Highlight specific lines in a document
     */
    public highlightLines(
        document: vscode.TextDocument,
        lines: number[]
    ): void {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.document !== document) {
            return;
        }

        const ranges: vscode.Range[] = lines.map(lineNum => {
            const line = document.lineAt(lineNum);
            return new vscode.Range(
                new vscode.Position(lineNum, 0),
                new vscode.Position(lineNum, line.text.length)
            );
        });

        editor.setDecorations(this.decorationType, ranges);
        this.activeDecorations.set(document.uri.toString(), ranges);
    }

    /**
     * Clear highlights from a specific document
     */
    public clearHighlights(document: vscode.TextDocument): void {
        const editor = vscode.window.activeTextEditor;
        if (editor && editor.document === document) {
            editor.setDecorations(this.decorationType, []);
        }
        this.activeDecorations.delete(document.uri.toString());
    }

    /**
     * Clear all highlights from all documents
     */
    public clearAllHighlights(): void {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            editor.setDecorations(this.decorationType, []);
        }
        this.activeDecorations.clear();
    }

    /**
     * Get active decorations for a document
     */
    public getActiveDecorations(document: vscode.TextDocument): vscode.Range[] | undefined {
        return this.activeDecorations.get(document.uri.toString());
    }

    /**
     * Check if highlighting is enabled in settings
     */
    public static isHighlightingEnabled(): boolean {
        const config = vscode.workspace.getConfiguration('vibeteacher');
        return config.get('highlightingEnabled', true);
    }

    /**
     * Dispose resources
     */
    public dispose(): void {
        this.decorationType.dispose();
        this.activeDecorations.clear();
    }
}

