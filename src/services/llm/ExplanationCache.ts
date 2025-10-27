import * as crypto from 'crypto';

export interface CachedExplanation {
  explanation: string;
  relevantLines: number[];
  timestamp: number;
}

export class ExplanationCache {
  private cache: Map<string, CachedExplanation> = new Map();
  private accessOrder: string[] = []; // Para LRU
  private maxSize: number = 100;

  /**
   * Genera una clave hash del código
   */
  private generateKey(code: string): string {
    return crypto.createHash('md5').update(code).digest('hex');
  }

  /**
   * Obtiene una explicación del cache
   */
  public get(code: string): CachedExplanation | undefined {
    const key = this.generateKey(code);
    const cached = this.cache.get(key);

    if (cached) {
      // Actualizar orden de acceso (LRU)
      this.accessOrder = this.accessOrder.filter(k => k !== key);
      this.accessOrder.push(key);
    }

    return cached;
  }

  /**
   * Guarda una explicación en el cache
   */
  public set(code: string, explanation: CachedExplanation): void {
    const key = this.generateKey(code);

    // Si ya existe, actualizarlo y mover al final
    if (this.cache.has(key)) {
      this.accessOrder = this.accessOrder.filter(k => k !== key);
    }

    // Si se alcanza el tamaño máximo, eliminar el más antiguo (LRU)
    if (this.accessOrder.length >= this.maxSize) {
      const oldestKey = this.accessOrder.shift();
      if (oldestKey) {
        this.cache.delete(oldestKey);
      }
    }

    this.cache.set(key, explanation);
    this.accessOrder.push(key);
  }

  /**
   * Limpia todo el cache
   */
  public clear(): void {
    this.cache.clear();
    this.accessOrder = [];
  }

  /**
   * Obtiene estadísticas del cache
   */
  public getStats(): { size: number; maxSize: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxSize
    };
  }
}
