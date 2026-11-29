import { describe, expect, it } from 'vitest';
import { accidentalFor, germanName, spell } from './spelling';

describe('Notenschreibung', () => {
  it('Kreuz-Tonarten schreiben Kreuze, b-Tonarten Bs', () => {
    expect(spell(66, 'G')).toEqual({ letter: 'f', acc: '#', octave: 4 });
    expect(spell(70, 'F')).toEqual({ letter: 'b', acc: 'b', octave: 4 });
    expect(spell(63, 'C', true)).toEqual({ letter: 'e', acc: 'b', octave: 4 });
  });
  it('setzt Vorzeichen nur, wenn sie nicht in der Tonart stehen', () => {
    expect(accidentalFor(spell(66, 'G'), 'G')).toBeNull();
    expect(accidentalFor(spell(66, 'C'), 'C')).toBe('#');
    expect(accidentalFor(spell(65, 'G'), 'G')).toBe('n');
    expect(accidentalFor(spell(70, 'F'), 'F')).toBeNull();
    expect(accidentalFor(spell(71, 'F'), 'F')).toBe('n');
  });
  it('deutsche Namen', () => {
    expect(germanName(66, 'G')).toBe('Fis4');
    expect(germanName(70, 'F')).toBe('B4');
    expect(germanName(63, 'C', true)).toBe('Es4');
    expect(germanName(68, 'C', true)).toBe('As4');
    expect(germanName(61, 'C', true)).toBe('Des4');
    expect(germanName(71)).toBe('H4');
  });
});
