import * as vscode from 'vscode';
import { CodeFragment, StudyWalkthroughState, DetectionStateChange, CodePortion } from '../../types/StudyWalkthrough';
import { StateManager } from '../../core/config/StateManager';

/**
 * Detecta fragmentos de código para Study Walkthrough
 * Acumula todos los fragmentos detectados y aplica agrupación inteligente
 */
export class StudyWalkthroughDetector {
    private _onDetectionStateChanged = new vscode.EventEmitter<DetectionStateChange>();
    public readonly onDetectionStateChanged = this._onDetectionStateChanged.event;

    private isDetecting: boolean = false;
    private detectedFragments: CodeFragment[] = [];
    private knownFiles: Set<string> = new Set();
    
    // Configuración de detección
    private readonly MIN_FRAGMENT_LINES = 3;
    private readonly EXCLUDED_EXTENSIONS = ['.md', '.txt', '.json', '.env', '.gitignore', '.yml', '.yaml', '.lock', '.log'];
    private readonly LINE_DELTA_THRESHOLD = 5; // Líneas máximas de diferencia para agrupar
    private readonly MAX_OVERLAP_PERCENTAGE = 30; // Máximo porcentaje de superposición permitida antes de fusionar
    private readonly MAX_SIMILARITY_PERCENTAGE = 70; // Máximo porcentaje de similitud permitida

    constructor(private context: vscode.ExtensionContext) {
        this.initialize();
    }

    private initialize(): void {
        console.log('[StudyWalkthroughDetector] Initializing...');

        // Escuchar cambios en documentos
        const changeDisposable = vscode.workspace.onDidChangeTextDocument(
            (event) => this.handleDocumentChange(event)
        );
        this.context.subscriptions.push(changeDisposable);
        console.log('[StudyWalkthroughDetector] ✅ Registered onDidChangeTextDocument listener');

        // Escuchar creación de archivos
        const createDisposable = vscode.workspace.onDidCreateFiles(
            (event) => this.handleFileCreation(event)
        );
        this.context.subscriptions.push(createDisposable);
        console.log('[StudyWalkthroughDetector] ✅ Registered onDidCreateFiles listener');

        // Escuchar guardado de archivos
        const saveDisposable = vscode.workspace.onDidSaveTextDocument(
            (document) => this.handleFileSave(document)
        );
        this.context.subscriptions.push(saveDisposable);
        console.log('[StudyWalkthroughDetector] ✅ Registered onDidSaveTextDocument listener');

        // Inicializar archivos conocidos
        this.initializeKnownFiles();
    }

    /**
     * Inicializa el conjunto de archivos conocidos en el workspace
     */
    private async initializeKnownFiles(): Promise<void> {
        try {
            const files = await vscode.workspace.findFiles(
                '**/*.{ts,tsx,js,jsx,py,java,go,rb,php,cs,cpp,c,rs,swift,kt}',
                '**/node_modules/**'
            );
            for (const file of files) {
                this.knownFiles.add(file.fsPath);
            }
            console.log(`[StudyWalkthroughDetector] 📚 Initialized with ${this.knownFiles.size} known files`);
        } catch (error) {
            console.error('[StudyWalkthroughDetector] Error initializing known files:', error);
        }
    }

    /**
     * Maneja cambios en documentos
     */
    private handleDocumentChange(event: vscode.TextDocumentChangeEvent): void {
        if (!this.isDetecting) {
            return;
        }

        const filePath = event.document.fileName;

        // Agregar a archivos conocidos si es nuevo
        if (!this.knownFiles.has(filePath)) {
            this.knownFiles.add(filePath);
        }

        // Procesar cambios
        if (event.contentChanges.length === 0) {
            return;
        }

        for (const change of event.contentChanges) {
            // Saltar cambios de VibeTeacher
            if (this.isVibeTeacherComment(change.text)) {
                continue;
            }

            if (this.isSubstantialChange(change)) {
                this.detectAndAccumulateFragment(event.document, change);
            }
        }
    }

