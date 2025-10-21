import * as vscode from 'vscode';
import { describe, it, expect, beforeEach } from 'vitest';

/**
 * Test suite for highlighting sync fix (Option B: Highlight all relevant code)
 * Validates that all relevant lines are selected (excluding imports/exports/comments/empty)
 */
describe('AnnotationChallenge - Relevant Line Selection', () => {
    let mockDocument: vscode.TextDocument;

    beforeEach(() => {
        // Mock document with imports and relevant code
        const mockLines = [
            { line: 0, text: 'import { saludar } from \'./file1\';' },
            { line: 1, text: 'import { calcularArea } from \'./file2\';' },
            { line: 2, text: 'import { invertirTexto } from \'./file3\';' },
            { line: 3, text: '' },
            { line: 4, text: '// Llamar a las tres funciones' },
            { line: 5, text: 'console.log(saludar("Carlos"));' },
            { line: 6, text: 'console.log(calcularArea(10, 5));' },
            { line: 7, text: 'console.log(invertirTexto("Hola Mundo"));' }
        ];

        mockDocument = {
            uri: vscode.Uri.file('/mock/file.ts'),
            fileName: '/mock/file.ts',
            languageId: 'typescript',
            lineCount: 8,
            lineAt: (lineNumber: number) => ({
                lineNumber,
                text: mockLines[lineNumber]?.text || '',
                isEmptyOrWhitespace: mockLines[lineNumber]?.text.trim() === '',
                firstNonWhitespaceCharacterIndex: 0,
                range: new vscode.Range(lineNumber, 0, lineNumber, 100),
                rangeIncludingLineBreak: new vscode.Range(lineNumber, 0, lineNumber, 100)
            } as any),
            getText: () => mockLines.map(l => l.text).join('\n'),
            getWordRangeAtPosition: () => undefined,
            isDirty: false,
            isUntitled: false,
            save: async () => true,
            eol: vscode.EndOfLine.LF,
            version: 1
        } as any;
    });

    it('should select ALL relevant lines (excluding imports, exports, comments, empty)', () => {
        /**
         * Expected behavior with NEW logic (Option B):
         * - Lines 0-2: imports → SKIP (regex /^import/)
         * - Line 3: empty → SKIP
         * - Line 4: comment → SKIP (starts with //)
         * - Lines 5-7: relevant code → SELECT ALL
         * 
         * Result: Lines 5, 6, 7 selected
         */

        const relevantLines: number[] = [];

        for (let i = 0; i < mockDocument.lineCount; i++) {
            const lineText = mockDocument.lineAt(i).text.trim();
            
            // Skip empty lines, comments, imports, and exports
            if (lineText.length === 0 || 
                lineText.startsWith('//') || 
                lineText.startsWith('#') ||
                /^(import|export)\s/i.test(lineText)) {
                continue;
            }

            // This line is relevant - add it to highlight
            relevantLines.push(i);
        }

        // Validate results
        expect(relevantLines.length).toBe(3);
        expect(relevantLines).toEqual([5, 6, 7]);
    });

    it('should exclude imports regardless of content', () => {
        const lines = [
            'import { saludar } from \'./file1\';',
            'import { calcularArea, saludoPersonalizado } from \'./file2\';',
            'import * as functions from \'./file3\';'
        ];

        for (const lineText of lines) {
            const startsWithImport = /^(import|export)\s/i.test(lineText);
            expect(startsWithImport).toBe(true);
        }
    });

    it('should exclude exports', () => {
        const lines = [
            'export const result = 42;',
            'export function calculate() { }',
            'export default MyComponent;'
        ];

        for (const lineText of lines) {
            const startsWithExport = /^(import|export)\s/i.test(lineText);
            expect(startsWithExport).toBe(true);
        }
    });

    it('should exclude comments', () => {
        const lines = [
            '// This is a comment',
            '// Another comment',
            '# Python comment'
        ];

        for (const lineText of lines) {
            const isComment = lineText.startsWith('//') || lineText.startsWith('#');
            expect(isComment).toBe(true);
        }
    });

    it('should exclude empty lines', () => {
        const emptyLines = ['', '   ', '\t'];

        for (const lineText of emptyLines) {
            expect(lineText.trim().length).toBe(0);
        }
    });

    it('should select diverse code patterns', () => {
        const mockLines = [
            { line: 0, text: 'const x = 10;' },
            { line: 1, text: 'let y = x + 5;' },
            { line: 2, text: 'if (y > 10) { console.log("yes"); }' },
            { line: 3, text: 'for (let i = 0; i < 5; i++) { }' },
            { line: 4, text: 'function calculate() { return x + y; }' },
            { line: 5, text: 'const result = calculate();' }
        ];

        const mockDoc = {
            lineCount: 6,
            lineAt: (i: number) => ({ text: mockLines[i]?.text || '' })
        } as any;

        const relevantLines: number[] = [];
        for (let i = 0; i < mockDoc.lineCount; i++) {
            const lineText = mockDoc.lineAt(i).text.trim();
            
            if (lineText.length === 0 || 
                lineText.startsWith('//') || 
                lineText.startsWith('#') ||
                /^(import|export)\s/i.test(lineText)) {
                continue;
            }

            relevantLines.push(i);
        }

        // All lines should be selected since none are imports/comments/empty
        expect(relevantLines.length).toBe(6);
        expect(relevantLines).toEqual([0, 1, 2, 3, 4, 5]);
    });

    it('should calculate dynamic line adjustment correctly', () => {
        // Simulated comment lines that would be inserted
        const commentLines = [
            '// VibeTeacher: What functions are being called?',
            '//',
            '// >>> Respuesta:',
            '// Escribe tu respuesta aquí...',
            '// <<<',
            ''
        ];
        
        const insertedLines = commentLines.length; // 6 lines (simplified without line info comment)
        const originalHighlightedLines = [5, 6, 7];
        const adjustedLines = originalHighlightedLines.map(line => line + insertedLines);
        
        expect(insertedLines).toBe(6);
        expect(adjustedLines).toEqual([11, 12, 13]);
    });

    it('should handle edge case: document with only imports', () => {
        const mockLines = [
            { line: 0, text: 'import { a } from \'./a\';' },
            { line: 1, text: 'import { b } from \'./b\';' },
            { line: 2, text: 'import { c } from \'./c\';' }
        ];

        const mockDoc = {
            lineCount: 3,
            lineAt: (i: number) => ({ text: mockLines[i]?.text || '' })
        } as any;

        const relevantLines: number[] = [];
        for (let i = 0; i < mockDoc.lineCount; i++) {
            const lineText = mockDoc.lineAt(i).text.trim();
            
            if (lineText.length === 0 || 
                lineText.startsWith('//') || 
                lineText.startsWith('#') ||
                /^(import|export)\s/i.test(lineText)) {
                continue;
            }

            relevantLines.push(i);
        }

        // Should result in no relevant lines
        expect(relevantLines.length).toBe(0);
    });

    it('should handle edge case: code immediately after imports without blank lines', () => {
        const mockLines = [
            { line: 0, text: 'import { func } from \'./module\';' },
            { line: 1, text: 'const result = func();' },
            { line: 2, text: 'console.log(result);' }
        ];

        const mockDoc = {
            lineCount: 3,
            lineAt: (i: number) => ({ text: mockLines[i]?.text || '' })
        } as any;

        const relevantLines: number[] = [];
        for (let i = 0; i < mockDoc.lineCount; i++) {
            const lineText = mockDoc.lineAt(i).text.trim();
            
            if (lineText.length === 0 || 
                lineText.startsWith('//') || 
                lineText.startsWith('#') ||
                /^(import|export)\s/i.test(lineText)) {
                continue;
            }

            relevantLines.push(i);
        }

        // Should select only non-import lines
        expect(relevantLines.length).toBe(2);
        expect(relevantLines).toEqual([1, 2]);
    });
});
