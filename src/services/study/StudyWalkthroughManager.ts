import * as vscode from 'vscode';
import { CodeFragment, StudyWalkthroughState } from '../../types/StudyWalkthrough';
import { DecorationManager } from '../../ui/decorations/DecorationManager';
import { StateManager } from '../../core/config/StateManager';
import { ClaudeService } from '../llm/ClaudeService';
import { StudyWalkthroughDetector } from './StudyWalkthroughDetector';

/**
 * Manages Study Walkthrough sessions and fragment navigation
 */
export class StudyWalkthroughManager {
    private fragments: CodeFragment[] = [];
    private currentIndex: number = -1;
    private isActive: boolean = false;
    private decorationManager: DecorationManager;
    private stateManager: StateManager;
    private claudeService: ClaudeService;
    private studyWalkthroughDetector: StudyWalkthroughDetector;
    private insertedCommentRanges: Map<string, { startLine: number; endLine: number }> = new Map();
    private explainedLines: Map<string, Set<number>> = new Map();

    private _onWalkthroughStateChanged = new vscode.EventEmitter<{
        isActive: boolean;
        currentIndex: number;
        totalFragments: number;
        currentFile?: string;
        currentLines?: { start: number; end: number };
    }>();
    
    public readonly onWalkthroughStateChanged = this._onWalkthroughStateChanged.event;

    constructor(
        private context: vscode.ExtensionContext,
        decorationManager: DecorationManager,
        stateManager: StateManager,
        claudeService: ClaudeService,
        studyWalkthroughDetector: StudyWalkthroughDetector
    ) {
        this.decorationManager = decorationManager;
        this.stateManager = stateManager;
        this.claudeService = claudeService;
        this.studyWalkthroughDetector = studyWalkthroughDetector;
    }

    /**
     * Inicia una sesión de Study Walkthrough
     */
    public async startWalkthrough(fragments: CodeFragment[]): Promise<void> {
        if (fragments.length === 0) {
            vscode.window.showWarningMessage('No hay fragmentos para iniciar el estudio');
            return;
        }

        this.fragments = [...fragments];
        this.currentIndex = 0;
        this.isActive = true;
        this.insertedCommentRanges.clear();
        this.explainedLines.clear();

        // Desactivar el detector durante el walkthrough para evitar detecciones espurias
        this.studyWalkthroughDetector.disableDetection();

        console.log(`[StudyWalkthroughManager] ▶ Walkthrough iniciado con ${this.fragments.length} fragmentos`);

        // Mostrar primer fragmento
        await this.displayCurrentFragment();
        this.emitStateChange();
    }

    /**
     * Navega al siguiente fragmento
     */
    public async navigateNext(): Promise<void> {
        if (!this.isActive || this.currentIndex >= this.fragments.length - 1) {
            return;
        }

        // Limpiar comentario y decoraciones del fragmento actual
        await this.cleanupCurrentFragment();

        this.currentIndex++;
        console.log(`[StudyWalkthroughManager] ➡️ Navegando al fragmento ${this.currentIndex + 1} de ${this.fragments.length}`);

        await this.displayCurrentFragment();
        this.emitStateChange();
    }

    /**
     * Navega al fragmento anterior
     */
    public async navigatePrevious(): Promise<void> {
        if (!this.isActive || this.currentIndex <= 0) {
            return;
        }

        // Limpiar comentario y decoraciones del fragmento actual
        await this.cleanupCurrentFragment();

        this.currentIndex--;
        console.log(`[StudyWalkthroughManager] ⬅️ Navegando al fragmento ${this.currentIndex + 1} de ${this.fragments.length}`);

        await this.displayCurrentFragment();
        this.emitStateChange();
    }

    /**
     * Finaliza la sesión de Study Walkthrough
     */
    public async finishWalkthrough(): Promise<void> {
        if (!this.isActive) {
            return;
        }

        const response = await vscode.window.showWarningMessage(
            '¿Finalizar estudio? Se perderán los fragmentos detectados',
            'Finalizar',
            'Cancelar'
        );

        if (response !== 'Finalizar') {
            return;
        }

        // Limpiar todos los comentarios y decoraciones
        await this.cleanupAllFragments();

        this.fragments = [];
        this.currentIndex = -1;
        this.isActive = false;
        this.insertedCommentRanges.clear();
        this.explainedLines.clear();

        console.log('[StudyWalkthroughManager] ✅ Walkthrough finalizado');
        this.emitStateChange();

        // Reactivar el detector después de un pequeño delay para evitar que detecte los cambios de limpieza
        setTimeout(() => {
            this.studyWalkthroughDetector.enableDetection();
            console.log('[StudyWalkthroughManager] ✅ Detector reactivado');
        }, 150);

        vscode.window.showInformationMessage('Estudio finalizado. Volviendo al modo de detección.');
    }

