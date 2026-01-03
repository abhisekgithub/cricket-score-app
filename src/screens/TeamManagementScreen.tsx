import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import {
  getTeams,
  createTeam,
  updateTeam,
  deleteTeam,
  getPlayers,
  createPlayer,
  updatePlayer,
  deletePlayer,
  Team,
  Player,
} from '../db/database';

interface TeamManagementScreenProps {
  navigation: any;
  route: any;
}

export default function TeamManagementScreen({ navigation, route }: TeamManagementScreenProps) {
  const { tournamentId, tournamentName } = route.params;
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [teamModalVisible, setTeamModalVisible] = useState(false);
  const [playerModalVisible, setPlayerModalVisible] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);

  useEffect(() => {
    loadTeams();
  }, [tournamentId]);

  useEffect(() => {
    if (selectedTeam) {
      loadPlayers(selectedTeam.id);
    }
  }, [selectedTeam]);

  const loadTeams = async () => {
    try {
      const data = await getTeams(tournamentId);
      setTeams(data);
      if (data.length > 0 && !selectedTeam) {
        setSelectedTeam(data[0]);
      }
    } catch (error) {
      console.error('Error loading teams:', error);
      Alert.alert('Error', 'Failed to load teams');
    }
  };

  const loadPlayers = async (teamId: string) => {
    try {
      const data = await getPlayers(teamId);
      setPlayers(data);
    } catch (error) {
      console.error('Error loading players:', error);
      Alert.alert('Error', 'Failed to load players');
    }
  };

  const handleCreateTeam = async () => {
    if (!teamName.trim()) {
      Alert.alert('Error', 'Please enter a team name');
      return;
    }

    try {
      if (editingTeam) {
        await updateTeam(editingTeam.id, teamName.trim());
        Alert.alert('Success', 'Team updated successfully');
      } else {
        await createTeam(tournamentId, teamName.trim());
        Alert.alert('Success', 'Team created successfully');
      }
      setTeamModalVisible(false);
      setTeamName('');
      setEditingTeam(null);
      loadTeams();
    } catch (error) {
      console.error('Error saving team:', error);
      Alert.alert('Error', editingTeam ? 'Failed to update team' : 'Failed to create team');
    }
  };

  const handleEditTeam = (team: Team) => {
    setEditingTeam(team);
    setTeamName(team.name);
    setTeamModalVisible(true);
  };

  const handleDeleteTeam = (team: Team) => {
    Alert.alert(
      'Delete Team',
      `Are you sure you want to delete "${team.name}"? This will also delete all players in this team.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTeam(team.id);
              if (selectedTeam?.id === team.id) {
                setSelectedTeam(null);
              }
              loadTeams();
              Alert.alert('Success', 'Team deleted successfully');
            } catch (error) {
              console.error('Error deleting team:', error);
              Alert.alert('Error', 'Failed to delete team');
            }
          },
        },
      ]
    );
  };

  const handleCreatePlayer = async () => {
    if (!playerName.trim()) {
      Alert.alert('Error', 'Please enter a player name');
      return;
    }

    if (!selectedTeam) {
      Alert.alert('Error', 'Please select a team first');
      return;
    }

    try {
      if (editingPlayer) {
        await updatePlayer(editingPlayer.id, playerName.trim());
        Alert.alert('Success', 'Player updated successfully');
      } else {
        await createPlayer(selectedTeam.id, playerName.trim());
        Alert.alert('Success', 'Player added successfully');
      }
      setPlayerModalVisible(false);
      setPlayerName('');
      setEditingPlayer(null);
      loadPlayers(selectedTeam.id);
    } catch (error) {
      console.error('Error saving player:', error);
      Alert.alert('Error', editingPlayer ? 'Failed to update player' : 'Failed to add player');
    }
  };

  const handleEditPlayer = (player: Player) => {
    setEditingPlayer(player);
    setPlayerName(player.name);
    setPlayerModalVisible(true);
  };

  const handleDeletePlayer = (player: Player) => {
    Alert.alert(
      'Delete Player',
      `Are you sure you want to delete "${player.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePlayer(player.id);
              if (selectedTeam) {
                loadPlayers(selectedTeam.id);
              }
              Alert.alert('Success', 'Player deleted successfully');
            } catch (error) {
              console.error('Error deleting player:', error);
              Alert.alert('Error', 'Failed to delete player');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Manage Teams & Players</Text>
      <Text style={styles.subtitle}>{tournamentName}</Text>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Teams</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setTeamModalVisible(true)}
          >
            <Text style={styles.addButtonText}>+ Add Team</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={teams}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.teamCardContainer}>
              <TouchableOpacity
                style={[
                  styles.teamCard,
                  selectedTeam?.id === item.id && styles.selectedTeamCard,
                ]}
                onPress={() => setSelectedTeam(item)}
              >
                <Text
                  style={[
                    styles.teamName,
                    selectedTeam?.id === item.id && styles.selectedTeamName,
                  ]}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
              <View style={styles.teamActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => handleEditTeam(item)}
                >
                  <Text style={styles.editButtonText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteTeam(item)}
                >
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          horizontal
          showsHorizontalScrollIndicator={false}
        />
      </View>

      {selectedTeam && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Players - {selectedTeam.name}</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setPlayerModalVisible(true)}
            >
              <Text style={styles.addButtonText}>+ Add Player</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={players}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.playerCard}>
                <Text style={styles.playerName}>{item.name}</Text>
                <View style={styles.playerActions}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => handleEditPlayer(item)}
                  >
                    <Text style={styles.editButtonText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeletePlayer(item)}
                  >
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No players yet. Add players to this team.</Text>
            }
          />
        </View>
      )}

      {/* Team Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={teamModalVisible}
        onRequestClose={() => setTeamModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingTeam ? 'Edit Team' : 'Add Team'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Team Name *"
              value={teamName}
              onChangeText={setTeamName}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setTeamModalVisible(false);
                  setTeamName('');
                  setEditingTeam(null);
                }}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.createModalButton]}
                onPress={handleCreateTeam}
              >
                <Text style={styles.modalButtonText}>
                  {editingTeam ? 'Update' : 'Add'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Player Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={playerModalVisible}
        onRequestClose={() => setPlayerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingPlayer ? 'Edit Player' : 'Add Player'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Player Name *"
              value={playerName}
              onChangeText={setPlayerName}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setPlayerModalVisible(false);
                  setPlayerName('');
                  setEditingPlayer(null);
                }}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.createModalButton]}
                onPress={handleCreatePlayer}
              >
                <Text style={styles.modalButtonText}>
                  {editingPlayer ? 'Update' : 'Add'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    marginBottom: 5,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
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
  teamCardContainer: {
    marginRight: 10,
    marginBottom: 10,
  },
  teamCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    minWidth: 120,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  selectedTeamCard: {
    backgroundColor: '#2196F3',
  },
  teamName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  selectedTeamName: {
    color: '#fff',
  },
  playerCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  playerName: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  teamActions: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 5,
  },
  playerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    backgroundColor: '#FF9800',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  deleteButton: {
    backgroundColor: '#F44336',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    marginTop: 20,
    fontSize: 14,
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
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#ccc',
  },
  createModalButton: {
    backgroundColor: '#4CAF50',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

