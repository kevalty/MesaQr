import { describe, it, expect } from 'vitest'
import { contrasteWCAG, textoSobreFondo, validarContraste } from './contraste'

describe('contraste', () => {
  it('verifica pares documentados en la spec', () => {
    expect(contrasteWCAG('#17233C', '#F4F6FA')).toBeGreaterThanOrEqual(14)
    expect(contrasteWCAG('#3B35C4', '#FFFFFF')).toBeGreaterThanOrEqual(8)
    expect(contrasteWCAG('#0F7A4D', '#FFFFFF')).toBeGreaterThanOrEqual(5)
    expect(contrasteWCAG('#B42318', '#FFFFFF')).toBeGreaterThanOrEqual(6)
  })

  it('elige texto oscuro sobre amarillo', () => {
    expect(textoSobreFondo('#F2B705')).toBe('#17233C')
  })

  it('elige texto blanco sobre sello azul', () => {
    expect(textoSobreFondo('#3B35C4')).toBe('#FFFFFF')
  })

  it('lanza si el contraste es insuficiente', () => {
    expect(() => validarContraste('#FFFFFF', '#FFFFFF')).toThrow()
  })
})
