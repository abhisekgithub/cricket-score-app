import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { getMatches, getTeams, Match, Team } from '../db/database';

interface TournamentDetailScreenProps {
  navigation: any;
  route: any;
}

export default function TournamentDetailScreen({ navigation, route }: TournamentDetailScreenProps) {
  const { tournamentId, tournamentName } = route.params;
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);

  useEffect(() => {
    loadData();
  }, [tournamentId]);

  const loadData = async () => {
    try {
      const [matchesData, teamsData] = await Promise.all([
        getMatches(tournamentId),
        getTeams(tournamentId),
      ]);
      setMatches(matchesData);
      setTeams(teamsData);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load tournament data');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return '#4CAF50';
      case 'live':
        return '#FF9800';
      default:
        return '#999';
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{tournamentName}</Text>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Teams ({teams.length})</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('TeamManagement', { tournamentId, tournamentName })}
          >
            <Text style={styles.addButtonText}>+ Add Team</Text>
          </TouchableOpacity>
        </View>
        {teams.length === 0 ? (
          <Text style={styles.emptyText}>No teams yet. Add teams to start creating matches.</Text>
        ) : (
          <FlatList
            data={teams}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.teamCard}>
                <Text style={styles.teamName}>{item.name}</Text>
              </View>
            )}
            horizontal
            showsHorizontalScrollIndicator={false}
          />
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Matches ({matches.length})</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => {
              if (teams.length < 2) {
                Alert.alert('Error', 'You need at least 2 teams to create a match');
                return;
              }
              navigation.navigate('MatchSetup', { tournamentId, tournamentName });
            }}
          >
            <Text style={styles.addButtonText}>+ New Match</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={matches}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.matchCard}
              onPress={() => {
                if (item.status === 'live' || item.status === 'completed') {
                  navigation.navigate('MatchScoring', { 
                    matchId: item.id,
                    tournamentId: tournamentId 
                  });
                } else {
                  navigation.navigate('MatchSetup', {
                    tournamentId,
                    tournamentName,
                    matchId: item.id,
                  });
                }
              }}
            >
              <View style={styles.matchHeader}>
                <Text style={styles.matchStatus} style={{ color: getStatusColor(item.status) }}>
                  {item.status.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.matchInfo}>{item.overs} overs match</Text>
              <View style={styles.matchFooter}>
                <Text style={styles.matchDate}>
                  {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No matches yet. Create a match to start scoring!</Text>
          }
        />
      </View>
    </View>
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
    marginBottom: 20,
    color: '#333',
  },
  section: {
    marginBottom: 25,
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
  addButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  teamCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginRight: 10,
    minWidth: 120,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  teamName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  matchCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  matchStatus: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  matchInfo: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  matchFooter: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  matchDate: {
    fontSize: 12,
    color: '#999',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    marginTop: 20,
    fontSize: 14,
  },
});

