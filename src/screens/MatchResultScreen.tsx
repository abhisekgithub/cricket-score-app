import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import {
  getMatch,
  getInnings,
  getTeams,
  getPlayers,
  setManOfTheMatch,
  updateMatchStatus,
  Match,
  Innings,
  Team,
  Player,
} from '../db/database';

interface MatchResultScreenProps {
  navigation: any;
  route: any;
}

export default function MatchResultScreen({ navigation, route }: MatchResultScreenProps) {
  const { matchId } = route.params;
  const [match, setMatch] = useState<Match | null>(null);
  const [teamA, setTeamA] = useState<Team | null>(null);
  const [teamB, setTeamB] = useState<Team | null>(null);
  const [innings1, setInnings1] = useState<Innings | null>(null);
  const [innings2, setInnings2] = useState<Innings | null>(null);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [manOfMatchModalVisible, setManOfMatchModalVisible] = useState(false);

  useEffect(() => {
    loadMatchData();
  }, [matchId]);

  const loadMatchData = async () => {
    try {
      const matchData = await getMatch(matchId);
      if (!matchData) return;

      setMatch(matchData);

      // Load teams
      const teams = await getTeams(matchData.tournamentId);
      const teamAData = teams.find((t) => t.id === matchData.teamAId);
      const teamBData = teams.find((t) => t.id === matchData.teamBId);
      setTeamA(teamAData || null);
      setTeamB(teamBData || null);

      // Load innings
      const inningsList = await getInnings(matchId);
      const firstInnings = inningsList.find((i) => i.inningsNumber === 1);
      const secondInnings = inningsList.find((i) => i.inningsNumber === 2);
      setInnings1(firstInnings || null);
      setInnings2(secondInnings || null);

      // Load all players from both teams
      if (teamAData && teamBData) {
        const [playersA, playersB] = await Promise.all([
          getPlayers(teamAData.id),
          getPlayers(teamBData.id),
        ]);
        setAllPlayers([...playersA, ...playersB]);
      }

      // If match is not completed, mark it as completed
      if (matchData.status !== 'completed') {
        await updateMatchStatus(matchId, 'completed');
      }
    } catch (error) {
      console.error('Error loading match data:', error);
      Alert.alert('Error', 'Failed to load match result');
    }
  };

  const handleSetManOfTheMatch = async (playerId: string) => {
    if (!match) return;

    try {
      await setManOfTheMatch(match.id, playerId);
      setManOfMatchModalVisible(false);
      loadMatchData();
      Alert.alert('Success', 'Man of the Match selected');
    } catch (error) {
      console.error('Error setting man of the match:', error);
      Alert.alert('Error', 'Failed to set Man of the Match');
    }
  };

  const getWinner = () => {
    if (!innings1 || !innings2) return null;

    const team1Runs = innings1.totalRuns;
    const team2Runs = innings2.totalRuns;
    const team1Wickets = innings1.wickets;
    const team2Wickets = innings2.wickets;

    if (team2Runs > team1Runs) {
      return {
        team: teamB,
        runs: team2Runs - team1Runs,
        wickets: 10 - team2Wickets,
      };
    } else if (team1Runs > team2Runs) {
      return {
        team: teamA,
        runs: team1Runs - team2Runs,
        wickets: 10 - team1Wickets,
      };
    } else {
      return { team: null, runs: 0, wickets: 0 }; // Tie
    }
  };

  const winner = getWinner();
  const manOfMatchPlayer = allPlayers.find((p) => p.id === match?.manOfTheMatchId);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Match Result</Text>

      {match && (
        <View style={styles.matchInfo}>
          <Text style={styles.matchTitle}>
            {teamA?.name} vs {teamB?.name}
          </Text>
          <Text style={styles.matchDetails}>{match.overs} overs match</Text>
        </View>
      )}

      {innings1 && innings2 && (
        <View style={styles.resultCard}>
          {winner && winner.team ? (
            <>
              <Text style={styles.winnerText}>Winner</Text>
              <Text style={styles.winnerName}>{winner.team.name}</Text>
              {winner.wickets < 10 ? (
                <Text style={styles.winMargin}>
                  Won by {winner.wickets} wicket{winner.wickets !== 1 ? 's' : ''}
                </Text>
              ) : (
                <Text style={styles.winMargin}>
                  Won by {winner.runs} run{winner.runs !== 1 ? 's' : ''}
                </Text>
              )}
            </>
          ) : (
            <Text style={styles.winnerText}>Match Tied</Text>
          )}
        </View>
      )}

      {innings1 && (
        <View style={styles.scoreCard}>
          <Text style={styles.inningsTitle}>First Innings - {teamA?.name}</Text>
          <View style={styles.scoreRow}>
            <Text style={styles.scoreText}>
              {innings1.totalRuns}/{innings1.wickets}
            </Text>
            <Text style={styles.oversText}>
              ({innings1.overs}.{innings1.balls} overs)
            </Text>
          </View>
          {innings1.extras > 0 && (
            <Text style={styles.extrasText}>Extras: {innings1.extras}</Text>
          )}
        </View>
      )}

      {innings2 && (
        <View style={styles.scoreCard}>
          <Text style={styles.inningsTitle}>Second Innings - {teamB?.name}</Text>
          <View style={styles.scoreRow}>
            <Text style={styles.scoreText}>
              {innings2.totalRuns}/{innings2.wickets}
            </Text>
            <Text style={styles.oversText}>
              ({innings2.overs}.{innings2.balls} overs)
            </Text>
          </View>
          {innings2.extras > 0 && (
            <Text style={styles.extrasText}>Extras: {innings2.extras}</Text>
          )}
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Man of the Match</Text>
          <TouchableOpacity
            style={styles.selectButton}
            onPress={() => setManOfMatchModalVisible(true)}
          >
            <Text style={styles.selectButtonText}>
              {manOfMatchPlayer ? 'Change' : 'Select'}
            </Text>
          </TouchableOpacity>
        </View>
        {manOfMatchPlayer ? (
          <Text style={styles.manOfMatchText}>{manOfMatchPlayer.name}</Text>
        ) : (
          <Text style={styles.noSelectionText}>Not selected</Text>
        )}
      </View>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backButtonText}>Back to Tournament</Text>
      </TouchableOpacity>

      {/* Man of the Match Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={manOfMatchModalVisible}
        onRequestClose={() => setManOfMatchModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Man of the Match</Text>
            <FlatList
              data={allPlayers}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.playerOption}
                  onPress={() => handleSetManOfTheMatch(item.id)}
                >
                  <Text style={styles.playerOptionText}>{item.name}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={() => setManOfMatchModalVisible(false)}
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
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  matchInfo: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    alignItems: 'center',
  },
  matchTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  matchDetails: {
    fontSize: 14,
    color: '#666',
  },
  resultCard: {
    backgroundColor: '#4CAF50',
    padding: 25,
    borderRadius: 10,
    marginBottom: 20,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  winnerText: {
    fontSize: 18,
    color: '#fff',
    marginBottom: 10,
  },
  winnerName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  winMargin: {
    fontSize: 18,
    color: '#fff',
  },
  scoreCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 8,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  inningsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 5,
  },
  scoreText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2196F3',
    marginRight: 10,
  },
  oversText: {
    fontSize: 18,
    color: '#666',
  },
  extrasText: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  section: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 8,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  selectButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
  },
  selectButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  manOfMatchText: {
    fontSize: 18,
    color: '#333',
    marginTop: 10,
  },
  noSelectionText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
    fontStyle: 'italic',
  },
  backButton: {
    backgroundColor: '#2196F3',
    padding: 18,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 40,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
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
  playerOptionText: {
    fontSize: 16,
    color: '#333',
  },
  modalButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },
  cancelButton: {
    backgroundColor: '#ccc',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

