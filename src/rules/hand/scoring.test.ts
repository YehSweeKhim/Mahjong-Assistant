// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Wind } from '@/rules';
import { win } from '@/test/hands';

describe('Scoring a hand', () => {
  const windLines = (code: string, seatWind: Wind, roundWind: Wind) => {
    const result = win(code, 'discard', 13, seatWind, roundWind);
    return result.status === 'win' ? result.taiLines.map((l) => `${l.name} ${l.tai} ${l.ruleId}`) : result.reason;
  };

  describe('wind Pongs (ticket 08)', () => {
    it('a Pong of your seat wind is +1 tai', () => {
      expect(windLines('123m 456p 789s SSS CC', 'south', 'east')).toEqual(['Seat Wind (南) 1 seat-wind']);
    });

    it('a Pong of the round wind is +1 tai', () => {
      expect(windLines('123m 456p 789s EEE CC', 'south', 'east')).toEqual(['Round Wind (東) 1 round-wind']);
    });

    it('a Pong of a wind that is both your seat and the round is +2 tai', () => {
      expect(windLines('123m 456p 789s EEE CC', 'east', 'east')).toEqual(['Seat Wind (東) 1 seat-wind', 'Round Wind (東) 1 round-wind']);
    });

    it('a Pong of any other wind scores nothing', () => {
      expect(windLines('123m 456p 789s NNN CC', 'south', 'east')).toBe('noTai');
    });

    it('seat and round Pongs on different winds both count', () => {
      expect(windLines('123m 456p SSS EEE CC', 'south', 'east')).toEqual(['Seat Wind (南) 1 seat-wind', 'Round Wind (東) 1 round-wind']);
    });
  });
  const lines = (code: string, winMethod: 'discard' | 'selfDraw' = 'discard') => {
    const result = win(code, winMethod, 13);
    return result.status === 'win' ? result.taiLines.map((l) => `${l.name} ${l.tai}`) : result.reason;
  };

  describe('standard hands (ticket 07)', () => {
    it('Pongpong Hu: four Pongs and a pair, 2 tai', () => {
      expect(lines('SS 111m 555p 999s EEE')).toEqual(['Pongpong Hu (对对胡) 2']);
    });

    it('Half Colour: one suit with winds or dragons, 2 tai', () => {
      expect(lines('123m 456m 789m EEE SS')).toEqual(['Half Colour 2']);
    });

    it('Full Colour: one suit only, 4 tai', () => {
      expect(lines('123m 456m 789m 234m 55m')).toEqual(['Full Colour 4']);
    });

    it("Half 1's & 9's: only 1s, 9s, winds and dragons, 2 tai, on top of Pongpong Hu", () => {
      expect(lines('NN 111m 999p EEE SSS')).toEqual(['Pongpong Hu (对对胡) 2', "Half 1's & 9's 2"]);
    });

    it("1's & 9's: only 1s and 9s, 4 tai, on top of Pongpong Hu", () => {
      expect(lines('11s 111m 999m 111p 999s')).toEqual(['Pongpong Hu (对对胡) 2', "1's & 9's 4"]);
    });

    it('stacks: Half Colour and Pongpong Hu add up to 4 tai (singaporemahjong.com)', () => {
      expect(lines('SS 222m 555m 888m EEE')).toEqual(['Pongpong Hu (对对胡) 2', 'Half Colour 2']);
    });

    it('Three Lesser Scholars: two dragon Pongs and a dragon pair is 2 tai net, not 2 + 1 + 1', () => {
      expect(lines('123m 456p CCC FFF PP')).toEqual(['Three Lesser Scholars 2']);
    });

    it('Three Great Scholars: all three dragon Pongs, 5 tai in place of the three dragon Pongs', () => {
      expect(lines('123m CCC FFF PPP 55p')).toEqual(['Three Great Scholars 5']);
    });

    it('Zi Mo: +1 tai on a self-draw', () => {
      expect(lines('123m 456p 789s EE CCC', 'selfDraw')).toEqual(['Dragon Pong (中) 1', 'Zi Mo (自摸) 1', 'Men Qing (门清) 1']);
    });

    it('Zi Mo alone makes a chicken hand a 1-tai win, where the table does not play Men Qing', () => {
      const result = win('123m 456p 789s EEE SS', 'selfDraw', 5, 'west', 'west', { menQing: false });
      expect(result.status === 'win' && result.tai).toBe(1);
    });

    it('Zi Mo and Men Qing make a chicken hand a 2-tai win', () => {
      const result = win('123m 456p 789s EEE SS', 'selfDraw');
      expect(result.status === 'win' && result.tai).toBe(2);
    });

    it('of two readings that score differently, the higher one wins (carried from ticket 06)', () => {
      // 111 222 333m read as three pongs is Pongpong Hu; read as three runs it scores nothing
      const result = win('EE 111222333m 555p');
      expect(result.status === 'win' && result.taiLines.map((l) => l.name)).toEqual(['Pongpong Hu (对对胡)']);
      expect(result.status === 'win' && result.reading?.sets.every((s) => s.kind === 'pong')).toBe(true);
    });

    it('every tai line carries a rule id for the Guide', () => {
      const pongs = win('NN 111m 999p EEE SSS', 'discard', 13);
      expect(pongs.status === 'win' && pongs.taiLines.map((l) => l.ruleId)).toEqual(['pongpong-hu', 'half-terminals']);
      const selfDrawn = win('123m 456p 789s EE CCC', 'selfDraw');
      expect(selfDrawn.status === 'win' && selfDrawn.taiLines.map((l) => l.ruleId)).toEqual(['dragon-pong', 'zi-mo', 'men-qing']);
    });
  });

  describe('capping at the Max tai', () => {
    // Three Great Scholars 5, Pongpong Hu 2, Half Colour 2, Half 1's & 9's 2 = 11 tai, won on a discard that
    // completes the last pong (so it is not Hidden Treasure)
    const BIG = '99m 111m CCC FFF PPP';

    it.each([5, 6, 8, 10] as const)('an 11-tai hand is capped at a %i-tai limit, and says what it would have been', (maxTai) => {
      const result = win(BIG, 'discard', maxTai);
      expect(result.status === 'win' && [result.tai, result.uncappedTai, result.payout.tai]).toEqual([maxTai, 11, maxTai]);
    });

    it('at a 13-tai limit the same hand keeps all 11 tai', () => {
      const result = win(BIG, 'discard', 13);
      expect(result.status === 'win' && [result.tai, result.uncappedTai]).toEqual([11, 11]);
    });
  });
});
