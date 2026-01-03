import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { initDB } from './src/db/database';

// Import screens
import HomeScreen from './src/screens/HomeScreen';
import TournamentDetailScreen from './src/screens/TournamentDetailScreen';
import TeamManagementScreen from './src/screens/TeamManagementScreen';
import MatchSetupScreen from './src/screens/MatchSetupScreen';
import MatchScoringScreen from './src/screens/MatchScoringScreen';
import MatchResultScreen from './src/screens/MatchResultScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  const [dbInitialized, setDbInitialized] = React.useState(false);

  useEffect(() => {
    // Initialize database on app start
    const initializeDatabase = async () => {
      try {
        await initDB();
        setDbInitialized(true);
      } catch (error) {
        console.error('Failed to initialize database:', error);
        // Still set to true to allow app to continue (user can retry)
        setDbInitialized(true);
      }
    };
    initializeDatabase();
  }, []);

  return (
    <>
      <StatusBar style="auto" />
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: {
              backgroundColor: '#2196F3',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}
        >
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ title: 'Cricket Scorer' }}
          />
          <Stack.Screen
            name="TournamentDetail"
            component={TournamentDetailScreen}
            options={{ title: 'Tournament' }}
          />
          <Stack.Screen
            name="TeamManagement"
            component={TeamManagementScreen}
            options={{ title: 'Teams & Players' }}
          />
          <Stack.Screen
            name="MatchSetup"
            component={MatchSetupScreen}
            options={{ title: 'Match Setup' }}
          />
          <Stack.Screen
            name="MatchScoring"
            component={MatchScoringScreen}
            options={{ title: 'Live Scoring', headerBackVisible: false }}
          />
          <Stack.Screen
            name="MatchResult"
            component={MatchResultScreen}
            options={{ title: 'Match Result' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}
