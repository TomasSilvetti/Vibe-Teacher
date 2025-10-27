import * as vscode from 'vscode';
import { CodeFragment, StudyWalkthroughState, CodePortion, PortionExplanationMode, PortionWithFragment, WalkthroughStep } from '../../types/StudyWalkthrough';
import { DecorationManager } from '../../ui/decorations/DecorationManager';
import { StateManager } from '../../core/config/StateManager';
import { ClaudeService } from '../llm/ClaudeService';
import { StudyWalkthroughDetector } from './StudyWalkthroughDetector';

/**
 * Manages Study Walkthrough sessions and portion navigation
 */
export class StudyWalkthroughManager {
    private steps: WalkthroughStep[] = [];
    private currentIndex: number = -1;
    private isActive: boolean = false;
    private decorationManager: DecorationManager;
    private stateManager: StateManager;
    private claudeService: ClaudeService;
    private studyWalkthroughDetector: StudyWalkthroughDetector;
    private insertedCommentRanges: Map<string, { startLine: number; endLine: number }> = new Map();
    private explainedLines: Map<string, Set<number>> = new Map();
    private batchGenerationInProgress: boolean = false;
    private batchExplanationCache: Map<string, { explanation: string; relevantLines: number[] }> = new Map();

    private _onWalkthroughStateChanged = new vscode.EventEmitter<{
        isActive: boolean;
        currentIndex: number;
        totalSteps: number;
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
     * Inicia una sesión de Study Walkthrough basada en porciones
     */
    public async startWalkthrough(fragments: CodeFragment[]): Promise<void> {
        if (fragments.length === 0) {
            vscode.window.showWarningMessage('No hay fragmentos para iniciar el estudio');
            return;
        }

        this.steps = [];
        this.currentIndex = 0;
        this.isActive = true;
        this.batchGenerationInProgress = false;
        this.batchExplanationCache.clear();
        this.insertedCommentRanges.clear();
        this.explainedLines.clear();

        // Desactivar el detector durante el walkthrough
        this.studyWalkthroughDetector.disableDetection();

        // Obtener configuración de modo de porciones
        const config = vscode.workspace.getConfiguration('vibeteacher');
        const portionModeStr = config.get<string>('studyPortionMode', 'all');
        const portionMode = portionModeStr as PortionExplanationMode;

        try {
            // Seleccionar porciones según el modo y aplanarlas en pasos
            await this.selectAndFlattenPortions(fragments, portionMode);

            if (this.steps.length === 0) {
                vscode.window.showWarningMessage('No hay porciones para estudiar');
                await this.finishWalkthrough();
                return;
            }

            console.log(`[StudyWalkthroughManager] ▶ Walkthrough iniciado con ${this.steps.length} pasos (porciones)`);

            // Mostrar primer paso
            await this.displayCurrentStep();
            this.emitStateChange();

            // Iniciar generación batch en background para las porciones restantes
            if (this.steps.length > 1 && this.claudeService.hasApiKey()) {
                this.generateRemainingExplanations();
            }
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error starting walkthrough:', error);
            vscode.window.showErrorMessage('Error iniciando el estudio');
            await this.finishWalkthrough();
        }
    }

    /**
     * Selecciona porciones según el modo y las aplana en una lista de pasos
     */
    private async selectAndFlattenPortions(fragments: CodeFragment[], mode: PortionExplanationMode): Promise<void> {
        const allSteps: WalkthroughStep[] = [];

        for (const fragment of fragments) {
            if (!fragment.portions || fragment.portions.length === 0) {
                console.log(`[StudyWalkthroughManager] ⚠️ Fragmento sin porciones: ${fragment.id}`);
                continue;
            }

            // Seleccionar porciones según el modo
            let selectedPortions: CodePortion[] = [];

            if (mode === PortionExplanationMode.ALL) {
                selectedPortions = fragment.portions;
            } else if (mode === PortionExplanationMode.HALF) {
                // Seleccionar el 50% de las porciones (redondeado hacia arriba)
                const count = Math.ceil(fragment.portions.length * 0.5);
                selectedPortions = fragment.portions.slice(0, count);
            } else if (mode === PortionExplanationMode.SINGLE) {
                // Seleccionar solo la primera porción del fragmento
                selectedPortions = [fragment.portions[0]];
            }

            // Agregar porciones seleccionadas a la lista de pasos
            for (const portion of selectedPortions) {
                allSteps.push({
                    portion,
                    parentFragment: fragment,
                    stepIndex: allSteps.length,
                    totalSteps: 0 // Se actualiza al final
                });
            }
        }

        // Actualizar índices totales
        for (let i = 0; i < allSteps.length; i++) {
            allSteps[i].stepIndex = i;
            allSteps[i].totalSteps = allSteps.length;
        }

        this.steps = allSteps;
        console.log(`[StudyWalkthroughManager] 📋 ${this.steps.length} porciones seleccionadas en modo '${mode}'`);
    }

    /**
     * Selecciona aleatoriamente el 50% de las porciones
     */
    private selectRandomPortions(portions: CodePortion[]): CodePortion[] {
        const count = Math.ceil(portions.length / 2);
        // Shuffle
        const shuffled = [...portions].sort(() => Math.random() - 0.5);
        // Take first 'count' items and sort by original order
        const selected = shuffled.slice(0, count);
        return selected.sort((a, b) => portions.indexOf(a) - portions.indexOf(b));
    }

    /**
     * Navega al siguiente paso (porción)
     */
    public async navigateNext(): Promise<void> {
        if (!this.isActive || this.currentIndex >= this.steps.length - 1) {
            return;
        }

        // Limpiar comentario y decoraciones del paso actual
        await this.cleanupCurrentStep();

        this.currentIndex++;
        console.log(`[StudyWalkthroughManager] ➡️ Navegando al paso ${this.currentIndex + 1} de ${this.steps.length}`);

        await this.displayCurrentStep();
        this.emitStateChange();
    }

    /**
     * Navega al paso anterior (porción)
     */
    public async navigatePrevious(): Promise<void> {
        if (!this.isActive || this.currentIndex <= 0) {
            return;
        }

        // Limpiar comentario y decoraciones del paso actual
        await this.cleanupCurrentStep();

        this.currentIndex--;
        console.log(`[StudyWalkthroughManager] ⬅️ Navegando al paso ${this.currentIndex + 1} de ${this.steps.length}`);

        await this.displayCurrentStep();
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
        await this.cleanupAllSteps();

        this.steps = [];
        this.currentIndex = -1;
        this.isActive = false;
        this.batchGenerationInProgress = false;
        this.batchExplanationCache.clear();
        this.insertedCommentRanges.clear();
        this.explainedLines.clear();

        console.log('[StudyWalkthroughManager] ✅ Walkthrough finalizado');
        this.emitStateChange();

        // Reactivar el detector después de un pequeño delay
        setTimeout(() => {
            this.studyWalkthroughDetector.enableDetection();
            console.log('[StudyWalkthroughManager] ✅ Detector reactivado');
        }, 150);

        vscode.window.showInformationMessage('Estudio finalizado. Volviendo al modo de detección.');
    }

    /**
     * Obtiene el paso actual
     */
    public getCurrentStep(): WalkthroughStep | undefined {
        if (this.currentIndex >= 0 && this.currentIndex < this.steps.length) {
            return this.steps[this.currentIndex];
        }
        return undefined;
    }

    /**
     * Obtiene el progreso de navegación
     */
    public getProgress(): { current: number; total: number; isFirst: boolean; isLast: boolean } {
        return {
            current: this.isActive ? this.currentIndex + 1 : 0,
            total: this.steps.length,
            isFirst: this.currentIndex === 0,
            isLast: this.currentIndex === this.steps.length - 1
        };
    }

    /**
     * Verifica si el walkthrough está activo
     */
    public isWalkthroughActive(): boolean {
        return this.isActive;
    }

    /**
     * Verifica si hay superposición significativa entre las líneas relevantes y las ya explicadas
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
     * Registra líneas como explicadas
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
     * Muestra el paso actual (porción) con explicación generada por IA
     */
    private async displayCurrentStep(): Promise<void> {
        const step = this.getCurrentStep();
        if (!step) {
            return;
        }

        try {
            // Abrir archivo
            const document = await vscode.workspace.openTextDocument(step.parentFragment.filePath);
            const editor = await vscode.window.showTextDocument(document, {
                preview: false,
                preserveFocus: false
            });

            // Intentar obtener explicación del cache o generar una nueva
            let explanation = step.explanation;
            let relevantLines = step.relevantLines;

            if (!explanation && this.claudeService.hasApiKey()) {
                try {
                    console.log('[StudyWalkthroughManager] 🤖 Generando explicación para la porción...');
                    
                    // Obtener líneas ya explicadas en este archivo
                    const excludedLines = Array.from(this.explainedLines.get(step.parentFragment.filePath) || new Set<number>()) as number[];
                    
                    // Generar explicación individual para esta porción
                    const result = await this.claudeService.generateExplanation(
                        step.parentFragment.content,
                        step.parentFragment.language,
                        step.parentFragment.startLine,
                        step.parentFragment.endLine,
                        excludedLines,
                        [step.portion]
                    );

                    explanation = result.explanation;
                    relevantLines = result.relevantLines;
                    
                    // Verificar duplicados
                    if (this.hasDuplicateExplanation(step.parentFragment.filePath, relevantLines)) {
                        console.log('[StudyWalkthroughManager] 🔄 Re-generando explicación para evitar duplicados...');
                        const allExcludedLines = [...excludedLines, ...relevantLines];
                        
                        const retryResult = await this.claudeService.generateExplanation(
                            step.parentFragment.content,
                            step.parentFragment.language,
                            step.parentFragment.startLine,
                            step.parentFragment.endLine,
                            allExcludedLines,
                            [step.portion]
                        );
                        explanation = retryResult.explanation;
                        relevantLines = retryResult.relevantLines;
                    }
                    
                    // Cachear en el paso
                    step.explanation = explanation;
                    step.relevantLines = relevantLines;
                    
                    // Registrar líneas como explicadas
                    if (relevantLines && relevantLines.length > 0) {
                        this.registerExplainedLines(step.parentFragment.filePath, relevantLines);
                    }
                    
                    console.log('[StudyWalkthroughManager] ✅ Explicación generada');
                } catch (error) {
                    console.error('[StudyWalkthroughManager] Error generando explicación:', error);
                    vscode.window.showWarningMessage('No se pudo generar la explicación con IA');
                }
            } else if (explanation && relevantLines) {
                // Si ya hay explicación cacheada, registrar las líneas
                this.registerExplainedLines(step.parentFragment.filePath, relevantLines);
            }

            // Insertar comentario de explicación si existe
            if (explanation) {
                const commentRange = await this.insertExplanationComment(document, editor, explanation, relevantLines);
                
                // Resaltar solo las líneas relevantes
                if (relevantLines && relevantLines.length > 0) {
                    const commentLineCount = commentRange.end.line - commentRange.start.line;
                    const adjustedRelevantLines = relevantLines.map(line => line + commentLineCount);
                    
                    if (adjustedRelevantLines.length > 0) {
                        this.decorationManager.highlightLines(document, adjustedRelevantLines);
                        console.log(`[StudyWalkthroughManager] 📍 Resaltadas líneas relevantes: ${adjustedRelevantLines.join(', ')}`);
                    }
                }
            }

            // Posicionar el cursor en la primera línea de la porción
            const startPosition = new vscode.Position(step.portion.startLine, 0);
            editor.selection = new vscode.Selection(startPosition, startPosition);
            editor.revealRange(
                new vscode.Range(startPosition, startPosition),
                vscode.TextEditorRevealType.InCenter
            );

            console.log(`[StudyWalkthroughManager] 📝 Paso ${step.stepIndex + 1} mostrado: ${step.parentFragment.filePath} (líneas ${step.portion.startLine + 1}-${step.portion.endLine + 1})`);
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error mostrando paso:', error);
            vscode.window.showErrorMessage(`No se pudo abrir el archivo: ${step.parentFragment.filePath}`);
        }
    }

    /**
     * Genera explicaciones para las porciones restantes en background
     */
    private async generateRemainingExplanations(): Promise<void> {
        if (this.batchGenerationInProgress || this.steps.length <= 1) {
            return;
        }

        this.batchGenerationInProgress = true;

        try {
            console.log('[StudyWalkthroughManager] 🔄 Iniciando generación batch de explicaciones para porciones restantes...');

            // Agrupar porciones restantes por fragmento
            const portionsByFragment = new Map<string, WalkthroughStep[]>();

            for (let i = 1; i < this.steps.length; i++) {
                const step = this.steps[i];
                const fragmentId = step.parentFragment.id;
                
                if (!portionsByFragment.has(fragmentId)) {
                    portionsByFragment.set(fragmentId, []);
                }
                portionsByFragment.get(fragmentId)!.push(step);
            }

            // Generar explicaciones por fragmento
            for (const [fragmentId, stepsForFragment] of portionsByFragment.entries()) {
                const portions = stepsForFragment.map(s => s.portion);
                const parentFragment = stepsForFragment[0].parentFragment;

                try {
                    const excludedLines = Array.from(this.explainedLines.get(parentFragment.filePath) || new Set<number>()) as number[];
                    
                    const results = await this.claudeService.generateBatchExplanations(
                        portions,
                        parentFragment,
                        excludedLines,
                        (completed, total) => {
                            console.log(`[StudyWalkthroughManager] 📊 Generadas ${completed}/${total} explicaciones del fragmento`);
                        }
                    );

                    // Cachear resultados en los pasos
                    for (const step of stepsForFragment) {
                        const cached = results.get(step.portion.id);
                        if (cached) {
                            step.explanation = cached.explanation;
                            step.relevantLines = cached.relevantLines;
                            
                            if (cached.relevantLines && cached.relevantLines.length > 0) {
                                this.registerExplainedLines(parentFragment.filePath, cached.relevantLines);
                            }
                        }
                    }

                    console.log(`[StudyWalkthroughManager] ✅ Generadas ${results.size} explicaciones para fragmento ${fragmentId}`);
                } catch (error) {
                    console.error('[StudyWalkthroughManager] Error generando batch para fragmento:', error);
                }
            }

            console.log('[StudyWalkthroughManager] ✅ Generación batch completada');
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error en generación batch:', error);
        } finally {
            this.batchGenerationInProgress = false;
        }
    }

    /**
     * Envuelve texto de comentario en múltiples líneas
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
            const step = this.getCurrentStep();
            if (!step) {
                return new vscode.Range(0, 0, 0, 0);
            }

            const wrappedLines = this.wrapCommentText(explanation, 80);
            const commentLines = wrappedLines.map((line, index) => 
                index === 0 ? `// 📚 VibeTeacher: ${line}` : `// ${line}`
            );

            let insertPosition: vscode.Position;
            if (relevantLines && relevantLines.length > 0) {
                const firstRelevantLine = Math.min(...relevantLines);
                insertPosition = new vscode.Position(firstRelevantLine, 0);
            } else {
                insertPosition = new vscode.Position(step.portion.startLine, 0);
            }

            const insertText = commentLines.join('\n') + '\n\n';

            const edit = new vscode.WorkspaceEdit();
            edit.insert(document.uri, insertPosition, insertText);
            await vscode.workspace.applyEdit(edit);

            const commentEndLine = insertPosition.line + commentLines.length;
            this.insertedCommentRanges.set(document.uri.toString(), {
                startLine: insertPosition.line,
                endLine: commentEndLine
            });

            this.decorationManager.decorateCommentBlock(document, insertPosition.line, commentEndLine);

            console.log('[StudyWalkthroughManager] 💬 Comentario de explicación insertado');
            return new vscode.Range(insertPosition, new vscode.Position(commentEndLine + 1, 0));
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error insertando comentario:', error);
            return new vscode.Range(0, 0, 0, 0);
        }
    }

    /**
     * Limpia el comentario y decoraciones del paso actual
     */
    private async cleanupCurrentStep(): Promise<void> {
        const step = this.getCurrentStep();
        if (!step) {
            return;
        }

        try {
            const document = await vscode.workspace.openTextDocument(step.parentFragment.filePath);
            
            const commentRange = this.insertedCommentRanges.get(document.uri.toString());
            if (commentRange) {
                const edit = new vscode.WorkspaceEdit();
                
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

            this.decorationManager.clearHighlights(document);
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error limpiando paso:', error);
        }
    }

    /**
     * Limpia todos los comentarios y decoraciones
     */
    private async cleanupAllSteps(): Promise<void> {
        try {
            for (const [uri, range] of this.insertedCommentRanges.entries()) {
                try {
                    const document = await vscode.workspace.openTextDocument(vscode.Uri.parse(uri));
                    const edit = new vscode.WorkspaceEdit();
                    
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

            this.decorationManager.clearAllHighlights();
            this.insertedCommentRanges.clear();
            console.log('[StudyWalkthroughManager] 🧹 Todos los comentarios limpiados');
        } catch (error) {
            console.error('[StudyWalkthroughManager] Error limpiando pasos:', error);
        }
    }

    /**
     * Emite cambio de estado
     */
    private emitStateChange(): void {
        const currentStep = this.getCurrentStep();
        this._onWalkthroughStateChanged.fire({
            isActive: this.isActive,
            currentIndex: this.currentIndex,
            totalSteps: this.steps.length,
            currentFile: currentStep?.parentFragment.filePath,
            currentLines: currentStep ? {
                start: currentStep.portion.startLine + 1,
                end: currentStep.portion.endLine + 1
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
