import { assertNotProduction, DEVELOPMENT_LEVELS } from './levels';

interface Cell {
  q: number;
  r: number;
}

interface FitData {
  figure: Cell[];
  pieces: { cells: Cell[] }[];
}

const fitLevels = DEVELOPMENT_LEVELS.filter((level) => level.gameId === 'hexa-fit');

describe('development levels', () => {
  // SPEC §2: the pieces of a Hexa Fit level cover exactly the area of its figure.
  it.each(fitLevels.map((level) => [level.number, level.data as FitData] as const))(
    'should_have_pieces_whose_total_area_equals_the_figure_when_hexa_fit_level_%d',
    (_number, data) => {
      // Arrange
      const figureArea = new Set(data.figure.map((c) => `${c.q},${c.r}`)).size;

      // Act
      const piecesArea = data.pieces.reduce((total, piece) => total + piece.cells.length, 0);

      // Assert
      expect(piecesArea).toBe(figureArea);
    },
  );

  it('should_refuse_to_run_when_node_env_is_production', () => {
    // Arrange
    const env = { NODE_ENV: 'production' };

    // Act
    const check = () => assertNotProduction(env);

    // Assert
    expect(check).toThrow('The level seed is for development only');
  });

  it.each([{}, { NODE_ENV: 'development' }])('should_allow_running_when_env_is_%j', (env) => {
    // Arrange
    const given = env;

    // Act
    const check = () => assertNotProduction(given);

    // Assert
    expect(check).not.toThrow();
  });
});
