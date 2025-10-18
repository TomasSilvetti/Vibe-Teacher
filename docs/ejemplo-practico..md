// ═════════════════════════════════════════════════════════════════════════════
// 🎯 VIBETEATHER CHALLENGE #1694837265432
// ═════════════════════════════════════════════════════════════════════════════

// 📋 Pregunta:
// ¿Qué hace este código y cómo funciona internamente? Explica paso a paso.

// 📄 Código de referencia:
//   function calculateAverage(numbers) {
//       if (!Array.isArray(numbers) || numbers.length === 0) {
//           return 0;
//       }
//       const sum = numbers.reduce((acc, num) => acc + num, 0);
//       return sum / numbers.length;
//   }

// ┌─────────────────────────────────────────────────────────────────────────────┐
// │  📝 ÁREA DE RESPUESTA - Escribe tu respuesta aquí                          │
// │  Usa este espacio para explicar el código con tus propias palabras          │
// └─────────────────────────────────────────────────────────────────────────────┘

// VibeTeacher_RESPUESTA_START
// Esta función calcula el promedio de un array de números. Primero verifica si el
// parámetro es un array válido y no está vacío. Si no hay números, devuelve 0.
// Luego usa reduce() para sumar todos los elementos del array, comenzando con 0,
// y finalmente divide la suma total entre la cantidad de elementos para obtener
// el promedio.
// VibeTeacher_RESPUESTA_END

// ┌─────────────────────────────────────────────────────────────────────────────┐
// │  ✅ Cuando termines, escribe: // RESPONDER_LISTO en la línea siguiente      │
// └─────────────────────────────────────────────────────────────────────────────┘

// RESPONDER_LISTO

// ═════════════════════════════════════════════════════════════════════════════

// Aquí continúa tu código normal...
const data = [1, 2, 3, 4, 5];
const average = calculateAverage(data);
console.log(average); // 3