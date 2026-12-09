import type { ComplexArray } from './types';

export const complexArray = (n: number): ComplexArray => ({ re: new Float64Array(n), im: new Float64Array(n) });

export const abs2 = (re: number, im: number): number => re * re + im * im;