    /**
     * Obtiene el fragmento actual
     */
    public getCurrentFragment(): CodeFragment | undefined {
        if (this.currentIndex >= 0 && this.currentIndex < this.fragments.length) {
            return this.fragments[this.currentIndex];
        }
        return undefined;
    }

    /**
     * Verifica si hay superposición significativa entre las líneas relevantes y las ya explicadas
     * Retorna true si >50% de las líneas relevantes ya fueron explicadas
     */
    private hasDuplicateExplanation(filePath: string, relevantLines: number[]): boolean {
        if (relevantLines.length === 0) {
            return false;
        }

        const explainedSet = this.explainedLines.get(filePath);
        if (!explainedSet) {
            return false;
        }

        const duplicateLines = relevantLines.filter(line => explainedSet.has(line));
        const overlapPercentage = (duplicateLines.length / relevantLines.length) * 100;
        
        if (overlapPercentage > 50) {
            console.log(`[StudyWalkthroughManager] ⚠️ Superposición detectada: ${overlapPercentage.toFixed(0)}% de las líneas ya fueron explicadas`);
            return true;
        }

        return false;
    }

    /**
     * Registra líneas como explicadas para evitar duplicados en la sesión
     */
    private registerExplainedLines(filePath: string, relevantLines: number[]): void {
        if (!this.explainedLines.has(filePath)) {
            this.explainedLines.set(filePath, new Set());
        }

        const explainedSet = this.explainedLines.get(filePath)!;
        for (const line of relevantLines) {
            explainedSet.add(line);
        }
    }

    /**
     * Obtiene el progreso de navegación
     */
    public getProgress(): { current: number; total: number; isFirst: boolean; isLast: boolean } {
        return {
            current: this.isActive ? this.currentIndex + 1 : 0,
            total: this.fragments.length,
            isFirst: this.currentIndex === 0,
            isLast: this.currentIndex === this.fragments.length - 1
        };
    }

    /**
     * Verifica si el walkthrough está activo
     */
    public isWalkthroughActive(): boolean {
        return this.isActive;
    }

