import { describe, it, expect } from 'vitest'
import { calcularIva } from './iva'

describe('calcularIva', () => {
  it('15 % sobre $10,75 (1075 centavos)', () => {
    const { base, iva, total } = calcularIva(1075, 1500)
    expect(total).toBe(1075)
    expect(base + iva).toBe(1075)   // sin pérdida de centavos
    expect(base).toBe(935)          // 10,75 / 1,15 ≈ 9,35
    expect(iva).toBe(140)           // 1,40
  })

  it('0 % devuelve todo como base', () => {
    const { base, iva } = calcularIva(500, 0)
    expect(base).toBe(500)
    expect(iva).toBe(0)
  })

  it('lanza con valores negativos', () => {
    expect(() => calcularIva(-1, 1500)).toThrow()
    expect(() => calcularIva(100, -1)).toThrow()
  })
})
