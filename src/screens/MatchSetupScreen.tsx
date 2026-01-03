import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  TextInput,
} from 'react-native';
import {
  getTeams,
  createMatch,
  getMatches,
  updateMatchStatus,
  createInnings,
  setTossInfo,
  Team,
  Match,
} from '../db/database';

interface MatchSetupScreenProps {
  navigation: any;
  route: any;
}

export default function MatchSetupScreen({ navigation, route }: MatchSetupScreenProps) {
  const { tournamentId, tournamentName, matchId } = route.params;
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamA, setSelectedTeamA] = useState<Team | null>(null);
  const [selectedTeamB, setSelectedTeamB] = useState<Team | null>(null);
  const [overs, setOvers] = useState('20');
  const [existingMatch, setExistingMatch] = useState<Match | null>(null);
  const [tossWinner, setTossWinner] = useState<Team | null>(null);
  const [tossChoice, setTossChoice] = useState<'bat' | 'bowl' | null>(null);

  useEffect(() => {
    loadTeams();
    if (matchId) {
      loadMatch();
    }
  }, [tournamentId, matchId]);

  const loadTeams = async () => {
    try {
      const data = await getTeams(tournamentId);
      setTeams(data);
    } catch (error) {
      console.error('Error loading teams:', error);
      Alert.alert('Error', 'Failed to load teams');
    }
  };

  const loadMatch = async () => {
    try {
      const matches = await getMatches(tournamentId);
      const match = matches.find((m) => m.id === matchId);
      if (match) {
        setExistingMatch(match);
        setOvers(match.overs.toString());
        // Load team details
        const allTeams = await getTeams(tournamentId);
        const teamA = allTeams.find((t) => t.id === match.teamAId);
        const teamB = allTeams.find((t) => t.id === match.teamBId);
        if (teamA) setSelectedTeamA(teamA);
        if (teamB) setSelectedTeamB(teamB);
      }
    } catch (error) {
      console.error('Error loading match:', error);
    }
  };

  const handleStartMatch = async () => {
    if (!selectedTeamA || !selectedTeamB) {
      Alert.alert('Error', 'Please select both teams');
      return;
    }

    if (selectedTeamA.id === selectedTeamB.id) {
      Alert.alert('Error', 'Please select two different teams');
      return;
    }

    const oversNum = parseInt(overs);
    if (isNaN(oversNum) || oversNum <= 0) {
      Alert.alert('Error', 'Please enter a valid number of overs');
      return;
    }

    try {
      let matchIdToUse = matchId;
      
      if (!matchIdToUse) {
        // Create new match
        matchIdToUse = await createMatch(
          tournamentId,
          selectedTeamA.id,
          selectedTeamB.id,
          oversNum
        );
      }

      // Record toss if provided
      if (tossWinner && tossChoice) {
        await setTossInfo(matchIdToUse, tossWinner.id, tossChoice);
      }

      // Determine batting team based on toss or default to Team A
      let battingTeamId = selectedTeamA.id;
      if (tossWinner && tossChoice) {
        battingTeamId = tossChoice === 'bat' ? tossWinner.id : (tossWinner.id === selectedTeamA.id ? selectedTeamB.id : selectedTeamA.id);
      }

      // Create first innings
      await createInnings(matchIdToUse, battingTeamId, 1);
      
      // Update match status to live
      await updateMatchStatus(matchIdToUse, 'live');

      Alert.alert('Success', 'Match started!', [
        {
          text: 'OK',
          onPress: () => navigation.navigate('MatchScoring', { 
            matchId: matchIdToUse,
            tournamentId: tournamentId 
          }),
        },
      ]);
    } catch (error) {
      console.error('Error starting match:', error);
      Alert.alert('Error', 'Failed to start match');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Match Setup</Text>
      <Text style={styles.subtitle}>{tournamentName}</Text>

      <View style={styles.section}>
        <Text style={styles.label}>Select Team A</Text>
        <View style={styles.teamGrid}>
          {teams.map((team) => (
            <TouchableOpacity
              key={team.id}
              style={[
                styles.teamButton,
                selectedTeamA?.id === team.id && styles.selectedTeamButton,
              ]}
              onPress={() => setSelectedTeamA(team)}
            >
              <Text
                style={[
                  styles.teamButtonText,
                  selectedTeamA?.id === team.id && styles.selectedTeamButtonText,
                ]}
              >
                {team.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Select Team B</Text>
        <View style={styles.teamGrid}>
          {teams.map((team) => (
            <TouchableOpacity
              key={team.id}
              style={[
                styles.teamButton,
                selectedTeamB?.id === team.id && styles.selectedTeamButton,
              ]}
              onPress={() => setSelectedTeamB(team)}
            >
              <Text
                style={[
                  styles.teamButtonText,
                  selectedTeamB?.id === team.id && styles.selectedTeamButtonText,
                ]}
              >
                {team.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Number of Overs</Text>
        <TextInput
          style={styles.input}
          value={overs}
          onChangeText={setOvers}
          keyboardType="numeric"
          placeholder="20"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Toss (Optional)</Text>
        <Text style={styles.subLabel}>Who won the toss?</Text>
        <View style={styles.teamGrid}>
          {teams.map((team) => (
            <TouchableOpacity
              key={team.id}
              style={[
                styles.teamButton,
                tossWinner?.id === team.id && styles.selectedTeamButton,
              ]}
              onPress={() => setTossWinner(team)}
            >
              <Text
                style={[
                  styles.teamButtonText,
                  tossWinner?.id === team.id && styles.selectedTeamButtonText,
                ]}
              >
                {team.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {tossWinner && (
          <>
            <Text style={styles.subLabel}>What did {tossWinner.name} choose?</Text>
            <View style={styles.choiceButtons}>
              <TouchableOpacity
                style={[
                  styles.choiceButton,
                  tossChoice === 'bat' && styles.selectedChoiceButton,
                ]}
                onPress={() => setTossChoice('bat')}
              >
                <Text
                  style={[
                    styles.choiceButtonText,
                    tossChoice === 'bat' && styles.selectedChoiceButtonText,
                  ]}
                >
                  Batting
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.choiceButton,
                  tossChoice === 'bowl' && styles.selectedChoiceButton,
                ]}
                onPress={() => setTossChoice('bowl')}
              >
                <Text
                  style={[
                    styles.choiceButtonText,
                    tossChoice === 'bowl' && styles.selectedChoiceButtonText,
                  ]}
                >
                  Bowling
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      <TouchableOpacity
        style={[
          styles.startButton,
          (!selectedTeamA || !selectedTeamB) && styles.startButtonDisabled,
        ]}
        onPress={handleStartMatch}
        disabled={!selectedTeamA || !selectedTeamB}
      >
        <Text style={styles.startButtonText}>
          {existingMatch ? 'Update & Start Match' : 'Start Match'}
        </Text>
      </TouchableOpacity>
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
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },
  section: {
    marginBottom: 25,
  },
  label: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  teamGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  teamButton: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
    marginRight: 10,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  selectedTeamButton: {
    backgroundColor: '#2196F3',
  },
  teamButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  selectedTeamButtonText: {
    color: '#fff',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 15,
    borderRadius: 8,
    fontSize: 18,
  },
  subLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
    marginTop: 5,
  },
  choiceButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  choiceButton: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ddd',
  },
  selectedChoiceButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  choiceButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  selectedChoiceButtonText: {
    color: '#fff',
  },
  startButton: {
    backgroundColor: '#4CAF50',
    padding: 18,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  startButtonDisabled: {
    backgroundColor: '#ccc',
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

