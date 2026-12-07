import { describe, expect, it } from 'vitest';
import type { QuizAnswers, ScoredGame } from '../engine/recommender';
import { buildShareUrl, parseShareUrl } from './share';

const answers: QuizAnswers = {
  platform: 'nintendo',
  rhythm: 'action',
  time: 'quick',
  mood: 'relaxed',
  experience: 'any',
};
const games = [
  { id: '12', isWildcard: false },
  { id: '34', isWildcard: true },
] as ScoredGame[];

describe('enlaces compartidos', () => {
  it('ida y vuelta', () => {
    const url = buildShareUrl('https://gurugamer.app/?viejo=1#x', answers, games);
    expect(url).not.toContain('viejo');
    expect(parseShareUrl(new URL(url).search)).toEqual({
      answers,
      ids: ['12', '34'],
      wildcardId: '34',
    });
  });

  it('rechaza enlaces incompletos o manipulados', () => {
    const { search } = new URL(buildShareUrl('https://gurugamer.app/', answers, games));
    expect(parseShareUrl('')).toBeNull();
    expect(parseShareUrl(search.replace('nintendo', 'atari'))).toBeNull();
    expect(parseShareUrl(search.replace('12.34', '1.2.3.4.5'))).toBeNull();
    expect(parseShareUrl(search.replace('12.34', '%3Cscript%3E'))).toBeNull();
  });
});
