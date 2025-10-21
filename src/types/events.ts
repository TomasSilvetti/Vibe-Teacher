import * as vscode from 'vscode';

export interface CodeChangeEvent {
    timestamp: Date;
    document: vscode.TextDocument;
    changeType: 'insertion' | 'deletion' | 'paste' | 'edit';
    content: string;
    position: vscode.Position;
    isLargeBlock: boolean;
}

export interface AIPatternDetection {
    score: number; // 0-100
    patterns: string[];
    isSuspicious: boolean;
    confidence: 'low' | 'medium' | 'high';
}