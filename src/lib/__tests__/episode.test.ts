import { describe, it, expect } from 'vitest';
import { cutHtml, listDescription, formatDuration, formatTime, parseChapters, parseTime, parseTranscript, plainDescription, transcriptToVtt, MACHINE_TRANSCRIPT_NOTICE } from '../episode';

describe('time helpers', () => {
  it('parses MM:SS and H:MM:SS', () => {
    expect(parseTime('01:51')).toBe(111);
    expect(parseTime('1:02:03')).toBe(3723);
    expect(parseTime('abc')).toBeNaN();
  });
  it('formats times', () => {
    expect(formatTime(111)).toBe('01:51');
    expect(formatTime(3723)).toBe('1:02:03');
    expect(formatDuration(2460)).toBe('00:41:00');
  });
});

describe('parseChapters', () => {
  const body = 'intro\n\n**[01:51] רקע**\n\n* bullet [02:00]\n\n**[04:12] [Lusha](https://lusha.com) והצורך**\n';
  it('reads bold timestamp headings and adds a chapter at 0', () => {
    expect(parseChapters(body)).toEqual([
      { startTime: 0, title: 'פתיחה' },
      { startTime: 111, title: 'רקע' },
      { startTime: 252, title: 'Lusha והצורך' },
    ]);
  });
  it('returns nothing when the times do not increase', () => {
    expect(parseChapters('**[05:00] a**\n**[04:00] b**\n**[06:00] c**')).toEqual([]);
  });
  it('returns nothing for a post with no chapters', () => {
    expect(parseChapters('<p>old blogger post</p>')).toEqual([]);
  });
});

describe('transcripts', () => {
  const raw = '[00:00] **רן**: שלום\nהמשך השורה\n\n[00:11] **אורי**: היי <b>\nnoise\n[1:00:05] **רן**: סוף';
  const lines = parseTranscript(raw);
  it('parses lines, speakers and continuation lines', () => {
    expect(lines).toHaveLength(3);
    expect(lines[0]).toEqual({ start: 0, speaker: 'רן', text: 'שלום המשך השורה' });
    expect(lines[2].start).toBe(3605);
  });
  it('writes WebVTT with voice tags and escaped text', () => {
    const vtt = transcriptToVtt(lines, 3610);
    expect(vtt.startsWith('WEBVTT\n')).toBe(true);
    expect(vtt).toContain('00:00:00.000 --> 00:00:11.000\n<v רן>שלום המשך השורה');
    expect(vtt).toContain('<v אורי>היי &lt;b&gt; noise');
    expect(vtt).toContain('01:00:05.000 --> 01:00:10.000');
  });
  it('starts with a machine-transcript notice as the first cue', () => {
    const vtt = transcriptToVtt(lines, 3610);
    expect(vtt.startsWith(`WEBVTT\n\n00:00:00.000 --> 00:00:04.000\n${MACHINE_TRANSCRIPT_NOTICE}\n`)).toBe(true);
  });
});

describe('plainDescription', () => {
  it('removes Markdown and HTML and cuts at a word', () => {
    const d = plainDescription('**שלום** [עולם](https://x.y) <b>טוב</b> ' + 'מילה '.repeat(80), 60);
    expect(d.startsWith('שלום עולם טוב מילה')).toBe(true);
    expect(d.length).toBeLessThanOrEqual(61);
    expect(d.endsWith('…')).toBe(true);
  });
});

describe('cutHtml', () => {
	it('keeps short HTML', () => {
		expect(cutHtml('<p>abc</p>', 100)).toBe('<p>abc</p>');
	});
	it('stops at a word boundary', () => {
		expect(cutHtml('<p>one two three four</p>', 14)).toBe('<p>one two');
	});
	it('does not stop in a tag', () => {
		expect(cutHtml('<p>one</p><a href="https://example.com/long">x</a>', 20)).toBe('<p>one</p>');
	});
	it('does not stop in an entity', () => {
		expect(cutHtml('<p>ab&amp;cd</p>', 8)).toBe('<p>ab');
	});
});

describe('listDescription', () => {
	it('adds the titles that fit', () => {
		expect(listDescription('Lead:', ['One', 'Two', 'Three'], 16)).toBe('Lead: One · Two');
	});
	it('keeps the lead when no title fits', () => {
		expect(listDescription('Lead:', ['A very long title'], 10)).toBe('Lead:');
	});
});
