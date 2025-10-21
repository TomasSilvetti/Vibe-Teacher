export const version = '1.0.0';

export interface Disposable {
  dispose(): void;
}

export interface Position {
  line: number;
  character: number;
}

export interface Range {
  start: Position;
  end: Position;
}

export interface TextDocument {
  uri: Uri;
  getText(): string;
}

export interface TextDocumentChangeEvent {
  document: TextDocument;
  contentChanges: ContentChange[];
}

export interface ContentChange {
  text: string;
  range: Range;
}

export interface Uri {
  path: string;
  fsPath: string;
  toString(): string;
}

export interface Window {
  activeTextEditor?: {
    document: TextDocument;
  };
}

export interface Workspace {
  onDidChangeTextDocument(listener: (event: TextDocumentChangeEvent) => void, thisArgs?: any, disposables?: Disposable[]): Disposable;
  createFileSystemWatcher(): Disposable;
}

export interface ExtensionContext {
  subscriptions: Disposable[];
}

export const Uri = {
  file: (path: string): Uri => ({
    path,
    fsPath: path,
    toString: () => `file:///${path.replace(/\\/g, '/')}`
  })
};

// Mock interface para las propiedades que necesitamos
export interface VSCodeApi {
  workspace: Workspace;
  window: Window;
  Uri: typeof Uri;
  Disposable: Disposable;
}

// El mock que vamos a usar
export const mockVSCode: VSCodeApi = {
  workspace: {
    onDidChangeTextDocument: () => ({ dispose: () => {} }),
    createFileSystemWatcher: () => ({ dispose: () => {} })
  },
  window: {
    activeTextEditor: {
      document: {
        uri: Uri.file('file:///test.ts'),
        getText: () => 'console.log("existing content");'
      }
    }
  },
  Uri: Uri,
  Disposable: class {
    dispose() {}
  }
};