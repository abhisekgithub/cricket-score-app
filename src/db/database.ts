import * as SQLite from 'expo-sqlite';

// Database instance - will be initialized in initDB
let db: SQLite.SQLiteDatabase | null = null;

// Get database instance (creates if not exists)
const getDB = (): SQLite.SQLiteDatabase => {
  if (!db) {
    db = SQLite.openDatabaseSync('cricket.db');
  }
  return db;
};

// Types
export interface Tournament {
  id: string;
  name: string;
  date?: Date | null;
  location?: string;
  createdAt: string;
}

export interface Team {
  id: string;
  tournamentId: string;
  name: string;
  createdAt: string;
}

export interface Player {
  id: string;
  teamId: string;
  name: string;
  createdAt: string;
}

export interface Match {
  id: string;
  tournamentId: string;
  teamAId: string;
  teamBId: string;
  overs: number;
  status: 'scheduled' | 'live' | 'completed';
  createdAt: string;
  manOfTheMatchId?: string;
  tossWinnerId?: string; // Team that won the toss
  tossChoice?: 'bat' | 'bowl'; // What the toss winner chose
}

export interface Innings {
  id: string;
  matchId: string;
  teamId: string;
  inningsNumber: number; // 1 or 2
  totalRuns: number;
  wickets: number;
  overs: number;
  balls: number;
  extras: number;
  status: 'not_started' | 'in_progress' | 'completed';
  createdAt: string;
}

export interface Ball {
  id: string;
  inningsId: string;
  overNumber: number; // 0-indexed over number
  ballNumber: number; // 1-6 (legal balls only)
  runs: number; // runs scored (0-6)
  isWide: boolean;
  isNoBall: boolean;
  isBye: boolean;
  isLegBye: boolean;
  isWicket: boolean;
  wicketType?: string; // 'bowled', 'caught', 'runout', etc.
  batsmanId?: string;
  bowlerId?: string;
  createdAt: string;
}

