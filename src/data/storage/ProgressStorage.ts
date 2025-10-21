import * as vscode from 'vscode';

/**
 * Represents a single answer record
 */
export interface AnswerRecord {
    id: string;
    timestamp: Date;
    questionType: 'annotation' | 'prediction' | 'assembly';
    question: string;
    userAnswer: string;
    isCorrect: boolean;
    feedback: string;
    language: string;
    fileName: string;
    timeToAnswer: number; // in seconds
    skipped?: boolean; // Feature 3: Track if question was skipped
}

/**
 * Represents daily statistics
 */
export interface DailyStats {
    date: string; // YYYY-MM-DD
    pausesCompleted: number;
    correctAnswers: number;
    totalAnswers: number;
    averageTimeToAnswer: number;
    skippedQuestions?: number; // Feature 3: Track skipped questions
}

/**
 * Manages local storage of progress data
 */
export class ProgressStorage {
    private context: vscode.ExtensionContext;
    private readonly ANSWERS_KEY = 'vibeteacher.answers';
    private readonly STATS_KEY = 'vibeteacher.dailyStats';

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    /**
     * Save an answer record
     */
    public async saveAnswer(record: AnswerRecord): Promise<void> {
        const answers = await this.getAllAnswers();
        answers.push(record);
        
        // Keep only last 1000 answers to avoid storage bloat
        if (answers.length > 1000) {
            answers.shift();
        }

        await this.context.globalState.update(this.ANSWERS_KEY, answers);
        
        // Update daily stats
        await this.updateDailyStats(record);
    }

    /**
     * Get all answer records
     */
    public async getAllAnswers(): Promise<AnswerRecord[]> {
        const answers = this.context.globalState.get<AnswerRecord[]>(this.ANSWERS_KEY, []);
        // Convert timestamp strings back to Date objects
        return answers.map(a => ({
            ...a,
            timestamp: new Date(a.timestamp)
        }));
    }

    /**
     * Get answers for today
     */
    public async getTodayAnswers(): Promise<AnswerRecord[]> {
        const allAnswers = await this.getAllAnswers();
        const today = new Date().toISOString().split('T')[0];
        
        return allAnswers.filter(answer => {
            const answerDate = new Date(answer.timestamp).toISOString().split('T')[0];
            return answerDate === today;
        });
    }

    /**
     * Get recent answers (last N)
     */
    public async getRecentAnswers(count: number = 5): Promise<AnswerRecord[]> {
        const allAnswers = await this.getAllAnswers();
        return allAnswers.slice(-count).reverse();
    }

    /**
     * Get daily statistics
     */
    public async getDailyStats(date?: string): Promise<DailyStats | null> {
        const dateKey = date || new Date().toISOString().split('T')[0];
        const allStats = this.context.globalState.get<{ [key: string]: DailyStats }>(this.STATS_KEY, {});
        return allStats[dateKey] || null;
    }

    /**
     * Get statistics for today
     */
    public async getTodayStats(): Promise<DailyStats> {
        const today = new Date().toISOString().split('T')[0];
        const stats = await this.getDailyStats(today);
        
        if (stats) {
            return stats;
        }

        // Return empty stats if none exist
        return {
            date: today,
            pausesCompleted: 0,
            correctAnswers: 0,
            totalAnswers: 0,
            averageTimeToAnswer: 0,
            skippedQuestions: 0
        };
    }

    /**
     * Update daily statistics with a new answer
     */
    private async updateDailyStats(record: AnswerRecord): Promise<void> {
        const dateKey = new Date(record.timestamp).toISOString().split('T')[0];
        const allStats = this.context.globalState.get<{ [key: string]: DailyStats }>(this.STATS_KEY, {});
        
        const currentStats = allStats[dateKey] || {
            date: dateKey,
            pausesCompleted: 0,
            correctAnswers: 0,
            totalAnswers: 0,
            averageTimeToAnswer: 0,
            skippedQuestions: 0
        };

        // Feature 3: Handle skipped questions
        if (record.skipped) {
            currentStats.skippedQuestions = (currentStats.skippedQuestions || 0) + 1;
            // Don't count as completed pause when skipped
        } else {
            // Update stats only for non-skipped questions
            currentStats.pausesCompleted += 1;
            currentStats.totalAnswers += 1;
            if (record.isCorrect) {
                currentStats.correctAnswers += 1;
            }

            // Update average time only for non-skipped questions
            const totalTime = currentStats.averageTimeToAnswer * (currentStats.totalAnswers - 1) + record.timeToAnswer;
            currentStats.averageTimeToAnswer = totalTime / currentStats.totalAnswers;
        }

        allStats[dateKey] = currentStats;
        await this.context.globalState.update(this.STATS_KEY, allStats);
    }

    /**
     * Get accuracy percentage for today
     */
    public async getTodayAccuracy(): Promise<number> {
        const stats = await this.getTodayStats();
        if (stats.totalAnswers === 0) {
            return 0;
        }
        return Math.round((stats.correctAnswers / stats.totalAnswers) * 100);
    }

    /**
     * Get current streak (consecutive days with activity)
     */
    public async getCurrentStreak(): Promise<number> {
        const allStats = this.context.globalState.get<{ [key: string]: DailyStats }>(this.STATS_KEY, {});
        const dates = Object.keys(allStats).sort().reverse();
        
        let streak = 0;
        const today = new Date();
        
        for (let i = 0; i < dates.length; i++) {
            const checkDate = new Date(today);
            checkDate.setDate(checkDate.getDate() - i);
            const checkDateKey = checkDate.toISOString().split('T')[0];
            
            if (dates.includes(checkDateKey)) {
                streak++;
            } else {
                break;
            }
        }
        
        return streak;
    }

    /**
     * Clear all stored data
     */
    public async clearAllData(): Promise<void> {
        await this.context.globalState.update(this.ANSWERS_KEY, []);
        await this.context.globalState.update(this.STATS_KEY, {});
    }

    /**
     * Export data as JSON string
     */
    public async exportData(): Promise<string> {
        const answers = await this.getAllAnswers();
        const allStats = this.context.globalState.get<{ [key: string]: DailyStats }>(this.STATS_KEY, {});
        
        return JSON.stringify({
            answers,
            stats: allStats,
            exportDate: new Date().toISOString()
        }, null, 2);
    }
}


