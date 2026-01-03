import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
  FlatList,
} from 'react-native';
import {
  getCurrentInnings,
  getInnings,
  getBalls,
  addBall,
  deleteLastBall,
  updateInningsStatus,
  createInnings,
  getMatch,
  getTeams,
  getPlayers,
  getPlayerStats,
  getBowlerStats,
  Innings,
  Ball,
  Match,
  Team,
  Player,
  PlayerStats,
  BowlerStats,
} from '../db/database';

interface MatchScoringScreenProps {
  navigation: any;
  route: any;
}

export default function MatchScoringScreen({ navigation, route }: MatchScoringScreenProps) {
  const { matchId } = route.params;
  const [match, setMatch] = useState<Match | null>(null);
  const [teamA, setTeamA] = useState<Team | null>(null);
  const [teamB, setTeamB] = useState<Team | null>(null);
  const [currentInnings, setCurrentInnings] = useState<Innings | null>(null);
  const [allInnings, setAllInnings] = useState<Innings[]>([]);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [target, setTarget] = useState<number | null>(null);
  const [battingTeamPlayers, setBattingTeamPlayers] = useState<Player[]>([]);
  const [bowlingTeamPlayers, setBowlingTeamPlayers] = useState<Player[]>([]);
  const [selectedBatsman, setSelectedBatsman] = useState<Player | null>(null);
  const [selectedBowler, setSelectedBowler] = useState<Player | null>(null);
  const [showBatsmanModal, setShowBatsmanModal] = useState(false);
  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [playerStats, setPlayerStats] = useState<PlayerStats[]>([]);
  const [bowlerStats, setBowlerStats] = useState<BowlerStats[]>([]);

  useEffect(() => {
    loadMatchData();
    const interval = setInterval(loadMatchData, 1000); // Refresh every second
    return () => clearInterval(interval);
  }, [matchId]);

  const loadMatchData = async () => {
    try {
      const matchData = await getMatch(matchId);
      if (!matchData) return;
      
      setMatch(matchData);
      
      const inningsList = await getInnings(matchId);

      // Load teams
      if (matchData.tournamentId) {
        const teams = await getTeams(matchData.tournamentId);
        const teamAData = teams.find((t) => t.id === matchData.teamAId);
        const teamBData = teams.find((t) => t.id === matchData.teamBId);
        setTeamA(teamAData || null);
        setTeamB(teamBData || null);
      }

      setAllInnings(inningsList);

      // Get current innings
      const current = await getCurrentInnings(matchId);
      setCurrentInnings(current);

      if (current) {
        const ballsData = await getBalls(current.id);
        setBalls(ballsData);

        // Load players for batting and bowling teams
        if (teamAData && teamBData) {
          const battingTeam = current.inningsNumber === 1 ? teamAData : teamBData;
          const bowlingTeam = current.inningsNumber === 1 ? teamBData : teamAData;

          try {
            const [battingPlayers, bowlingPlayers] = await Promise.all([
              getPlayers(battingTeam.id).catch(() => []),
              getPlayers(bowlingTeam.id).catch(() => []),
            ]);
            setBattingTeamPlayers(battingPlayers);
            setBowlingTeamPlayers(bowlingPlayers);
          } catch (error) {
            console.error('Error loading players:', error);
            setBattingTeamPlayers([]);
            setBowlingTeamPlayers([]);
          }
        }

        // Load statistics
        try {
          const [playerStatsData, bowlerStatsData] = await Promise.all([
            getPlayerStats(current.id).catch(() => []),
            getBowlerStats(current.id).catch(() => []),
          ]);
          setPlayerStats(playerStatsData);
          setBowlerStats(bowlerStatsData);
        } catch (error) {
          console.error('Error loading statistics:', error);
          setPlayerStats([]);
          setBowlerStats([]);
        }
      }

      // Calculate target (runs from first innings + 1)
      if (inningsList.length >= 1 && inningsList[0].status === 'completed') {
        setTarget(inningsList[0].totalRuns + 1);
      }
    } catch (error) {
      console.error('Error loading match data:', error);
    }
  };

  const handleRecordBall = async (
    runs: number,
    isWide: boolean = false,
    isNoBall: boolean = false,
    isBye: boolean = false,
    isLegBye: boolean = false,
    isWicket: boolean = false
  ) => {
    if (!currentInnings || !match) {
      Alert.alert('Error', 'Match data not loaded. Please wait...');
      return;
    }

    // Require batsman and bowler selection for regular runs and wickets (not extras)
    if ((runs >= 0 && runs <= 6 && !isWide && !isNoBall && !isBye && !isLegBye) || isWicket) {
      if (!selectedBatsman) {
        Alert.alert('Error', 'Please select a batsman first');
        setShowBatsmanModal(true);
        return;
      }
      if (!selectedBowler) {
        Alert.alert('Error', 'Please select a bowler first');
        setShowBowlerModal(true);
        return;
      }
    }

    // Check if innings is complete
    const totalLegalBalls = balls.filter((b) => !b.isWide && !b.isNoBall).length;
    const maxBalls = match.overs * 6;

    if (totalLegalBalls >= maxBalls && !isWide && !isNoBall) {
      Alert.alert('Innings Complete', 'All overs have been bowled');
      return;
    }

    // Calculate over and ball numbers
    const legalBalls = balls.filter((b) => !b.isWide && !b.isNoBall);
    const currentOver = Math.floor(legalBalls.length / 6);
    const currentBallInOver = (legalBalls.length % 6) + 1;

    // For wide/no-ball, don't increment ball number
    const ballNumber = isWide || isNoBall ? currentBallInOver : currentBallInOver;

    try {
      await addBall({
        inningsId: currentInnings.id,
        overNumber: currentOver,
        ballNumber: isWide || isNoBall ? currentBallInOver : currentBallInOver,
        runs: runs,
        isWide,
        isNoBall,
        isBye,
        isLegBye,
        isWicket,
        batsmanId: selectedBatsman?.id || null,
        bowlerId: selectedBowler?.id || null,
      });

      // Check if innings should end (10 wickets or all overs)
      await loadMatchData();
    } catch (error) {
      console.error('Error recording ball:', error);
      Alert.alert('Error', 'Failed to record ball');
    }
  };

  const handleUndo = async () => {
    if (!currentInnings) return;

    try {
      await deleteLastBall(currentInnings.id);
      await loadMatchData();
    } catch (error) {
      console.error('Error undoing ball:', error);
      Alert.alert('Error', 'Failed to undo last ball');
    }
  };

  const handleEndInnings = async () => {
    if (!currentInnings) return;

    Alert.alert(
      'End Innings',
      'Are you sure you want to end this innings?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Innings',
          onPress: async () => {
            try {
              await updateInningsStatus(currentInnings.id, 'completed');

              // If first innings, create second innings
              if (currentInnings.inningsNumber === 1 && match && teamB) {
                const secondInningsId = await createInnings(match.id, teamB.id, 2);
                await updateInningsStatus(secondInningsId, 'in_progress');
              }

              await loadMatchData();
            } catch (error) {
              console.error('Error ending innings:', error);
              Alert.alert('Error', 'Failed to end innings');
            }
          },
        },
      ]
    );
  };

  const getCurrentScore = () => {
    if (!currentInnings) return { runs: 0, wickets: 0, overs: 0, balls: 0, extras: 0 };
    return {
      runs: currentInnings.totalRuns,
      wickets: currentInnings.wickets,
      overs: currentInnings.overs,
      balls: currentInnings.balls,
      extras: currentInnings.extras,
    };
  };

  const getRunRate = () => {
    const score = getCurrentScore();
    const totalBalls = score.overs * 6 + score.balls;
    if (totalBalls === 0) return 0;
    return ((score.runs / totalBalls) * 6).toFixed(2);
  };

  const getRequiredRunRate = () => {
    if (!target || !currentInnings || currentInnings.inningsNumber !== 2 || !match) return null;
    const score = getCurrentScore();
    const remainingRuns = target - score.runs;
    const totalBalls = match.overs * 6;
    const ballsBowled = score.overs * 6 + score.balls;
    const remainingBalls = totalBalls - ballsBowled;
    if (remainingBalls <= 0) return null;
    return ((remainingRuns / remainingBalls) * 6).toFixed(2);
  };

  const getCurrentBattingTeam = () => {
    if (!currentInnings) return null;
    if (currentInnings.inningsNumber === 1) return teamA;
    return teamB;
  };

  const getCurrentBowlingTeam = () => {
    if (!currentInnings) return null;
    if (currentInnings.inningsNumber === 1) return teamB;
    return teamA;
  };

  const score = getCurrentScore();
  const battingTeam = getCurrentBattingTeam();
  const bowlingTeam = getCurrentBowlingTeam();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Live Scoring</Text>
        {match && (
          <Text style={styles.matchInfo}>
            {teamA?.name} vs {teamB?.name} • {match.overs} overs
          </Text>
        )}
      </View>

      {currentInnings && (
        <View style={styles.scoreCard}>
          <Text style={styles.inningsLabel}>
            {currentInnings.inningsNumber === 1 ? 'First' : 'Second'} Innings
          </Text>
          <Text style={styles.teamName}>{battingTeam?.name}</Text>

          <View style={styles.scoreRow}>
            <View style={styles.scoreItem}>
              <Text style={styles.scoreValue}>{score.runs}</Text>
              <Text style={styles.scoreLabel}>Runs</Text>
            </View>
            <View style={styles.scoreItem}>
              <Text style={styles.scoreValue}>{score.wickets}</Text>
              <Text style={styles.scoreLabel}>Wickets</Text>
            </View>
            <View style={styles.scoreItem}>
              <Text style={styles.scoreValue}>
                {score.overs}.{score.balls}
              </Text>
              <Text style={styles.scoreLabel}>Overs</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <Text style={styles.statText}>Run Rate: {getRunRate()}</Text>
            {score.extras > 0 && <Text style={styles.statText}>Extras: {score.extras}</Text>}
          </View>

          {currentInnings.inningsNumber === 2 && target && (
            <View style={styles.targetCard}>
              <Text style={styles.targetLabel}>Target: {target} runs</Text>
              <Text style={styles.targetLabel}>
                Need: {Math.max(0, target - score.runs)} runs from{' '}
                {match ? match.overs * 6 - (score.overs * 6 + score.balls) : 0} balls
              </Text>
              {getRequiredRunRate() && (
                <Text style={styles.targetLabel}>
                  Required RR: {getRequiredRunRate()}
                </Text>
              )}
            </View>
          )}
        </View>
      )}

      {currentInnings && (
        <View style={styles.playerSelectionSection}>
          <Text style={styles.sectionTitle}>Current Ball</Text>
          <View style={styles.ballInfo}>
            <Text style={styles.ballNumberText}>
              Over: {score.overs}.{score.balls} / Ball: {(() => {
                const legalBalls = balls.filter((b) => !b.isWide && !b.isNoBall).length;
                const currentOver = Math.floor(legalBalls / 6);
                const currentBall = (legalBalls % 6) + 1;
                const ballsLeft = 6 - (legalBalls % 6);
                return `${currentOver + 1}.${currentBall}`;
              })()}
            </Text>
            <Text style={styles.ballsLeftText}>
              Balls left in over: {(() => {
                try {
                  const legalBalls = balls.filter((b) => !b.isWide && !b.isNoBall).length;
                  const ballsInCurrentOver = legalBalls % 6;
                  const ballsLeft = 6 - ballsInCurrentOver;
                  return ballsLeft === 6 ? 6 : ballsLeft;
                } catch (error) {
                  return 6;
                }
              })()}
            </Text>
          </View>

          <View style={styles.selectionRow}>
            <TouchableOpacity
              style={[styles.selectionButton, !selectedBatsman && styles.selectionButtonWarning]}
              onPress={() => setShowBatsmanModal(true)}
            >
              <Text style={styles.selectionButtonLabel}>Batsman</Text>
              <Text style={styles.selectionButtonValue}>
                {selectedBatsman ? selectedBatsman.name : 'Select'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.selectionButton, !selectedBowler && styles.selectionButtonWarning]}
              onPress={() => setShowBowlerModal(true)}
            >
              <Text style={styles.selectionButtonLabel}>Bowler</Text>
              <Text style={styles.selectionButtonValue}>
                {selectedBowler ? selectedBowler.name : 'Select'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {currentInnings && playerStats.length > 0 && (
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Batting Statistics</Text>
          <View style={styles.statsTable}>
            <View style={styles.statsHeader}>
              <Text style={styles.statsHeaderText}>Player</Text>
              <Text style={styles.statsHeaderText}>Runs</Text>
              <Text style={styles.statsHeaderText}>Balls</Text>
              <Text style={styles.statsHeaderText}>4s</Text>
              <Text style={styles.statsHeaderText}>6s</Text>
              <Text style={styles.statsHeaderText}>SR</Text>
            </View>
            {playerStats.map((stat) => (
              <View key={stat.playerId} style={styles.statsRow}>
                <Text style={styles.statsCell} numberOfLines={1}>
                  {stat.playerName}
                </Text>
                <Text style={styles.statsCell}>{stat.runs}</Text>
                <Text style={styles.statsCell}>{stat.balls}</Text>
                <Text style={styles.statsCell}>{stat.fours}</Text>
                <Text style={styles.statsCell}>{stat.sixes}</Text>
                <Text style={styles.statsCell}>{stat.strikeRate.toFixed(1)}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {currentInnings && bowlerStats.length > 0 && (
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Bowling Statistics</Text>
          <View style={styles.statsTable}>
            <View style={styles.statsHeader}>
              <Text style={styles.statsHeaderText}>Bowler</Text>
              <Text style={styles.statsHeaderText}>Overs</Text>
              <Text style={styles.statsHeaderText}>Runs</Text>
              <Text style={styles.statsHeaderText}>Wkts</Text>
              <Text style={styles.statsHeaderText}>Econ</Text>
            </View>
            {bowlerStats.map((stat) => (
              <View key={stat.bowlerId} style={styles.statsRow}>
                <Text style={styles.statsCell} numberOfLines={1}>
                  {stat.bowlerName}
                </Text>
                <Text style={styles.statsCell}>
                  {stat.overs}.{stat.balls}
                </Text>
                <Text style={styles.statsCell}>{stat.runs}</Text>
                <Text style={styles.statsCell}>{stat.wickets}</Text>
                <Text style={styles.statsCell}>{stat.economy.toFixed(2)}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.scoringSection}>
        <Text style={styles.sectionTitle}>Record Ball</Text>

        <View style={styles.runsGrid}>
          {[0, 1, 2, 3, 4, 6].map((runs) => (
            <TouchableOpacity
              key={runs}
              style={styles.runButton}
              onPress={() => handleRecordBall(runs)}
            >
              <Text style={styles.runButtonText}>{runs}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.specialButtons}>
          <TouchableOpacity
            style={[styles.specialButton, styles.wideButton]}
            onPress={() => handleRecordBall(1, true)}
          >
            <Text style={styles.specialButtonText}>Wide</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.specialButton, styles.noBallButton]}
            onPress={() => handleRecordBall(1, false, true)}
          >
            <Text style={styles.specialButtonText}>No Ball</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.specialButton, styles.byeButton]}
            onPress={() => handleRecordBall(0, false, false, true)}
          >
            <Text style={styles.specialButtonText}>Bye</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.specialButton, styles.legByeButton]}
            onPress={() => handleRecordBall(0, false, false, false, true)}
          >
            <Text style={styles.specialButtonText}>Leg Bye</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.specialButton, styles.wicketButton]}
            onPress={() => handleRecordBall(0, false, false, false, false, true)}
          >
            <Text style={styles.specialButtonText}>Wicket</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.undoButton]}
            onPress={handleUndo}
          >
            <Text style={styles.actionButtonText}>Undo Last Ball</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.endInningsButton]}
            onPress={handleEndInnings}
          >
            <Text style={styles.actionButtonText}>End Innings</Text>
          </TouchableOpacity>
        </View>
      </View>

      {currentInnings && currentInnings.inningsNumber === 2 && 
       score.runs >= (target || 0) && (
        <TouchableOpacity
          style={styles.resultButton}
          onPress={() => {
            Alert.alert(
              'Match Complete',
              `${battingTeam?.name} won by ${10 - score.wickets} wickets!`,
              [
                {
                  text: 'View Result',
                  onPress: () => navigation.navigate('MatchResult', { matchId }),
                },
              ]
            );
          }}
        >
          <Text style={styles.resultButtonText}>Match Complete - View Result</Text>
        </TouchableOpacity>
      )}

      {/* Batsman Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showBatsmanModal}
        onRequestClose={() => setShowBatsmanModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Batsman</Text>
            {battingTeamPlayers.length === 0 ? (
              <Text style={styles.emptyModalText}>No players available. Please add players to the team.</Text>
            ) : (
              <FlatList
                data={battingTeamPlayers}
                keyExtractor={(item) => item.id}
                style={styles.modalFlatList}
                renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.playerOption,
                    selectedBatsman?.id === item.id && styles.selectedPlayerOption,
                  ]}
                  onPress={() => {
                    setSelectedBatsman(item);
                    setShowBatsmanModal(false);
                  }}
                >
                  <Text
                    style={[
                      styles.playerOptionText,
                      selectedBatsman?.id === item.id && styles.selectedPlayerOptionText,
                    ]}
                  >
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
              />
            )}
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelModalButton]}
              onPress={() => setShowBatsmanModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Bowler Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showBowlerModal}
        onRequestClose={() => setShowBowlerModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Bowler</Text>
            {bowlingTeamPlayers.length === 0 ? (
              <Text style={styles.emptyModalText}>No players available. Please add players to the team.</Text>
            ) : (
              <FlatList
                data={bowlingTeamPlayers}
                keyExtractor={(item) => item.id}
                style={styles.modalFlatList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.playerOption,
                      selectedBowler?.id === item.id && styles.selectedPlayerOption,
                    ]}
                    onPress={() => {
                      setSelectedBowler(item);
                      setShowBowlerModal(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.playerOptionText,
                        selectedBowler?.id === item.id && styles.selectedPlayerOptionText,
                      ]}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            )}
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelModalButton]}
              onPress={() => setShowBowlerModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  matchInfo: {
    fontSize: 14,
    color: '#666',
  },
  scoreCard: {
    backgroundColor: '#fff',
    margin: 20,
    padding: 20,
    borderRadius: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  inningsLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  teamName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  scoreItem: {
    alignItems: 'center',
  },
  scoreValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  scoreLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  statText: {
    fontSize: 14,
    color: '#666',
  },
  targetCard: {
    marginTop: 15,
    padding: 15,
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
  },
  targetLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976D2',
    marginBottom: 5,
  },
  scoringSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  runsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  runButton: {
    width: '30%',
    aspectRatio: 1,
    backgroundColor: '#2196F3',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  runButtonText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  specialButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  specialButton: {
    width: '48%',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  wideButton: {
    backgroundColor: '#FF9800',
  },
  noBallButton: {
    backgroundColor: '#F44336',
  },
  byeButton: {
    backgroundColor: '#9C27B0',
  },
  legByeButton: {
    backgroundColor: '#E91E63',
  },
  wicketButton: {
    backgroundColor: '#795548',
  },
  specialButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  actionButtons: {
    marginTop: 10,
  },
  actionButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  undoButton: {
    backgroundColor: '#FF5722',
  },
  endInningsButton: {
    backgroundColor: '#607D8B',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resultButton: {
    backgroundColor: '#4CAF50',
    padding: 20,
    margin: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  resultButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  playerSelectionSection: {
    backgroundColor: '#fff',
    margin: 20,
    padding: 15,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  ballInfo: {
    marginBottom: 15,
    alignItems: 'center',
  },
  ballNumberText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 5,
  },
  ballsLeftText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  selectionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  selectionButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ddd',
  },
  selectionButtonWarning: {
    borderColor: '#FF9800',
    backgroundColor: '#FFF3E0',
  },
  selectionButtonLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  selectionButtonValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  statsSection: {
    backgroundColor: '#fff',
    margin: 20,
    marginTop: 0,
    padding: 15,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statsTable: {
    marginTop: 10,
  },
  statsHeader: {
    flexDirection: 'row',
    backgroundColor: '#2196F3',
    padding: 10,
    borderRadius: 5,
    marginBottom: 5,
  },
  statsHeaderText: {
    flex: 1,
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statsCell: {
    flex: 1,
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    flex: 0,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  playerOption: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  selectedPlayerOption: {
    backgroundColor: '#E3F2FD',
  },
  playerOptionText: {
    fontSize: 16,
    color: '#333',
  },
  selectedPlayerOptionText: {
    color: '#2196F3',
    fontWeight: 'bold',
  },
  modalButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },
  cancelModalButton: {
    backgroundColor: '#ccc',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyModalText: {
    textAlign: 'center',
    color: '#999',
    padding: 20,
    fontSize: 14,
  },
  modalFlatList: {
    maxHeight: 300,
  },
});