    /**
     * Maneja creación de archivos
     */
    private async handleFileCreation(event: vscode.FileCreateEvent): Promise<void> {
        if (!this.isDetecting) {
            return;
        }

        console.log(`[StudyWalkthroughDetector] 📁 File creation event: ${event.files.length} file(s)`);

        for (const uri of event.files) {
            try {
                const document = await vscode.workspace.openTextDocument(uri);
                this.knownFiles.add(document.fileName);
                
                if (this.isSubstantialFile(document)) {
                    this.detectFragmentFromFile(document);
                }
            } catch (error) {
                console.error(`[StudyWalkthroughDetector] Error processing created file:`, error);
            }
        }
    }

    /**
     * Maneja guardado de archivos
     */
    private handleFileSave(document: vscode.TextDocument): void {
        if (!this.isDetecting) {
            return;
        }

        if (this.isSubstantialFile(document)) {
            this.detectFragmentFromFile(document);
        }
    }

    /**
     * Detecta un fragmento desde un cambio de documento
     */
    private detectAndAccumulateFragment(
        document: vscode.TextDocument,
        change: vscode.TextDocumentContentChangeEvent
    ): void {
        const startLine = change.range.start.line;
        const endLine = startLine + change.text.split('\n').length - 1;
        const lineCount = endLine - startLine + 1;

        if (lineCount < this.MIN_FRAGMENT_LINES) {
            return;
        }

        const fragment: CodeFragment = {
            id: this.generateFragmentId(),
            filePath: document.fileName,
            startLine,
            endLine,
            content: change.text,
            timestamp: new Date(),
            language: document.languageId
        };

        this.addFragment(fragment);
    }

    /**
     * Detecta un fragmento desde un archivo completo
     */
    private detectFragmentFromFile(document: vscode.TextDocument): void {
        const lineCount = document.lineCount;

        if (lineCount < this.MIN_FRAGMENT_LINES) {
            return;
        }

        const fragment: CodeFragment = {
            id: this.generateFragmentId(),
            filePath: document.fileName,
            startLine: 0,
            endLine: lineCount - 1,
            content: document.getText(),
            timestamp: new Date(),
            language: document.languageId
        };

        this.addFragment(fragment);
    }

    /**
     * Agrega un fragmento, aplicando agrupación inteligente
     */
    private addFragment(newFragment: CodeFragment): void {
        // Buscar fragmento existente para agrupar o validar similitud
        let existingIndex = -1;
        let highestSimilarity = 0;

        for (let i = 0; i < this.detectedFragments.length; i++) {
            const frag = this.detectedFragments[i];
            
            // Verificar si deben agruparse
            if (this.shouldGroupFragments(frag, newFragment)) {
                existingIndex = i;
                break;
            }
            
            // Validar similitud de contenido
            const similarity = this.calculateContentSimilarity(frag, newFragment);
            if (similarity > highestSimilarity) {
                highestSimilarity = similarity;
            }
        }

        // Si la similitud es demasiado alta, descartar el nuevo fragmento
        if (highestSimilarity > this.MAX_SIMILARITY_PERCENTAGE) {
            console.log(`[StudyWalkthroughDetector] ⚠️ Fragmento rechazado: similitud muy alta (${highestSimilarity.toFixed(0)}%) con fragmento existente`);
            return;
        }

        if (existingIndex >= 0) {
            // Agrupar: expandir el fragmento existente
            const existing = this.detectedFragments[existingIndex];
            existing.startLine = Math.min(existing.startLine, newFragment.startLine);
            existing.endLine = Math.max(existing.endLine, newFragment.endLine);
            existing.content = this.mergeFragmentContent(existing, newFragment);
            existing.timestamp = new Date();
            // Re-dividir porciones después de agrupar
            existing.portions = this.divideFragmentIntoPortions(existing);
            console.log(`[StudyWalkthroughDetector] 🔗 Fragmento agrupado con existente`);
        } else {
            // Nuevo fragmento - dividir en porciones
            newFragment.portions = this.divideFragmentIntoPortions(newFragment);
            this.detectedFragments.push(newFragment);
            console.log(`[StudyWalkthroughDetector] ➕ Nuevo fragmento detectado. Total: ${this.detectedFragments.length}`);
        }

        // Emitir evento de cambio
        this.emitStateChange();
    }

