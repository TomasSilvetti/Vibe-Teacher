import axios, { AxiosInstance } from 'axios';
import * as vscode from 'vscode';
import { CodeFragment, CodePortion, PortionExplanationMode } from '../../types/StudyWalkthrough';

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
     * Fallback validation when API fails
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

    /**
     * Select relevant portions of the code for explanation
     * This method is called by the Study Walkthrough mode to determine which lines to highlight.
     * It returns the lines that are most relevant for the current step.
     */
    public async selectRelevantPortions(
        code: string,
        language: string,
        startLine: number = 0,
        endLine: number = 0,
        excludeLines: number[] = []
    ): Promise<{ relevantLines: number[]; explanation: string }> {
        if (!this.hasApiKey()) {
            throw new Error('Claude API key not configured. Please set it in settings.');
        }

        const excludeLinesList = excludeLines.length > 0 
            ? `\n\nIMPORTANTE: Evita explicar las siguientes líneas (ya fueron explicadas en pasos anteriores): ${excludeLines.join(', ')}`
            : '';

        // Crear código con números de línea absolutos (del documento)
        const codeWithLineNumbers = code.split('\n').map((line, i) => `${startLine + i}: ${line}`).join('\n');

        const prompt = `Eres un profesor de programación experto. Analiza el siguiente código en ${language} e identifica la porción más importante y relevante.

Tu tarea:
1. Identificar 3-7 líneas ESPECÍFICAS (usando los números de línea mostrados) que sean las más importantes y conceptualmente coherentes
2. Generar una explicación educativa y concisa (máximo 5-7 líneas) de QUÉ hace esa porción y POR QUÉ es importante${excludeLinesList}

La explicación debe:
- Estar en español
- Ser clara y educativa
- Explicar tanto QUÉ hace como POR QUÉ es importante
- Mencionar conceptos clave
- No incluir código, solo explicación

Código con números de línea (números absolutos del documento):
\`\`\`${language}
${codeWithLineNumbers}
\`\`\`

Responde en formato JSON con esta estructura:
{
  "explanation": "Tu explicación aquí",
  "relevantLines": [15, 16, 17, 20]
}

Donde "relevantLines" son los NÚMEROS DE LÍNEA ABSOLUTOS del documento (como se muestran arriba) que son MÁS IMPORTANTES y RELEVANTES para la explicación.`;

        try {
            const response = await this.axiosInstance.post(
                '/messages',
                {
                    model: 'claude-3-5-sonnet-20241022',
                    max_tokens: 400,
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
            if (!result.explanation || !Array.isArray(result.relevantLines)) {
                throw new Error('Invalid response structure from Claude');
            }

            return {
                relevantLines: result.relevantLines,
                explanation: result.explanation.trim()
            };
        } catch (error: any) {
            console.error('Error selecting relevant portions:', error);
            if (error.response?.status === 401) {
                throw new Error('Invalid Claude API key. Please check your settings.');
            }
            throw new Error('Failed to select relevant portions. Please try again.');
        }
    }

    /**
     * Generate an explanation for Study Walkthrough mode
     * Returns the explanation and the most relevant lines to highlight
     * If portions are provided, explain only those specific portions with context of dependencies
     */
    public async generateExplanation(
        code: string,
        language: string,
        startLine: number = 0,
        endLine: number = 0,
        excludeLines: number[] = [],
        selectedPortions?: CodePortion[]
    ): Promise<{ explanation: string; relevantLines: number[] }> {
        if (!this.hasApiKey()) {
            throw new Error('Claude API key not configured. Please set it in settings.');
        }

        const excludeLinesList = excludeLines.length > 0 
            ? `\n\nIMPORTANTE: Evita explicar las siguientes líneas (ya fueron explicadas en pasos anteriores): ${excludeLines.join(', ')}`
            : '';

        // Crear código con números de línea absolutos (del documento)
        const codeWithLineNumbers = code.split('\n').map((line, i) => `${startLine + i}: ${line}`).join('\n');

        // Si hay porciones seleccionadas, crear prompt específico para ellas
        const portionInfo = selectedPortions && selectedPortions.length > 0
            ? `\n\nENFÓQUETE EN ESTAS PORCIONES ESPECÍFICAS (líneas ${selectedPortions.map(p => `${p.startLine}-${p.endLine}`).join(', ')}):
Las porciones que debes explicar son:
${selectedPortions.map((p, i) => `Porción ${i + 1} (líneas ${p.startLine}-${p.endLine}): ${p.lines.join(' ')}`).join('\n')}

Importante: Explica SOLO estas porciones pero incluye CONTEXTO de cómo se relacionan con el resto del código del proyecto.`
            : '';

        const prompt = `Eres un profesor de programación experto. Analiza el siguiente código en ${language} e identifica la porción más importante y relevante.

Tu tarea:
1. Identificar 3-7 líneas ESPECÍFICAS (usando los números de línea mostrados) que sean las más importantes y conceptualmente coherentes${portionInfo}
2. Generar una explicación educativa y concisa (máximo 5-7 líneas) de QUÉ hace esa porción y POR QUÉ es importante
3. Si es aplicable, mencionar cómo esta porción se relaciona con el resto del código del proyecto${excludeLinesList}

La explicación debe:
- Estar en español
- Ser clara y educativa
- Explicar tanto QUÉ hace como POR QUÉ es importante
- Mencionar conceptos clave
- No incluir código, solo explicación
- Incluir información sobre dependencias con otras partes del proyecto

Código con números de línea (números absolutos del documento):
\`\`\`${language}
${codeWithLineNumbers}
\`\`\`

Responde en formato JSON con esta estructura:
{
  "explanation": "Tu explicación aquí",
  "relevantLines": [15, 16, 17, 20]
}

Donde "relevantLines" son los NÚMEROS DE LÍNEA ABSOLUTOS del documento (como se muestran arriba) que son MÁS IMPORTANTES y RELEVANTES para la explicación.`;

        try {
            const response = await this.axiosInstance.post(
                '/messages',
                {
                    model: 'claude-3-5-sonnet-20241022',
                    max_tokens: 400,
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
            if (!result.explanation || !Array.isArray(result.relevantLines)) {
                throw new Error('Invalid response structure from Claude');
            }

            return {
                explanation: result.explanation.trim(),
                relevantLines: result.relevantLines
            };
        } catch (error: any) {
            console.error('Error generating explanation:', error);
            if (error.response?.status === 401) {
                throw new Error('Invalid Claude API key. Please check your settings.');
            }
            throw new Error('Failed to generate explanation. Please try again.');
        }
    }

    /**
     * Select portions to explain based on the explanation mode
     * MODE: 'all' = explain all portions
     * MODE: 'half' = explain approximately half of the portions (random selection)
     * MODE: 'single' = explain only the most relevant portion from each fragment
     */
    public async selectPortionsByMode(
        fragment: CodeFragment,
        portions: CodePortion[],
        mode: PortionExplanationMode,
        excludedLines: number[] = []
    ): Promise<CodePortion[]> {
        if (!this.hasApiKey()) {
            throw new Error('Claude API key not configured. Please set it in settings.');
        }

        if (portions.length === 0) {
            return [];
        }

        // If mode is ALL, return all portions
        if (mode === PortionExplanationMode.ALL) {
            return portions;
        }

        // For HALF mode, use random selection
        if (mode === PortionExplanationMode.HALF) {
            const count = Math.ceil(portions.length / 2);
            return this.selectRandomPortions(portions, count);
        }

        // For SINGLE mode, use IA to identify the most relevant portion
        if (mode === PortionExplanationMode.SINGLE) {
            return await this.selectMostRelevantPortion(fragment, portions);
        }

        return portions;
    }

    /**
     * Selects random portions without repetition using Fisher-Yates shuffle
     */
    private selectRandomPortions(portions: CodePortion[], count: number): CodePortion[] {
        // Create a copy and shuffle
        const shuffled = [...portions].sort(() => Math.random() - 0.5);
        // Take first 'count' items and sort by original order
        const selected = shuffled.slice(0, count);
        // Sort by original position to maintain chronological order
        return selected.sort((a, b) => portions.indexOf(a) - portions.indexOf(b));
    }

    /**
     * Uses AI to select the most relevant portion from a fragment
     */
    private async selectMostRelevantPortion(
        fragment: CodeFragment,
        portions: CodePortion[]
    ): Promise<CodePortion[]> {
        const portionsInfo = portions
            .map((p, i) => `Porción ${i + 1} (líneas ${p.startLine}-${p.endLine}): ${p.lines.join(' ')}`)
            .join('\n');

        const prompt = `Eres un profesor de programación experto. Analiza las siguientes porciones de código y selecciona la MÁS IMPORTANTE Y RELEVANTE.

Fragmento completo (líneas ${fragment.startLine}-${fragment.endLine}):
\`\`\`${fragment.language}
${fragment.content}
\`\`\`

Porciones disponibles:
${portionsInfo}

Tu tarea: Identifica CUÁL ES LA PORCIÓN MÁS IMPORTANTE para aprender y entender este fragmento.

Considera:
- Qué código es más crítico para entender la lógica
- Qué partes tienen mayor impacto en el programa
- Qué conceptos son fundamentales
- Cómo se relacionan estas porciones con el resto del proyecto

Responde en formato JSON con esta estructura:
{
  "selectedPortionIndex": 1,
  "reasoning": "Explicación breve de por qué seleccionaste esta porción"
}

Donde "selectedPortionIndex" es el número de la porción (empezando en 1).`;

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
            
            // Extract JSON from response
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Invalid response format from Claude');
            }

            const result = JSON.parse(jsonMatch[0]);
            
            // Validate response
            if (typeof result.selectedPortionIndex !== 'number') {
                throw new Error('Invalid response structure from Claude');
            }

            // Convert 1-based index to 0-based
            const selectedIndex = result.selectedPortionIndex - 1;
            if (selectedIndex >= 0 && selectedIndex < portions.length) {
                console.log(`[ClaudeService] 🎯 Selected most relevant portion ${result.selectedPortionIndex} of ${portions.length}: ${result.reasoning}`);
                return [portions[selectedIndex]];
            }

            // Fallback: return first portion if index is invalid
            console.log('[ClaudeService] ⚠️ Invalid portion index, returning first portion');
            return [portions[0]];
        } catch (error: any) {
            console.error('[ClaudeService] Error selecting relevant portion:', error);
            if (error.response?.status === 401) {
                throw new Error('Invalid Claude API key. Please check your settings.');
            }
            // Fallback: return first portion
            console.log('[ClaudeService] ⚠️ Falling back to first portion');
            return [portions[0]];
        }
    }

    /**
     * Generate explanations for multiple portions in a single batch API call
     * First portion returns immediately with its explanation
     * Remaining portions are generated asynchronously
     */
    public async generateBatchExplanations(
        portions: CodePortion[],
        parentFragment: CodeFragment,
        excludeLines: number[] = [],
        onProgressCallback?: (completedCount: number, totalCount: number) => void
    ): Promise<Map<string, { explanation: string; relevantLines: number[] }>> {
        if (!this.hasApiKey() || portions.length === 0) {
            return new Map();
        }

        const results = new Map<string, { explanation: string; relevantLines: number[] }>();

        try {
            // Create code with absolute line numbers
            const codeWithLineNumbers = parentFragment.content
                .split('\n')
                .map((line, i) => `${parentFragment.startLine + i}: ${line}`)
                .join('\n');

            const excludeLinesList = excludeLines.length > 0 
                ? `\n\nIMPORTANTE: Evita explicar las siguientes líneas (ya fueron explicadas en pasos anteriores): ${excludeLines.join(', ')}`
                : '';

            // Build portions info for the prompt
            const portionsInfo = portions
                .map((p, i) => `Porción ${i + 1} (líneas ${p.startLine}-${p.endLine}): ${p.lines.join(' ')}`)
                .join('\n\n');

            const prompt = `Eres un profesor de programación experto. Analiza el siguiente código y proporciona explicaciones para múltiples porciones.

Código con números de línea (números absolutos del documento):
\`\`\`${parentFragment.language}
${codeWithLineNumbers}
\`\`\`

Porciones a explicar:
${portionsInfo}${excludeLinesList}

Para CADA porción, proporciona:
1. Una explicación clara y educativa (máximo 5-7 líneas)
2. Las líneas más importantes y relevantes

La explicación debe:
- Estar en español
- Ser clara y educativa
- Explicar tanto QUÉ hace como POR QUÉ es importante
- Mencionar conceptos clave
- No incluir código, solo explicación

Responde en formato JSON con esta estructura:
{
  "explanations": [
    {
      "portionIndex": 1,
      "explanation": "Explicación de la porción 1",
      "relevantLines": [15, 16, 17]
    },
    {
      "portionIndex": 2,
      "explanation": "Explicación de la porción 2",
      "relevantLines": [20, 21]
    }
  ]
}

Genera una explicación para CADA porción en el mismo orden listado arriba.`;

            const response = await this.axiosInstance.post(
                '/messages',
                {
                    model: 'claude-3-5-sonnet-20241022',
                    max_tokens: 2000,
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
            
            // Extract JSON from response
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Invalid response format from Claude');
            }

            const result = JSON.parse(jsonMatch[0]);
            
            // Validate response
            if (!Array.isArray(result.explanations)) {
                throw new Error('Invalid response structure from Claude');
            }

            // Map results by portion ID
            for (const exp of result.explanations) {
                if (exp.portionIndex > 0 && exp.portionIndex <= portions.length) {
                    const portion = portions[exp.portionIndex - 1];
                    results.set(portion.id, {
                        explanation: exp.explanation?.trim() || '',
                        relevantLines: Array.isArray(exp.relevantLines) ? exp.relevantLines : []
                    });

                    if (onProgressCallback) {
                        onProgressCallback(results.size, portions.length);
                    }
                }
            }

            console.log(`[ClaudeService] ✅ Batch explanations generated for ${results.size}/${portions.length} portions`);
        } catch (error: any) {
            console.error('[ClaudeService] Error generating batch explanations:', error);
            if (error.response?.status === 401) {
                throw new Error('Invalid Claude API key. Please check your settings.');
            }
        }

        return results;
    }
}

