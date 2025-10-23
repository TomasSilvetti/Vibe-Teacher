/**
 * Study Walkthrough Type Definitions
 */

/**
 * Estados posibles del Study Walkthrough
 */
export enum StudyWalkthroughState {
    INACTIVE = 'INACTIVE',
    DETECTING = 'DETECTING',
    WALKTHROUGH_ACTIVE = 'WALKTHROUGH_ACTIVE'
}

/**
 * Modos mutuamente excluyentes de VibeTeacher
 */
export enum VibeTeacherMode {
    REVIEW = 'REVIEW',
    STUDY_WALKTHROUGH = 'STUDY_WALKTHROUGH'
}

/**
 * Representa un fragmento de código detectado
 */
export interface CodeFragment {
    id: string;
    filePath: string;
    startLine: number;
    endLine: number;
    content: string;
    timestamp: Date;
    language: string;
    explanation?: string;
    relevantLines?: number[];
    commentRange?: { startLine: number; endLine: number };
}

/**
 * Representa una sesión de Study Walkthrough
 */
export interface WalkthroughSession {
    fragments: CodeFragment[];
    currentIndex: number;
    state: StudyWalkthroughState;
    startedAt?: Date;
}

/**
 * Evento emitido cuando cambia el estado de la detección
 */
export interface DetectionStateChange {
    isDetecting: boolean;
    fragmentCount: number;
    timestamp: Date;
}

/**
 * Información del progreso de navegación en el walkthrough
 */
export interface WalkthroughProgress {
    currentIndex: number;
    totalFragments: number;
    currentFile: string;
    currentLines: { start: number; end: number };
}