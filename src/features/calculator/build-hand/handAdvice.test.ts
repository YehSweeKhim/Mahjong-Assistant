// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { tilesFromCode } from '@/rules';
import { handAdvice } from './handAdvice';

const advice = (code: string, sevenPairs = true) => handAdvice(tilesFromCode(code).flat(), [], sevenPairs);

describe('What the hand so far is close to', () => {
  it('points out Seven Pairs at five pairs', () => {
    expect(advice('11m 33m 55p 77p 99s')).toBe('You have 5 pairs. Seven different pairs wins with Seven Pairs: 2 tai');
  });

  it('says nothing about it at four pairs, or at a table that does not play it', () => {
    expect(advice('11m 33m 55p 77p')).toBeUndefined();
    expect(advice('11m 33m 55p 77p 99s', false)).toBeUndefined();
  });

  it('points out Half Colour when nearly everything is one suit', () => {
    expect(advice('123p 456p 79p EE 2s')).toBe('Mostly Circles? One suit with winds or dragons is Half Colour: 2 tai');
  });

  it('points out Full Colour when everything is', () => {
    expect(advice('123p 456p')).toBeUndefined(); // too few to call it
    expect(advice('123p 456p 12p')).toBe('All Circles so far. Stick to them for Full Colour: 4 tai');
  });

  it('says nothing for mixed tiles, or a hand that is already whole', () => {
    expect(advice('123m 456p 789s 11m')).toBeUndefined();
    expect(advice('111p 222p 333p 444p 55p')).toBeUndefined();
  });
});