    /**
     * Muestra el fragmento actual en el editor con explicación generada por IA
     */
    private async displayCurrentFragment(): Promise<void> {
        const fragment = this.getCurrentFragment();
        if (!fragment) {
            return;
        }

        try {
            // Abrir archivo
            const document = await vscode.workspace.openTextDocument(fragment.filePath);
            const editor = await vscode.window.showTextDocument(document, {
                preview: false,
                preserveFocus: false
            });

            // Generar o usar explicación cacheada
            let explanation = fragment.explanation;
            let relevantLines = fragment.relevantLines;

            if (!explanation && this.claudeService.hasApiKey()) {
                try {
                    console.log('[StudyWalkthroughManager] 🤖 Generando explicación con IA...');
                    
                    // Obtener líneas excluidas (ya explicadas en este archivo)
                    const excludedLines = Array.from(this.explainedLines.get(fragment.filePath) || new Set<number>()) as number[];
                    
                    let result = await this.claudeService.generateExplanation(
                        fragment.content,
                        fragment.language,
                        fragment.startLine,  // Línea inicial absoluta del documento
                        fragment.endLine,    // Línea final absoluta del documento
                        excludedLines
                    );
                    explanation = result.explanation;
                    relevantLines = result.relevantLines;
                    
                    // Verificar si hay duplicados
                    if (this.hasDuplicateExplanation(fragment.filePath, relevantLines)) {
                        console.log('[StudyWalkthroughManager] 🔄 Re-generando explicación para evitar duplicados...');
                        // Re-generar sin incluir estas líneas específicas
                        const allExcludedLines = [...excludedLines, ...relevantLines];
                        
                        result = await this.claudeService.generateExplanation(
                            fragment.content,
                            fragment.language,
                            fragment.startLine,
                            fragment.endLine,
                            allExcludedLines
                        );
                        explanation = result.explanation;
                        relevantLines = result.relevantLines;
                    }
                    
                    // Cachear en el fragmento
                    fragment.explanation = explanation;
                    fragment.relevantLines = relevantLines;
                    
                    // Registrar líneas como explicadas
                    if (relevantLines && relevantLines.length > 0) {
                        this.registerExplainedLines(fragment.filePath, relevantLines);
                    }
                    
                    console.log('[StudyWalkthroughManager] ✅ Explicación generada');
                } catch (error) {
                    console.error('[StudyWalkthroughManager] Error generando explicación:', error);
                    vscode.window.showWarningMessage('No se pudo generar la explicación con IA');
                }
            } else if (explanation && relevantLines) {
                // Si ya hay explicación cacheada, registrar las líneas como explicadas
                this.registerExplainedLines(fragment.filePath, relevantLines);
            }

            // Insertar comentario de explicación si existe
            if (explanation) {
                const commentRange = await this.insertExplanationComment(document, editor, explanation, relevantLines);
                
                // Resaltar solo las líneas relevantes (si existen)
                if (relevantLines && relevantLines.length > 0) {
                    // Calcular el número de líneas de comentario insertadas (incluyendo la línea en blanco)
                    const commentLineCount = commentRange.end.line - commentRange.start.line;
                    
                    // Ajustar las líneas relevantes por el offset del comentario insertado
                    const adjustedRelevantLines = relevantLines.map(line => line + commentLineCount);
                    
                    if (adjustedRelevantLines.length > 0) {
                        this.decorationManager.highlightLines(document, adjustedRelevantLines);
                        console.log(`[StudyWalkthroughManager] 📍 Resaltadas líneas relevantes: ${adjustedRelevantLines.join(', ')}`);
                    }
                }
            }

            // Posicionar el cursor en la primera línea del fragmento
            const startPosition = new vscode.Position(fragment.startLine, 0);
            editor.selection = new vscode.Selection(startPosition, startPosition);
            editor.revealRange(
                new vscode.Range(startPosition, startPosition),
                vscode.TextEditorRevealType.InCenter
            );

            console.log(`[StudyWalkthroughManager] 📝 Fragmento mostrado: ${fragment.filePath} (líneas ${fragment.startLine + 1}-${fragment.endLine + 1})`);
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error mostrando fragmento:', error);
            vscode.window.showErrorMessage(`No se pudo abrir el archivo: ${fragment.filePath}`);
        }
    }

    /**
     * Envuelve texto de comentario en múltiples líneas con límite de caracteres
     */
    private wrapCommentText(text: string, maxLength: number = 80): string[] {
        const lines: string[] = [];
        const paragraphs = text.split('\n');
        
        for (const paragraph of paragraphs) {
            if (paragraph.trim().length === 0) {
                lines.push('');
                continue;
            }
            
            const words = paragraph.split(' ');
            let currentLine = '';
            
            for (const word of words) {
                if (currentLine.length + word.length + 1 <= maxLength) {
                    currentLine += (currentLine.length > 0 ? ' ' : '') + word;
                } else {
                    if (currentLine.length > 0) {
                        lines.push(currentLine);
                    }
                    currentLine = word;
                }
            }
            
            if (currentLine.length > 0) {
                lines.push(currentLine);
            }
        }
        
        return lines;
    }

