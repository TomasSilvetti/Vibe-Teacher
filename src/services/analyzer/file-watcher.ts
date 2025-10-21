import { CodeChangeEvent } from '../../types/events';
import { Disposable } from '../../types/vscode';

export class FileWatcher {
    private disposables: Disposable[] = [];
    private changeEvents: CodeChangeEvent[] = [];

    constructor(context: any = null) {
        // Si estamos en test, usamos el contexto proporcionado
        if (context) {
            this.setupFileChangeListeners(context);
        }
    }

    private setupFileChangeListeners(context: any): void {
        // Escuchar cambios en documentos abiertos
        const documentChangeDisposable = context.workspace.onDidChangeTextDocument(
            (event) => this.handleDocumentChange(event),
            this,
            context.subscriptions
        );

        // Escuchar eventos de pegado específicos
        const pasteDisposable = context.workspace.onDidChangeTextDocument(
            (event) => this.handlePasteEvent(event),
            this,
            context.subscriptions
        );

        this.disposables.push(documentChangeDisposable, pasteDisposable);
    }

    private handleDocumentChange(event: any): void {
        if (event.contentChanges.length === 0) return;

        for (const change of event.contentChanges) {
            const codeChangeEvent: CodeChangeEvent = {
                timestamp: new Date(),
                document: event.document,
                changeType: this.determineChangeType(change.text),
                content: change.text,
                position: change.range.start,
                isLargeBlock: this.isLargeBlock(change.text)
            };

            this.changeEvents.push(codeChangeEvent);
            console.log(`[FileWatcher] Cambio detectado en ${event.document.uri}:`, codeChangeEvent);
        }
    }

    private handlePasteEvent(event: any): void {
        if (event.contentChanges.length === 0) return;

        // Detectar si es un evento de pegado (múltiples líneas o mucho texto de una vez)
        const change = event.contentChanges[0];
        const isPaste = change.text.includes('\n') || change.text.length > 50;

        if (isPaste) {
            const codeChangeEvent: CodeChangeEvent = {
                timestamp: new Date(),
                document: event.document,
                changeType: 'paste',
                content: change.text,
                position: change.range.start,
                isLargeBlock: this.isLargeBlock(change.text)
            };

            this.changeEvents.push(codeChangeEvent);
            console.log(`[FileWatcher] Evento de pegado detectado en ${event.document.uri}:`, codeChangeEvent);
        }
    }

    private determineChangeType(text: string): 'insertion' | 'deletion' | 'edit' {
        if (text.trim() === '') {
            return 'deletion';
        }
        return 'insertion';
    }

    private isLargeBlock(text: string): boolean {
        const lines = text.split('\n');
        return lines.length > 10 || text.length > 500;
    }

    public isSignificantChange(event: any): boolean {
        if (event.contentChanges.length === 0) return false;

        const change = event.contentChanges[0];
        return this.isLargeBlock(change.text);
    }

    public getChangeEvents(): CodeChangeEvent[] {
        return this.changeEvents;
    }

    public clearEvents(): void {
        this.changeEvents = [];
    }

    public dispose(): void {
        this.disposables.forEach(disposable => disposable.dispose());
        this.disposables = [];
    }
}