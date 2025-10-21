import axios, { AxiosInstance } from 'axios';
import * as vscode from 'vscode';

/**
 * Response from generating a question with highlighted lines
 */
export interface QuestionWithHighlights {
    question: string;
    linesToHighlight: number[];
}

/**
 * Service for interacting with Claude API
 */
export class ClaudeService {
    private axiosInstance: AxiosInstance;
    private apiKey: string = '';

    constructor() {
        this.updateApiKey();
        this.axiosInstance = axios.create({
            baseURL: 'https://api.anthropic.com/v1',
            headers: {
                'Content-Type': 'application/json',
                'anthropic-version': '2023-06-01'
            },
            timeout: 30000
        });
    }

    /**
     * Update API key from settings
     */
    public updateApiKey(): void {
        const config = vscode.workspace.getConfiguration('vibeteacher');
        this.apiKey = config.get('claudeApiKey', '');
    }

    /**
     * Check if API key is configured
     */
    public hasApiKey(): boolean {
        return this.apiKey.length > 0;
    }

    /**
     * Generate a question about specific code and specify which lines to highlight
     */
    public async generateQuestion(
        code: string,
        language: string,
        difficulty: 'basic' | 'intermediate' | 'advanced',
        targetLines: number[]
    ): Promise<QuestionWithHighlights> {
        if (!this.hasApiKey()) {
            throw new Error('Claude API key not configured. Please set it in settings.');
        }

        const difficultyPrompts = {
            basic: 'Haz una pregunta simple sobre qué hace este código o qué significa una línea específica.',
            intermediate: 'Haz una pregunta sobre la lógica o el flujo del código, por qué se usa cierta estructura.',
            advanced: 'Haz una pregunta sobre patrones de diseño, optimización o mejores prácticas en este código.'
        };

        const prompt = `Eres un profesor de programación. Analiza el siguiente código en ${language} y genera UNA pregunta educativa.

${difficultyPrompts[difficulty]}

La pregunta debe:
- Ser concisa (máximo 2 líneas)
- Enfocarse en comprensión, no en sintaxis trivial
- Estar en español
- No incluir la respuesta

Código con números de línea (empezando en 0):
\`\`\`${language}
${code.split('\n').map((line, i) => `${i}: ${line}`).join('\n')}
\`\`\`

Responde en formato JSON con esta estructura:
{
  "question": "Tu pregunta aquí",
  "linesToHighlight": [0, 1, 5]
}

Donde "linesToHighlight" son los números de línea (0-indexados) del código anterior que son ESENCIALES para responder la pregunta.
Solo incluye las líneas directamente relevantes para entender la pregunta.`;

        try {
            const response = await this.axiosInstance.post(
                '/messages',
                {
                    model: 'claude-3-5-sonnet-20241022',
                    max_tokens: 300,
                    messages: [
                        {
                            role: 'user',
                            content: prompt
                        }
                    ]
                },
                {
                    headers: {
                        'x-api-key': this.apiKey
                    }
                }
            );

            const content = response.data.content[0].text;
            
            // Extract JSON from response (handle markdown code blocks)
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Invalid response format from Claude');
            }

            const result = JSON.parse(jsonMatch[0]);
            
            // Validate response
            if (!result.question || !Array.isArray(result.linesToHighlight)) {
                throw new Error('Invalid response structure from Claude');
            }

            return {
                question: result.question.trim(),
                linesToHighlight: result.linesToHighlight
            };
        } catch (error: any) {
            console.error('Error generating question:', error);
            if (error.response?.status === 401) {
                throw new Error('Invalid Claude API key. Please check your settings.');
            }
            throw new Error('Failed to generate question. Please try again.');
        }
    }

    /**
     * Validate a user's answer
     */
    public async validateAnswer(
        question: string,
        userAnswer: string,
        code: string,
        language: string
    ): Promise<{
        isCorrect: boolean;
        feedback: string;
        explanation: string;
    }> {
        if (!this.hasApiKey()) {
            throw new Error('Claude API key not configured. Please set it in settings.');
        }

        const prompt = `Eres un profesor de programación evaluando la respuesta de un estudiante.

Pregunta: ${question}

Código de referencia:
\`\`\`${language}
${code}
\`\`\`

Respuesta del estudiante:
"${userAnswer}"

Evalúa si la respuesta demuestra comprensión del concepto, incluso si no es perfecta en redacción.

Responde en formato JSON con esta estructura:
{
  "isCorrect": true/false,
  "feedback": "Breve comentario sobre la respuesta (1-2 líneas)",
  "explanation": "Explicación correcta del concepto (2-3 líneas)"
}`;

        try {
            const response = await this.axiosInstance.post(
                '/messages',
                {
                    model: 'claude-3-5-sonnet-20241022',
                    max_tokens: 500,
                    messages: [
                        {
                            role: 'user',
                            content: prompt
                        }
                    ]
                },
                {
                    headers: {
                        'x-api-key': this.apiKey
                    }
                }
            );

            const content = response.data.content[0].text;
            
            // Extract JSON from response (handle markdown code blocks)
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Invalid response format from Claude');
            }

            const result = JSON.parse(jsonMatch[0]);
            return {
                isCorrect: result.isCorrect === true,
                feedback: result.feedback || '',
                explanation: result.explanation || ''
            };
        } catch (error: any) {
            console.error('Error validating answer:', error);
            if (error.response?.status === 401) {
                throw new Error('Invalid Claude API key. Please check your settings.');
            }
            
            // Fallback validation
            return this.fallbackValidation(userAnswer);
        }
    }

    /**
     * Simple fallback validation when API fails
     */
    private fallbackValidation(userAnswer: string): {
        isCorrect: boolean;
        feedback: string;
        explanation: string;
    } {
        // Very basic validation - just check if user wrote something meaningful
        const hasContent = userAnswer.length > 10 && 
                          !userAnswer.toLowerCase().includes('no sé') &&
                          !userAnswer.toLowerCase().includes('no se');

        return {
            isCorrect: hasContent,
            feedback: hasContent 
                ? 'Respuesta recibida. No se pudo validar con IA, pero parece que intentaste responder.'
                : 'Por favor, proporciona una respuesta más detallada.',
            explanation: 'La validación con IA no está disponible en este momento. Revisa la documentación del código para verificar tu respuesta.'
        };
    }
}