    /**
     * Inserta un comentario de explicación en el código
     */
    private async insertExplanationComment(
        document: vscode.TextDocument,
        editor: vscode.TextEditor,
        explanation: string,
        relevantLines?: number[]
    ): Promise<vscode.Range> {
        try {
            const fragment = this.getCurrentFragment();
            if (!fragment) {
                return new vscode.Range(0, 0, 0, 0); // Invalid range
            }

            // Dividir y envolver la explicación en múltiples líneas
            const wrappedLines = this.wrapCommentText(explanation, 80);
            const commentLines = wrappedLines.map((line, index) => 
                index === 0 ? `// 📚 VibeTeacher: ${line}` : `// ${line}`
            );

            // Determinar la posición de inserción
            // Si hay líneas relevantes, insertar antes de la primera; si no, en el inicio del fragmento
            let insertPosition: vscode.Position;
            if (relevantLines && relevantLines.length > 0) {
                const firstRelevantLine = Math.min(...relevantLines);
                insertPosition = new vscode.Position(firstRelevantLine, 0);
            } else {
                insertPosition = new vscode.Position(fragment.startLine, 0);
            }

            // Insertar comentario con línea en blanco de separación
            const insertText = commentLines.join('\n') + '\n\n';

            const edit = new vscode.WorkspaceEdit();
            edit.insert(document.uri, insertPosition, insertText);
            await vscode.workspace.applyEdit(edit);

            // Calcular el rango del comentario insertado
            const commentEndLine = insertPosition.line + commentLines.length;
            this.insertedCommentRanges.set(document.uri.toString(), {
                startLine: insertPosition.line,
                endLine: commentEndLine
            });

            // Aplicar decoración violeta al comentario
            const commentRanges: vscode.Range[] = [];
            for (let i = insertPosition.line; i <= commentEndLine && i < document.lineCount; i++) {
                const line = document.lineAt(i);
                commentRanges.push(new vscode.Range(
                    new vscode.Position(i, 0),
                    new vscode.Position(i, line.text.length)
                ));
            }
            this.decorationManager.decorateCommentBlock(document, insertPosition.line, commentEndLine);

            console.log('[StudyWalkthroughManager] 💬 Comentario de explicación insertado');
            return new vscode.Range(insertPosition, new vscode.Position(commentEndLine + 1, 0));
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error insertando comentario:', error);
            return new vscode.Range(0, 0, 0, 0); // Invalid range
        }
    }

    /**
     * Limpia el comentario y decoraciones del fragmento actual
     */
    private async cleanupCurrentFragment(): Promise<void> {
        const fragment = this.getCurrentFragment();
        if (!fragment) {
            return;
        }

        try {
            const document = await vscode.workspace.openTextDocument(fragment.filePath);
            
            // Limpiar comentario si existe
            const commentRange = this.insertedCommentRanges.get(document.uri.toString());
            if (commentRange) {
                const edit = new vscode.WorkspaceEdit();
                
                // Eliminar las líneas del comentario
                for (let i = commentRange.endLine; i >= commentRange.startLine; i--) {
                    if (i < document.lineCount) {
                        const line = document.lineAt(i);
                        const range = new vscode.Range(
                            new vscode.Position(i, 0),
                            new vscode.Position(i + 1, 0)
                        );
                        edit.delete(document.uri, range);
                    }
                }
                
                await vscode.workspace.applyEdit(edit);
                this.insertedCommentRanges.delete(document.uri.toString());
                console.log('[StudyWalkthroughManager] 🧹 Comentario limpiado');
            }

            // Limpiar decoraciones
            this.decorationManager.clearHighlights(document);
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error limpiando fragmento:', error);
        }
    }

    /**
     * Limpia todos los comentarios y decoraciones de todos los fragmentos
     */
    private async cleanupAllFragments(): Promise<void> {
        try {
            // Limpiar todos los comentarios insertados
            for (const [uri, range] of this.insertedCommentRanges.entries()) {
                try {
                    const document = await vscode.workspace.openTextDocument(vscode.Uri.parse(uri));
                    const edit = new vscode.WorkspaceEdit();
                    
                    // Eliminar las líneas del comentario
                    for (let i = range.endLine; i >= range.startLine; i--) {
                        if (i < document.lineCount) {
                            const line = document.lineAt(i);
                            const deleteRange = new vscode.Range(
                                new vscode.Position(i, 0),
                                new vscode.Position(i + 1, 0)
                            );
                            edit.delete(document.uri, deleteRange);
                        }
                    }
                    
                    await vscode.workspace.applyEdit(edit);
                } catch (error) {
                    console.error('[StudyWalkthroughManager] Error limpiando comentario:', error);
                }
            }

            // Limpiar decoraciones del editor actual
            this.decorationManager.clearAllHighlights();
            this.insertedCommentRanges.clear();
            console.log('[StudyWalkthroughManager] 🧹 Todos los comentarios limpiados');
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error limpiando fragmentos:', error);
        }
    }

    /**
     * Emite cambio de estado
     */
    private emitStateChange(): void {
        const currentFragment = this.getCurrentFragment();
        this._onWalkthroughStateChanged.fire({
            isActive: this.isActive,
            currentIndex: this.currentIndex,
            totalFragments: this.fragments.length,
            currentFile: currentFragment?.filePath,
            currentLines: currentFragment ? {
                start: currentFragment.startLine + 1,
                end: currentFragment.endLine + 1
            } : undefined
        });
    }

    /**
     * Libera recursos
     */
    public dispose(): void {
        this._onWalkthroughStateChanged.dispose();
    }
}