// Initialize database with all tables
export const initDB = async (): Promise<void> => {
  try {
    const database = getDB();
    
    // Enable foreign keys
    database.execSync('PRAGMA foreign_keys = ON');

    // Tournaments table
    database.execSync(
      'CREATE TABLE IF NOT EXISTS tournaments (id TEXT PRIMARY KEY, name TEXT NOT NULL, date TEXT, location TEXT, createdAt TEXT NOT NULL)'
    );
    console.log('Tournaments table created');

    // Teams table
    database.execSync(
      'CREATE TABLE IF NOT EXISTS teams (id TEXT PRIMARY KEY, tournamentId TEXT NOT NULL, name TEXT NOT NULL, createdAt TEXT NOT NULL, FOREIGN KEY (tournamentId) REFERENCES tournaments(id))'
    );
    console.log('Teams table created');

    // Players table
    database.execSync(
      'CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, teamId TEXT NOT NULL, name TEXT NOT NULL, createdAt TEXT NOT NULL, FOREIGN KEY (teamId) REFERENCES teams(id))'
    );
    console.log('Players table created');

    // Matches table
    database.execSync(
      'CREATE TABLE IF NOT EXISTS matches (id TEXT PRIMARY KEY, tournamentId TEXT NOT NULL, teamAId TEXT NOT NULL, teamBId TEXT NOT NULL, overs INTEGER NOT NULL, status TEXT NOT NULL, manOfTheMatchId TEXT, tossWinnerId TEXT, tossChoice TEXT, createdAt TEXT NOT NULL, FOREIGN KEY (tournamentId) REFERENCES tournaments(id), FOREIGN KEY (teamAId) REFERENCES teams(id), FOREIGN KEY (teamBId) REFERENCES teams(id), FOREIGN KEY (manOfTheMatchId) REFERENCES players(id), FOREIGN KEY (tossWinnerId) REFERENCES teams(id))'
    );
    console.log('Matches table created');

    // Innings table
    database.execSync(
      'CREATE TABLE IF NOT EXISTS innings (id TEXT PRIMARY KEY, matchId TEXT NOT NULL, teamId TEXT NOT NULL, inningsNumber INTEGER NOT NULL, totalRuns INTEGER DEFAULT 0, wickets INTEGER DEFAULT 0, overs INTEGER DEFAULT 0, balls INTEGER DEFAULT 0, extras INTEGER DEFAULT 0, status TEXT NOT NULL, createdAt TEXT NOT NULL, FOREIGN KEY (matchId) REFERENCES matches(id), FOREIGN KEY (teamId) REFERENCES teams(id))'
    );
    console.log('Innings table created');

    // Balls table (each delivery)
    database.execSync(
      'CREATE TABLE IF NOT EXISTS balls (id TEXT PRIMARY KEY, inningsId TEXT NOT NULL, overNumber INTEGER NOT NULL, ballNumber INTEGER NOT NULL, runs INTEGER DEFAULT 0, isWide INTEGER DEFAULT 0, isNoBall INTEGER DEFAULT 0, isBye INTEGER DEFAULT 0, isLegBye INTEGER DEFAULT 0, isWicket INTEGER DEFAULT 0, wicketType TEXT, batsmanId TEXT, bowlerId TEXT, createdAt TEXT NOT NULL, FOREIGN KEY (inningsId) REFERENCES innings(id), FOREIGN KEY (batsmanId) REFERENCES players(id), FOREIGN KEY (bowlerId) REFERENCES players(id))'
    );
    console.log('Balls table created');

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
};

// Tournament operations
export const createTournament = async (
  name: string,
  date?: Date | null,
  location?: string
): Promise<string> => {
  try {
    const database = getDB();
    const id = `tournament_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const createdAt = new Date().toISOString();
    const dateString = date ? date.toISOString() : null;

    database.runSync(
      'INSERT INTO tournaments (id, name, date, location, createdAt) VALUES (?, ?, ?, ?, ?)',
      [id, name, dateString, location || null, createdAt]
    );

    return id;
  } catch (error) {
    console.error('Error creating tournament:', error);
    throw error;
  }
};

export const getTournaments = (): Promise<Tournament[]> => {
  try {
    const database = getDB();
    const rows = database.getAllSync<any>(
      'SELECT * FROM tournaments ORDER BY createdAt DESC'
    );
    
    // Convert date strings to Date objects
    const tournaments: Tournament[] = rows.map((row) => ({
      ...row,
      date: row.date ? new Date(row.date) : null,
    }));
    
    return Promise.resolve(tournaments);
  } catch (error) {
    console.error('Error getting tournaments:', error);
    return Promise.reject(error);
  }
};

// Team operations
export const createTeam = async (tournamentId: string, name: string): Promise<string> => {
  try {
    const database = getDB();
    const id = `team_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const createdAt = new Date().toISOString();

    database.runSync(
      'INSERT INTO teams (id, tournamentId, name, createdAt) VALUES (?, ?, ?, ?)',
      [id, tournamentId, name, createdAt]
    );

    return id;
  } catch (error) {
    console.error('Error creating team:', error);
    throw error;
  }
};

export const getTeams = (tournamentId: string): Promise<Team[]> => {
  try {
    if (!tournamentId) {
      return Promise.resolve([]);
    }
    const database = getDB();
    const rows = database.getAllSync<Team>(
      'SELECT * FROM teams WHERE tournamentId = ? ORDER BY name',
      [tournamentId]
    );
    return Promise.resolve(rows);
  } catch (error) {
    console.error('Error getting teams:', error);
    return Promise.resolve([]); // Return empty array instead of rejecting to prevent crashes
  }
};

export const updateTeam = async (teamId: string, name: string): Promise<void> => {
  try {
    const database = getDB();
    database.runSync('UPDATE teams SET name = ? WHERE id = ?', [name, teamId]);
  } catch (error) {
    console.error('Error updating team:', error);
    throw error;
  }
};

export const deleteTeam = async (teamId: string): Promise<void> => {
  try {
    const database = getDB();
    // Delete all players in the team first (due to foreign key constraint)
    database.runSync('DELETE FROM players WHERE teamId = ?', [teamId]);
    // Then delete the team
    database.runSync('DELETE FROM teams WHERE id = ?', [teamId]);
  } catch (error) {
    console.error('Error deleting team:', error);
    throw error;
  }
};

// Player operations
export const createPlayer = async (teamId: string, name: string): Promise<string> => {
  try {
    const database = getDB();
    const id = `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const createdAt = new Date().toISOString();

    database.runSync(
      'INSERT INTO players (id, teamId, name, createdAt) VALUES (?, ?, ?, ?)',
      [id, teamId, name, createdAt]
    );

    return id;
  } catch (error) {
    console.error('Error creating player:', error);
    throw error;
  }
};

export const getPlayers = (teamId: string): Promise<Player[]> => {
  try {
    if (!teamId) {
      return Promise.resolve([]);
    }
    const database = getDB();
    const rows = database.getAllSync<Player>(
      'SELECT * FROM players WHERE teamId = ? ORDER BY name',
      [teamId]
    );
    return Promise.resolve(rows);
  } catch (error) {
    console.error('Error getting players:', error);
    return Promise.resolve([]); // Return empty array instead of rejecting to prevent crashes
  }
};

export const updatePlayer = async (playerId: string, name: string): Promise<void> => {
  try {
    const database = getDB();
    database.runSync('UPDATE players SET name = ? WHERE id = ?', [name, playerId]);
  } catch (error) {
    console.error('Error updating player:', error);
    throw error;
  }
};

export const deletePlayer = async (playerId: string): Promise<void> => {
  try {
    const database = getDB();
    database.runSync('DELETE FROM players WHERE id = ?', [playerId]);
  } catch (error) {
    console.error('Error deleting player:', error);
    throw error;
  }
};

// Match operations
export const createMatch = async (
  tournamentId: string,
  teamAId: string,
  teamBId: string,
  overs: number
): Promise<string> => {
  try {
    const database = getDB();
    const id = `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const createdAt = new Date().toISOString();

    database.runSync(
      'INSERT INTO matches (id, tournamentId, teamAId, teamBId, overs, status, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, tournamentId, teamAId, teamBId, overs, 'scheduled', createdAt]
    );

    return id;
  } catch (error) {
    console.error('Error creating match:', error);
    throw error;
  }
};

export const getMatches = (tournamentId: string): Promise<Match[]> => {
  try {
    const database = getDB();
    const rows = database.getAllSync<Match>(
      'SELECT * FROM matches WHERE tournamentId = ? ORDER BY createdAt DESC',
      [tournamentId]
    );
    return Promise.resolve(rows);
  } catch (error) {
    console.error('Error getting matches:', error);
    return Promise.reject(error);
  }
};

export const getMatch = (matchId: string): Promise<Match | null> => {
  try {
    const database = getDB();
    const rows = database.getAllSync<Match>(
      'SELECT * FROM matches WHERE id = ?',
      [matchId]
    );
    return Promise.resolve(rows.length > 0 ? rows[0] : null);
  } catch (error) {
    console.error('Error getting match:', error);
    return Promise.reject(error);
  }
};

export const updateMatchStatus = async (
  matchId: string,
  status: Match['status']
): Promise<void> => {
  try {
    const database = getDB();
    database.runSync('UPDATE matches SET status = ? WHERE id = ?', [status, matchId]);
  } catch (error) {
    console.error('Error updating match status:', error);
    throw error;
  }
};

export const setManOfTheMatch = async (matchId: string, playerId: string): Promise<void> => {
  try {
    const database = getDB();
    database.runSync('UPDATE matches SET manOfTheMatchId = ? WHERE id = ?', [playerId, matchId]);
  } catch (error) {
    console.error('Error setting man of the match:', error);
    throw error;
  }
};

export const setTossInfo = async (
  matchId: string,
  tossWinnerId: string,
  tossChoice: 'bat' | 'bowl'
): Promise<void> => {
  try {
    const database = getDB();
    database.runSync('UPDATE matches SET tossWinnerId = ?, tossChoice = ? WHERE id = ?', [
      tossWinnerId,
      tossChoice,
      matchId,
    ]);
  } catch (error) {
    console.error('Error setting toss info:', error);
    throw error;
  }
};

// Player statistics interface
export interface PlayerStats {
  playerId: string;
  playerName: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
}

// Bowler statistics interface
export interface BowlerStats {
  bowlerId: string;
  bowlerName: string;
  runs: number;
  wickets: number;
  overs: number;
  balls: number;
  economy: number;
}

// Get player statistics for an innings
export const getPlayerStats = (inningsId: string): Promise<PlayerStats[]> => {
  try {
    const database = getDB();
    const rows = database.getAllSync<{
      batsmanId: string;
      playerName: string | null;
      runs: number | null;
      balls: number | null;
      fours: number | null;
      sixes: number | null;
    }>(
      `SELECT 
        b.batsmanId,
        p.name as playerName,
        COALESCE(SUM(CASE WHEN b.isWide = 0 AND b.isNoBall = 0 AND b.isBye = 0 AND b.isLegBye = 0 THEN b.runs ELSE 0 END), 0) as runs,
        COALESCE(SUM(CASE WHEN b.isWide = 0 AND b.isNoBall = 0 AND b.isBye = 0 AND b.isLegBye = 0 THEN 1 ELSE 0 END), 0) as balls,
        COALESCE(SUM(CASE WHEN b.runs = 4 AND b.isWide = 0 AND b.isNoBall = 0 AND b.isBye = 0 AND b.isLegBye = 0 THEN 1 ELSE 0 END), 0) as fours,
        COALESCE(SUM(CASE WHEN b.runs = 6 AND b.isWide = 0 AND b.isNoBall = 0 AND b.isBye = 0 AND b.isLegBye = 0 THEN 1 ELSE 0 END), 0) as sixes
      FROM balls b
      LEFT JOIN players p ON b.batsmanId = p.id
      WHERE b.inningsId = ? AND b.batsmanId IS NOT NULL
      GROUP BY b.batsmanId, p.name
      ORDER BY runs DESC`,
      [inningsId]
    );

    const stats: PlayerStats[] = rows.map((row) => {
      const runs = row.runs ?? 0;
      const balls = row.balls ?? 0;
      return {
        playerId: row.batsmanId,
        playerName: row.playerName || 'Unknown',
        runs,
        balls,
        fours: row.fours ?? 0,
        sixes: row.sixes ?? 0,
        strikeRate: balls > 0 ? (runs / balls) * 100 : 0,
      };
    });

    return Promise.resolve(stats);
  } catch (error) {
    console.error('Error getting player stats:', error);
    return Promise.reject(error);
  }
};

// Get bowler statistics for an innings
export const getBowlerStats = (inningsId: string): Promise<BowlerStats[]> => {
  try {
    const database = getDB();
    const rows = database.getAllSync<{
      bowlerId: string;
      bowlerName: string | null;
      runs: number | null;
      wickets: number | null;
      legalBalls: number | null;
    }>(
      `SELECT 
        b.bowlerId,
        p.name as bowlerName,
        COALESCE(SUM(CASE WHEN b.isWide = 1 OR b.isNoBall = 1 THEN b.runs + 1 ELSE b.runs END), 0) as runs,
        COALESCE(SUM(CASE WHEN b.isWicket = 1 THEN 1 ELSE 0 END), 0) as wickets,
        COALESCE(SUM(CASE WHEN b.isWide = 0 AND b.isNoBall = 0 THEN 1 ELSE 0 END), 0) as legalBalls
      FROM balls b
      LEFT JOIN players p ON b.bowlerId = p.id
      WHERE b.inningsId = ? AND b.bowlerId IS NOT NULL
      GROUP BY b.bowlerId, p.name
      ORDER BY wickets DESC, runs ASC`,
      [inningsId]
    );

    const stats: BowlerStats[] = rows.map((row) => {
      const legalBalls = row.legalBalls ?? 0;
      const runs = row.runs ?? 0;
      const overs = Math.floor(legalBalls / 6);
      const balls = legalBalls % 6;
      const totalBalls = overs * 6 + balls;

      return {
        bowlerId: row.bowlerId,
        bowlerName: row.bowlerName || 'Unknown',
        runs,
        wickets: row.wickets ?? 0,
        overs,
        balls,
        economy: totalBalls > 0 ? (runs / totalBalls) * 6 : 0,
      };
    });

    return Promise.resolve(stats);
  } catch (error) {
    console.error('Error getting bowler stats:', error);
    return Promise.reject(error);
  }
};

// Innings operations
export const createInnings = async (
  matchId: string,
  teamId: string,
  inningsNumber: number
): Promise<string> => {
  try {
    const database = getDB();
    const id = `innings_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const createdAt = new Date().toISOString();

    database.runSync(
      'INSERT INTO innings (id, matchId, teamId, inningsNumber, status, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
      [id, matchId, teamId, inningsNumber, 'not_started', createdAt]
    );

    return id;
  } catch (error) {
    console.error('Error creating innings:', error);
    throw error;
  }
};

export const getInnings = (matchId: string): Promise<Innings[]> => {
  try {
    const database = getDB();
    const rows = database.getAllSync<Innings>(
      'SELECT * FROM innings WHERE matchId = ? ORDER BY inningsNumber',
      [matchId]
    );
    return Promise.resolve(rows);
  } catch (error) {
    console.error('Error getting innings:', error);
    return Promise.reject(error);
  }
};

export const getCurrentInnings = (matchId: string): Promise<Innings | null> => {
  try {
    const database = getDB();
    const rows = database.getAllSync<Innings>(
      'SELECT * FROM innings WHERE matchId = ? AND status = ? ORDER BY inningsNumber DESC LIMIT 1',
      [matchId, 'in_progress']
    );
    return Promise.resolve(rows.length > 0 ? rows[0] : null);
  } catch (error) {
    console.error('Error getting current innings:', error);
    return Promise.reject(error);
  }
};

export const updateInningsStatus = async (
  inningsId: string,
  status: Innings['status']
): Promise<void> => {
  try {
    const database = getDB();
    database.runSync('UPDATE innings SET status = ? WHERE id = ?', [status, inningsId]);
  } catch (error) {
    console.error('Error updating innings status:', error);
    throw error;
  }
};

// Ball operations
export const addBall = async (ball: Omit<Ball, 'id' | 'createdAt'>): Promise<string> => {
  try {
    const database = getDB();
    const id = `ball_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const createdAt = new Date().toISOString();

    database.runSync(
      `INSERT INTO balls (
        id, inningsId, overNumber, ballNumber, runs, isWide, isNoBall,
        isBye, isLegBye, isWicket, wicketType, batsmanId, bowlerId, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        ball.inningsId,
        ball.overNumber,
        ball.ballNumber,
        ball.runs,
        ball.isWide ? 1 : 0,
        ball.isNoBall ? 1 : 0,
        ball.isBye ? 1 : 0,
        ball.isLegBye ? 1 : 0,
        ball.isWicket ? 1 : 0,
        ball.wicketType || null,
        ball.batsmanId || null,
        ball.bowlerId || null,
        createdAt,
      ]
    );

    // Update innings stats
    recalculateInningsStats(ball.inningsId);
    return id;
  } catch (error) {
    console.error('Error adding ball:', error);
    throw error;
  }
};

export const getBalls = (inningsId: string): Promise<Ball[]> => {
  try {
    const database = getDB();
    const rows = database.getAllSync<any>(
      'SELECT * FROM balls WHERE inningsId = ? ORDER BY overNumber, ballNumber',
      [inningsId]
    );

    // Convert integer flags to boolean
    const balls: Ball[] = rows.map((ball) => ({
      ...ball,
      isWide: ball.isWide === 1,
      isNoBall: ball.isNoBall === 1,
      isBye: ball.isBye === 1,
      isLegBye: ball.isLegBye === 1,
      isWicket: ball.isWicket === 1,
    }));

    return Promise.resolve(balls);
  } catch (error) {
    console.error('Error getting balls:', error);
    return Promise.reject(error);
  }
};

export const deleteLastBall = async (inningsId: string): Promise<void> => {
  try {
    const database = getDB();
    // Get the last ball ID
    const lastBallRows = database.getAllSync<{ id: string }>(
      'SELECT id FROM balls WHERE inningsId = ? ORDER BY createdAt DESC LIMIT 1',
      [inningsId]
    );

    if (lastBallRows.length > 0) {
      database.runSync('DELETE FROM balls WHERE id = ?', [lastBallRows[0].id]);
      recalculateInningsStats(inningsId);
    }
  } catch (error) {
    console.error('Error deleting last ball:', error);
    throw error;
  }
};

// Recalculate innings statistics from balls
const recalculateInningsStats = (inningsId: string): void => {
  try {
    const database = getDB();
    const statsRows = database.getAllSync<{
      totalRuns: number | null;
      wickets: number | null;
      legalBalls: number | null;
      extras: number | null;
    }>(
      `SELECT 
        COALESCE(SUM(runs + CASE WHEN isWide = 1 OR isNoBall = 1 THEN 1 ELSE 0 END), 0) as totalRuns,
        COALESCE(SUM(CASE WHEN isWicket = 1 THEN 1 ELSE 0 END), 0) as wickets,
        COALESCE(SUM(CASE WHEN isWide = 1 OR isNoBall = 1 THEN 0 ELSE 1 END), 0) as legalBalls,
        COALESCE(SUM(CASE WHEN isWide = 1 OR isNoBall = 1 THEN 1 ELSE 0 END), 0) as extras
      FROM balls WHERE inningsId = ?`,
      [inningsId]
    );

    if (statsRows.length > 0) {
      const stats = statsRows[0];
      const totalRuns = stats.totalRuns ?? 0;
      const wickets = stats.wickets ?? 0;
      const legalBalls = stats.legalBalls ?? 0;
      const extras = stats.extras ?? 0;
      const overs = Math.floor(legalBalls / 6);
      const balls = legalBalls % 6;

      database.runSync(
        'UPDATE innings SET totalRuns = ?, wickets = ?, overs = ?, balls = ?, extras = ? WHERE id = ?',
        [totalRuns, wickets, overs, balls, extras, inningsId]
      );
    } else {
      // No balls yet, reset to defaults
      database.runSync(
        'UPDATE innings SET totalRuns = ?, wickets = ?, overs = ?, balls = ?, extras = ? WHERE id = ?',
        [0, 0, 0, 0, 0, inningsId]
      );
    }
  } catch (error) {
    console.error('Error recalculating innings stats:', error);
  }
};
