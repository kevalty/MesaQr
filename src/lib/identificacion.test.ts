import { describe, it, expect } from 'vitest'
import { validarCedula, validarRuc, validarIdentificacion } from './identificacion'

describe('validarCedula', () => {
  it('acepta cédula válida', () => {
    // Número de prueba con dígito verificador correcto
    expect(validarCedula('1713175071').valido).toBe(true)
    expect(validarCedula('1713175071').advertencia).toBeUndefined()
  })

  it('advierte pero no bloquea si el dígito verificador no cuadra', () => {
    const r = validarCedula('1713175072') // dígito cambiado
    expect(r.valido).toBe(true)
    expect(r.advertencia).toBeTruthy()
  })

  it('rechaza si no tiene 10 dígitos', () => {
    expect(validarCedula('171317507').valido).toBe(false)
    expect(validarCedula('17131750712').valido).toBe(false)
  })

  it('rechaza letras', () => {
    expect(validarCedula('171317507A').valido).toBe(false)
  })
})

describe('validarRuc', () => {
  it('rechaza si no tiene 13 dígitos', () => {
    expect(validarRuc('1713175071').valido).toBe(false)
  })

  it('acepta RUC de persona natural válido', () => {
    expect(validarRuc('1713175071001').valido).toBe(true)
  })
})

describe('validarIdentificacion', () => {
  it('acepta pasaporte con 5+ caracteres', () => {
    expect(validarIdentificacion('pasaporte', 'AB123').valido).toBe(true)
  })

  it('rechaza pasaporte muy corto', () => {
    expect(validarIdentificacion('pasaporte', 'AB1').valido).toBe(false)
  })
})
