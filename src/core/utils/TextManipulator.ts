import * as vscode from 'vscode';

/**
 * Handles insertion and removal of temporary VibeTeacher comments
 */
export class TextManipulator {
    private static readonly COMMENT_PREFIX = '// VibeTeacher:';
    private static readonly RESPONSE_START = '// >>> Respuesta:';
    private static readonly RESPONSE_END = '// <<<';

    /**
     * Insert a question comment above a specific line
     * Returns the number of lines inserted, or 0 if insertion failed
     */
    public static async insertQuestion(
        document: vscode.TextDocument,
        lineNumber: number,
        question: string,
        highlightedLines: number[]
    ): Promise<number> {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.document !== document) {
            return 0;
        }

        const commentSyntax = this.getCommentSyntax(document.languageId);
        const indent = this.getLineIndentation(document, lineNumber);

        // Build the comment block
        const commentLines: string[] = [
            `${indent}${commentSyntax} VibeTeacher: ${question}`,
            `${indent}${commentSyntax}`,
            `${indent}${commentSyntax} >>> Respuesta:`,
            `${indent}${commentSyntax} Escribe tu respuesta aquí...`,
            `${indent}${commentSyntax} <<<`,
            ''
        ];

        const position = new vscode.Position(lineNumber, 0);
        const success = await editor.edit((editBuilder) => {
            editBuilder.insert(position, commentLines.join('\n'));
        });

        // Return the number of lines inserted if successful, 0 otherwise
        return success ? commentLines.length : 0;
    }

    /**
     * Extract user's response from the comment block
     */
    public static extractResponse(
        document: vscode.TextDocument,
        startLine: number,
        endLine: number
    ): string | null {
        let response = '';
        let inResponseBlock = false;

        for (let i = startLine; i <= endLine && i < document.lineCount; i++) {
            const line = document.lineAt(i).text.trim();
            
            if (line.includes('>>> Respuesta:')) {
                inResponseBlock = true;
                continue;
            }
            
            if (line.includes('<<<')) {
                break;
            }
            
            if (inResponseBlock) {
                // Remove comment syntax
                const cleaned = this.removeCommentSyntax(line, document.languageId);
                if (cleaned && cleaned !== 'Escribe tu respuesta aquí...') {
                    response += cleaned + '\n';
                }
            }
        }

        return response.trim() || null;
    }

    /**
     * Feature 2: Check if response contains answer completion keyword "..."
     * Only detects "..." within the response block, not in code
     * IMPORTANT: Only returns true if the line contains EXACTLY "..." (ignoring whitespace)
     */
    public static containsAnswerKeyword(
        document: vscode.TextDocument,
        startLine: number,
        endLine: number
    ): boolean {
        let inResponseBlock = false;

        for (let i = startLine; i <= endLine && i < document.lineCount; i++) {
            const line = document.lineAt(i).text;
            
            if (line.includes('>>> Respuesta:')) {
                inResponseBlock = true;
                continue;
            }
            
            if (line.includes('<<<')) {
                break;
            }
            
            if (inResponseBlock) {
                // Remove comment syntax to check actual content
                const cleaned = this.removeCommentSyntax(line, document.languageId);
                // Check for EXACTLY three dots and nothing else (only whitespace allowed)
                // This ensures we only detect when the user types exactly "..." as their complete response
                if (cleaned === '...') {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Feature 3: Check if response contains skip keyword "omitir"
     * Only detects "omitir" within the response block
     * IMPORTANT: Only returns true if "omitir" is the complete response on a line
     */
    public static containsSkipKeyword(
        document: vscode.TextDocument,
        startLine: number,
        endLine: number
    ): boolean {
        let inResponseBlock = false;

        for (let i = startLine; i <= endLine && i < document.lineCount; i++) {
            const line = document.lineAt(i).text;
            
            if (line.includes('>>> Respuesta:')) {
                inResponseBlock = true;
                continue;
            }
            
            if (line.includes('<<<')) {
                break;
            }
            
            if (inResponseBlock) {
                // Remove comment syntax to check actual content
                const cleaned = this.removeCommentSyntax(line, document.languageId);
                // Check if the line contains ONLY the word "omitir" (case-insensitive)
                // This ensures we only detect when the user types "omitir" as their complete response
                if (cleaned.toLowerCase() === 'omitir') {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Remove all VibeTeacher comments from a document
     */
    public static async removeQuestionBlock(
        document: vscode.TextDocument,
        startLine: number
    ): Promise<boolean> {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.document !== document) {
            return false;
        }

        // Find the end of the VibeTeacher comment block
        let endLine = startLine;
        for (let i = startLine; i < document.lineCount; i++) {
            const line = document.lineAt(i).text;
            if (line.includes('<<<')) {
                endLine = i + 1; // Include the closing line
                break;
            }
            if (i > startLine + 20) { // Safety limit
                break;
            }
        }

        // Remove the entire block including the empty line after
        if (endLine < document.lineCount && document.lineAt(endLine).text.trim() === '') {
            endLine++;
        }

        const range = new vscode.Range(
            new vscode.Position(startLine, 0),
            new vscode.Position(endLine, 0)
        );

        const success = await editor.edit((editBuilder) => {
            editBuilder.delete(range);
        });

        return success;
    }

    /**
     * Find all VibeTeacher comment blocks in a document
     */
    public static findQuestionBlocks(document: vscode.TextDocument): Array<{startLine: number, endLine: number}> {
        const blocks: Array<{startLine: number, endLine: number}> = [];
        let currentBlock: {startLine: number, endLine: number} | null = null;

        for (let i = 0; i < document.lineCount; i++) {
            const line = document.lineAt(i).text;
            
            if (line.includes('VibeTeacher:') && !currentBlock) {
                currentBlock = { startLine: i, endLine: i };
            }
            
            if (currentBlock && line.includes('<<<')) {
                currentBlock.endLine = i;
                blocks.push(currentBlock);
                currentBlock = null;
            }
        }

        return blocks;
    }

    /**
     * Get comment syntax for a language
     */
    private static getCommentSyntax(languageId: string): string {
        const commentMap: { [key: string]: string } = {
            'typescript': '//',
            'javascript': '//',
            'python': '#',
            'java': '//',
            'cpp': '//',
            'csharp': '//',
            'go': '//',
            'rust': '//',
            'php': '//',
            'ruby': '#',
            'swift': '//',
            'kotlin': '//',
        };

        return commentMap[languageId] || '//';
    }

    /**
     * Get indentation of a specific line
     */
    private static getLineIndentation(document: vscode.TextDocument, lineNumber: number): string {
        if (lineNumber >= document.lineCount) {
            return '';
        }
        
        const line = document.lineAt(lineNumber).text;
        const match = line.match(/^(\s*)/);
        return match ? match[1] : '';
    }

    /**
     * Remove comment syntax from a line
     */
    private static removeCommentSyntax(line: string, languageId: string): string {
        const commentSyntax = this.getCommentSyntax(languageId);
        return line.replace(new RegExp(`^\\s*${commentSyntax.replace('/', '\\/')}\\s*`), '').trim();
    }

    /**
     * Check if a line is a VibeTeacher comment
     */
    public static isVibeTeacherComment(line: string): boolean {
        return line.includes('VibeTeacher:') || 
               line.includes('>>> Respuesta:') || 
               line.includes('<<<');
    }
}

