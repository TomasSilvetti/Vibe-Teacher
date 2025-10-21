/**
 * Represents overall learning statistics
 */
export interface LearningStatistics {
    // Today's stats
    todayPauses: number;
    todayAccuracy: number;
    
    // Overall stats
    totalPauses: number;
    overallAccuracy: number;
    currentStreak: number;
    
    // Recent activity
    recentAnswers: Array<{
        question: string;
        isCorrect: boolean;
        timestamp: Date;
    }>;
    
    // Concepts mastered
    conceptsMastered: string[];
    conceptsNeedingWork: string[];
}

/**
 * Represents a learning milestone/achievement
 */
export interface Milestone {
    id: string;
    title: string;
    description: string;
    achieved: boolean;
    achievedDate?: Date;
    icon: string;
}

/**
 * Common milestones
 */
export const MILESTONES: Milestone[] = [
    {
        id: 'first-day',
        title: 'Primer Día',
        description: 'Completaste tu primera pausa educativa',
        achieved: false,
        icon: '🎉'
    },
    {
        id: 'ten-pauses',
        title: '10 Pausas',
        description: 'Completaste 10 pausas educativas',
        achieved: false,
        icon: '🔟'
    },
    {
        id: 'perfect-day',
        title: 'Día Perfecto',
        description: 'Respondiste correctamente todas las preguntas en un día',
        achieved: false,
        icon: '💯'
    },
    {
        id: 'week-streak',
        title: 'Racha de 7 Días',
        description: 'Usaste VibeTeacher durante 7 días consecutivos',
        achieved: false,
        icon: '🔥'
    },
    {
        id: 'fifty-pauses',
        title: '50 Pausas',
        description: 'Completaste 50 pausas educativas',
        achieved: false,
        icon: '⭐'
    }
];


