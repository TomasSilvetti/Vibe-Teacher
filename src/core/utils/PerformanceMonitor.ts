/**
 * Utilidad para monitorear y registrar métricas de rendimiento
 */
export class PerformanceMonitor {
    private static metrics: Map<string, number[]> = new Map();

    /**
     * Mide el tiempo de ejecución de una función asincrónica genérica
     */
    static async measureAsync<T>(
        name: string,
        fn: () => Promise<T>,
        logResult: boolean = true
    ): Promise<T> {
        const start = performance.now();
        try {
            const result = await fn();
            const duration = performance.now() - start;
            
            if (logResult) {
                console.log(`[Performance] ${name}: ${duration.toFixed(2)}ms`);
            }
            
            this.recordMetric(name, duration);
            return result;
        } catch (error) {
            const duration = performance.now() - start;
            console.error(`[Performance] ${name}: ${duration.toFixed(2)}ms (failed)`, error);
            throw error;
        }
    }

    /**
     * Mide el tiempo de ejecución de una función sincrónica
     */
    static measure(
        name: string,
        fn: () => void,
        logResult: boolean = true
    ): number {
        const start = performance.now();
        try {
            fn();
            const duration = performance.now() - start;
            
            if (logResult) {
                console.log(`[Performance] ${name}: ${duration.toFixed(2)}ms`);
            }
            
            this.recordMetric(name, duration);
            return duration;
        } catch (error) {
            const duration = performance.now() - start;
            console.error(`[Performance] ${name}: ${duration.toFixed(2)}ms (failed)`, error);
            throw error;
        }
    }

    /**
     * Registra una métrica
     */
    private static recordMetric(name: string, duration: number): void {
        if (!this.metrics.has(name)) {
            this.metrics.set(name, []);
        }
        this.metrics.get(name)!.push(duration);
    }

    /**
     * Obtiene estadísticas de una métrica
     */
    static getStats(name: string): {
        count: number;
        min: number;
        max: number;
        avg: number;
    } | null {
        const measurements = this.metrics.get(name);
        if (!measurements || measurements.length === 0) {
            return null;
        }

        return {
            count: measurements.length,
            min: Math.min(...measurements),
            max: Math.max(...measurements),
            avg: measurements.reduce((a, b) => a + b, 0) / measurements.length
        };
    }

    /**
     * Muestra reporte de todas las métricas
     */
    static printReport(): void {
        console.log('\n=== PERFORMANCE REPORT ===\n');
        
        for (const [name, measurements] of this.metrics) {
            if (measurements.length === 0) continue;
            
            const min = Math.min(...measurements);
            const max = Math.max(...measurements);
            const avg = measurements.reduce((a, b) => a + b, 0) / measurements.length;
            
            console.log(`${name}:`);
            console.log(`  Count: ${measurements.length}`);
            console.log(`  Min:   ${min.toFixed(2)}ms`);
            console.log(`  Max:   ${max.toFixed(2)}ms`);
            console.log(`  Avg:   ${avg.toFixed(2)}ms\n`);
        }
    }

    /**
     * Limpia todas las métricas
     */
    static clear(): void {
        this.metrics.clear();
    }

    /**
     * Decorator para medir métodos asincrónica
     */
    static asyncMeasure(name: string) {
        return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
            const originalMethod = descriptor.value;
            descriptor.value = async function (...args: any[]) {
                return PerformanceMonitor.measureAsync(
                    name || `${target.constructor.name}.${propertyKey}`,
                    () => originalMethod.apply(this, args)
                );
            };
            return descriptor;
        };
    }

    /**
     * Decorator para medir métodos sincrónica
     */
    static measure_decorator(name: string) {
        return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
            const originalMethod = descriptor.value;
            descriptor.value = function (...args: any[]) {
                return PerformanceMonitor.measure(
                    name || `${target.constructor.name}.${propertyKey}`,
                    () => originalMethod.apply(this, args)
                );
            };
            return descriptor;
        };
    }
}