    /**
     * Detecta si dos fragmentos tienen superposición de líneas
     * Retorna el porcentaje de superposición (0-100)
     */
    private hasLineOverlap(frag1: CodeFragment, frag2: CodeFragment): number {
        // Si no son del mismo archivo, no hay superposición
        if (frag1.filePath !== frag2.filePath) {
            return 0;
        }

        // Calcular el rango de superposición
        const overlapStart = Math.max(frag1.startLine, frag2.startLine);
        const overlapEnd = Math.min(frag1.endLine, frag2.endLine);

        // Si no hay superposición
        if (overlapStart > overlapEnd) {
            return 0;
        }

        // Calcular porcentaje de superposición basado en el fragmento más pequeño
        const overlapCount = overlapEnd - overlapStart + 1;
        const frag1Size = frag1.endLine - frag1.startLine + 1;
        const frag2Size = frag2.endLine - frag2.startLine + 1;
        const minSize = Math.min(frag1Size, frag2Size);

        return (overlapCount / minSize) * 100;
    }

    /**
     * Calcula la similitud de contenido entre dos fragmentos
     * Retorna porcentaje de similitud (0-100)
     */
    private calculateContentSimilarity(frag1: CodeFragment, frag2: CodeFragment): number {
        // Tokenizar el contenido (palabras clave y estructura)
        const tokens1 = this.tokenizeCode(frag1.content);
        const tokens2 = this.tokenizeCode(frag2.content);

        if (tokens1.length === 0 || tokens2.length === 0) {
            return 0;
        }

        // Calcular tokens coincidentes
        const set1 = new Set(tokens1);
        const set2 = new Set(tokens2);
        
        const intersection = [...set1].filter(token => set2.has(token)).length;
        const union = new Set([...tokens1, ...tokens2]).size;

        // Jaccard similarity: |intersection| / |union|
        return (intersection / union) * 100;
    }

    /**
     * Tokeniza código en palabras clave y símbolos importantes
     */
    private tokenizeCode(code: string): string[] {
        // Remover comentarios y normalizar espacios
        const withoutComments = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        
        // Extraer palabras clave y símbolos importantes
        const tokens = withoutComments
            .match(/\b[a-zA-Z_][a-zA-Z0-9_]*\b|[(){}\[\];:,=]/g) || [];
        
        return tokens;
    }

    /**
     * Determina si dos fragmentos deben agruparse
     * Criterio: mismo archivo y líneas cercanas (delta < threshold)
     */
    private shouldGroupFragments(frag1: CodeFragment, frag2: CodeFragment): boolean {
        // Mismo archivo
        if (frag1.filePath !== frag2.filePath) {
            return false;
        }

        // Verificar superposición de líneas
        const overlapPercentage = this.hasLineOverlap(frag1, frag2);
        
        // Si hay superposición mayor a MAX_OVERLAP_PERCENTAGE, fusionar
        if (overlapPercentage > this.MAX_OVERLAP_PERCENTAGE) {
            console.log(`[StudyWalkthroughDetector] ⚠️ Superposición detectada (${overlapPercentage.toFixed(0)}%). Se fusionarán fragmentos.`);
            return true;
        }

        // Líneas cercanas (solo agrupar si no hay superposición significativa)
        const delta = Math.min(
            Math.abs(frag1.startLine - frag2.endLine),
            Math.abs(frag2.startLine - frag1.endLine)
        );

        return delta < this.LINE_DELTA_THRESHOLD;
    }

    /**
     * Fusiona el contenido de dos fragmentos
     */
    private mergeFragmentContent(frag1: CodeFragment, frag2: CodeFragment): string {
        // Aquí simplemente retornamos el contenido del nuevo fragmento
        // En una implementación más sofisticada, podríamos hacer merge inteligente
        return frag2.content;
    }

    /**
     * Verifica si un cambio es sustancial
     */
    private isSubstantialChange(change: vscode.TextDocumentContentChangeEvent): boolean {
        const text = change.text;
        const lineCount = text.split('\n').length;
        
        return lineCount >= this.MIN_FRAGMENT_LINES || text.length > 50;
    }

    /**
     * Verifica si un archivo es sustancial
     */
    private isSubstantialFile(document: vscode.TextDocument): boolean {
        // Excluir archivos por extensión
        if (this.isExcludedFile(document.fileName)) {
            return false;
        }

        // Verificar que tenga suficiente contenido
        return document.lineCount >= this.MIN_FRAGMENT_LINES;
    }

    /**
     * Verifica si es un archivo excluido
     */
    private isExcludedFile(fileName: string): boolean {
        return this.EXCLUDED_EXTENSIONS.some(ext => fileName.endsWith(ext));
    }

