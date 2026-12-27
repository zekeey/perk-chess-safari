import * as pgnParser from '@mliebelt/pgn-parser';

/**
 * Builds a PGN like the ones lichess exports. The signed-in player is "tester",
 * who plays white and wins unless the tags say otherwise.
 */
export const pgn = (moves, tags = {}) => {
  const allTags = {
    White: 'tester',
    Black: 'opponent',
    Result: '1-0',
    Variant: 'Standard',
    TimeControl: '180+0',
    Opening: 'Italian Game',
    ...tags,
  };
  const header = Object.entries(allTags).map(([key, value]) => `[${key} "${value}"]`);
  return `${header.join('\n')}\n\n${moves} ${allTags.Result}\n`;
};

/** The same game as gameMonitoring.js hands it to the scoring code. */
export const game = (moves, tags) => pgnParser.parse(pgn(moves, tags))[0];
