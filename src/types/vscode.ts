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

export interface Uri {
  path: string;
  fsPath: string;
  toString(): string;
  with(): Uri;
}

export interface TextDocument {
  uri: Uri;
  getText(): string;
}

export interface ContentChange {
  text: string;
  range: Range;
}

export interface TextDocumentChangeEvent {
  document: TextDocument;
  contentChanges: ContentChange[];
}

export interface ExtensionContext {
  subscriptions: Disposable[];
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

export const version = '1.0.0';

export function Uri(): { file: (path: string) => Uri } {
  return {
    file: (path: string) => ({
      path,
      fsPath: path,
      toString: () => `file:///${path.replace(/\\/g, '/')}`,
      with: () => ({ path, fsPath: path, toString: () => `file:///${path.replace(/\\/g, '/')}` })
    })
  };
}