    /**
     * Verifica si es un comentario de VibeTeacher
     */
    private isVibeTeacherComment(text: string): boolean {
        return text.includes('VibeTeacher:') || 
               text.includes('>>> Respuesta:') || 
               text.includes('<<<') ||
               text.includes('(Las líneas') ||
               text.includes('📚 VibeTeacher');
    }

    /**
     * Genera un ID único para un fragmento
     */
    private generateFragmentId(): string {
        return `fragment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Emite evento de cambio de estado
     */
    private emitStateChange(): void {
        this._onDetectionStateChanged.fire({
            isDetecting: this.isDetecting,
            fragmentCount: this.detectedFragments.length,
            portionCount: this.getTotalPortionCount(),
            timestamp: new Date()
        });
    }

    /**
     * Activa la detección
     */
    public enableDetection(): void {
        if (this.isDetecting) {
            return;
        }

        this.isDetecting = true;
        this.detectedFragments = [];
        console.log('[StudyWalkthroughDetector] ✅ Detección activada');
        this.emitStateChange();
    }

    /**
     * Desactiva la detección
     */
    public disableDetection(): void {
        if (!this.isDetecting) {
            return;
        }

        this.isDetecting = false;
        this.detectedFragments = [];
        console.log('[StudyWalkthroughDetector] ❌ Detección desactivada');
        this.emitStateChange();
    }

    /**
     * Obtiene los fragmentos detectados
     */
    public getDetectedFragments(): CodeFragment[] {
        return [...this.detectedFragments];
    }

    /**
     * Obtiene el número de fragmentos detectados
     */
    public getFragmentCount(): number {
        return this.detectedFragments.length;
    }

    /**
     * Obtiene el número total de porciones en todos los fragmentos
     */
    public getTotalPortionCount(): number {
        return this.detectedFragments.reduce((total, fragment) => {
            return total + (fragment.portions?.length || 0);
        }, 0);
    }

    /**
     * Limpia los fragmentos detectados
     */
    public clearFragments(): void {
        this.detectedFragments = [];
        this.emitStateChange();
    }

    /**
     * Divide un fragmento en porciones de 3 líneas significativas
     */
    public divideFragmentIntoPortions(fragment: CodeFragment): CodePortion[] {
        const lines = fragment.content.split('\n');
        const significantLines: { index: number; line: string }[] = [];

        // Identificar líneas significativas (excluyendo vacías, solo llaves, solo comentarios)
        for (let i = 0; i < lines.length; i++) {
            if (this.isSignificantLine(lines[i])) {
                significantLines.push({ index: i, line: lines[i] });
            }
        }

        // Si no hay líneas significativas, retornar porción con todo el fragmento
        if (significantLines.length === 0) {
            return [{
                id: `portion-${fragment.id}-0`,
                startLine: fragment.startLine,
                endLine: fragment.endLine,
                lines: lines,
                isSignificant: false
            }];
        }

        // Dividir en porciones de 3 líneas significativas
        const portions: CodePortion[] = [];
        const LINES_PER_PORTION = 3;

        for (let i = 0; i < significantLines.length; i += LINES_PER_PORTION) {
            const portionLines = significantLines.slice(i, i + LINES_PER_PORTION);
            const firstLineIndex = portionLines[0].index;
            const lastLineIndex = portionLines[portionLines.length - 1].index;

            portions.push({
                id: `portion-${fragment.id}-${portions.length}`,
                startLine: fragment.startLine + firstLineIndex,
                endLine: fragment.startLine + lastLineIndex,
                lines: portionLines.map(l => l.line),
                isSignificant: true
            });
        }

        return portions;
    }

    /**
     * Verifica si una línea es significativa (no vacía, no solo comentario, no solo llaves)
     */
    private isSignificantLine(line: string): boolean {
        const trimmed = line.trim();
        
        // Línea vacía
        if (trimmed.length === 0) {
            return false;
        }

        // Solo llaves o paréntesis
        if (/^[{}()\[\];]*$/.test(trimmed)) {
            return false;
        }

        // Solo comentario
        if (/^(\/\/|\/\*|\*|#)/.test(trimmed)) {
            return false;
        }

        return true;
    }

    /**
     * Libera recursos
     */
    public dispose(): void {
        this._onDetectionStateChanged.dispose();
    }
}
