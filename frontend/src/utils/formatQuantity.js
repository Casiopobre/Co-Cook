export function formatQuantity(grams) {
  if (grams >= 1000) {
    const kg = Math.round(grams / 100) / 10 // un decimal
    return `${String(kg).replace('.', ',')} kg`
  }
  return `${grams} g`
}