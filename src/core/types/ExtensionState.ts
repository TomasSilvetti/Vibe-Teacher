/**
 * Represents the possible states of the VibeTeacher extension
 */
export enum ExtensionStatus {
    /** Extension is active and monitoring for AI code */
    Active = 'active',
    
    /** Extension is inactive, not processing anything */
    Inactive = 'inactive',
    
    /** Extension is analyzing code or generating questions */
    Processing = 'processing',
    
    /** A question is currently active, waiting for user response */
    QuestionActive = 'question-active',
    
    /** An error occurred */
    Error = 'error'
}

/**
 * Configuration for the extension
 */
export interface VibeTeacherConfig {
    /** How often to show educational pauses */
    frequency: 'every-5' | 'every-10' | 'auto' | 'manual';
    
    /** Difficulty level of questions */
    difficulty: 'basic' | 'intermediate' | 'advanced';
    
    /** Language for questions */
    language: 'es' | 'en';
    
    /** Whether visual highlighting is enabled */
    highlightingEnabled: boolean;
    
    /** Claude API key */
    claudeApiKey: string;
}

/**
 * Represents a detected AI code insertion
 */
export interface AICodeInsertion {
    /** The document where code was inserted */
    document: string;
    
    /** Starting line of insertion */
    startLine: number;
    
    /** Ending line of insertion */
    endLine: number;
    
    /** The inserted code content */
    content: string;
    
    /** Timestamp of detection */
    timestamp: Date;
    
    /** Programming language */
    language: string;
}

