import { describe, it, expect } from 'vitest';
import { parseIsoDuration, parseTextDuration, parseDuration, formatMinutes } from '../src/lib/duration.js';

describe('durations', () => {
  it('parses ISO 8601 durations', () => {
    expect(parseIsoDuration('PT30M')).toBe(30);
    expect(parseIsoDuration('PT1H30M')).toBe(90);
    expect(parseIsoDuration('P0DT1H5M')).toBe(65);
    expect(parseIsoDuration('PT90M')).toBe(90);
    expect(parseIsoDuration('pt1h')).toBe(60);
    expect(parseIsoDuration('P1D')).toBe(1440);
    expect(parseIsoDuration('PT1H30M30S')).toBe(91);
    expect(parseIsoDuration('PT0.5H')).toBe(30);
    expect(parseIsoDuration('PT')).toBeNull();
    expect(parseIsoDuration('30 minutes')).toBeNull();
  });

  it('parses loose text', () => {
    expect(parseTextDuration('1 hr 15 mins')).toBe(75);
    expect(parseTextDuration('45 minutes')).toBe(45);
    expect(parseTextDuration('1 1/2 hours')).toBe(90);
    expect(parseTextDuration('2h')).toBe(120);
    expect(parseTextDuration('90')).toBe(90);
    expect(parseTextDuration('a while')).toBeNull();
    expect(parseDuration('PT20M')).toBe(20);
    expect(parseDuration('20 min')).toBe(20);
  });

  it('formats minutes', () => {
    expect(formatMinutes(75)).toBe('1 h 15 min');
    expect(formatMinutes(120)).toBe('2 h');
    expect(formatMinutes(5)).toBe('5 min');
    expect(formatMinutes(0)).toBe('');
  });
});
