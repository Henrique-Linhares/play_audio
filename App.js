import React, { useState, useEffect } from 'react';
import { TouchableOpacity, Text, View, StyleSheet, Alert } from 'react-native';
import { Audio } from 'expo-av';

export default function App() {
  const [sound, setSound] = useState(null);
  const [recording, setRecording] = useState(null);
  const [recordedSound, setRecordedSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  // Configura o modo de áudio global e carrega o som inicial
  useEffect(() => {
    async function setupAudio() {
      try {
        // Garante que o Expo AV está configurado para reproduzir áudio corretamente
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldRouteThroughEarpieceAndroid: false,
        });

        const { sound: playbackObject } = await Audio.Sound.createAsync(
          require('./assets/560446music.mp3')
        );
        
        // Monitora as mudanças de status do áudio nativo (atualiza o botão se o som acabar, por exemplo)
        playbackObject.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded) {
            setIsPlaying(status.isPlaying);
          }
        });

        setSound(playbackObject);
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível carregar o arquivo de áudio inicial.');
      }
    }

    setupAudio();

    // Limpeza estrita ao desmontar o componente
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
      if (recordedSound) {
        recordedSound.unloadAsync();
      }
    };
  }, []);

  // Play/Pause corrigido usando os métodos nativos diretos e confiando no listener do status
  async function togglePlaySound() {
  if (!sound) return;

  try {
    const status = await sound.getStatusAsync();
    
    if (status.isLoaded) {
      if (status.isPlaying) {
        // Se está tocando, apenas pausa
        await sound.pauseAsync();
      } else {
        // SE O SOM JÁ TERMINOU: volta o ponteiro para o início (0 milissegundos)
        if (status.positionMillis >= status.durationMillis) {
          await sound.setPositionAsync(0);
        }
        
        // Agora sim, toca com segurança do início ou de onde parou o pause
        await sound.playAsync();
      }
    }
  } catch (error) {
    console.log("Erro ao alternar o play/pause:", error);
  }
}

  // Ativa/desativa loop
  async function toggleLoop() {
    if (!sound) return;
    try {
      await sound.setIsLoopingAsync(!isLooping);
      setIsLooping(!isLooping);
    } catch (error) {
      console.log(error);
    }
  }

  // Descarrega o som do arquivo
  async function unloadSound() {
    if (!sound) return;
    try {
      await sound.stopAsync();
      await sound.unloadAsync();
      setSound(null);
      setIsPlaying(false);
    } catch (error) {
      console.log(error);
    }
  }

  // Inicia ou para a gravação
  async function toggleRecording() {
    if (isRecording) {
      try {
        await recording.stopAndUnloadAsync();
        const uri = recording.getURI();
        setRecording(null);
        setIsRecording(false);

        // Permite reproduzir áudio e desativa temporariamente o modo estrito de gravação
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

        const { sound: newSound } = await Audio.Sound.createAsync({ uri });
        setRecordedSound(newSound);
        Alert.alert('Gravação salva', 'Use o botão para reproduzir.');
      } catch (error) {
        console.log(error);
      }
    } else {
      try {
        const { granted } = await Audio.requestPermissionsAsync();
        if (!granted) {
          Alert.alert('Permissão negada', 'Habilite o microfone nas configurações.');
          return;
        }
        
        // Configura o modo para permitir gravação
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });

        const { recording: rec } = await Audio.Recording.createAsync(
          Audio.RecordingOptionsPresets.HIGH_QUALITY
        );
        setRecording(rec);
        setIsRecording(true);
      } catch (error) {
        console.log(error);
      }
    }
  }

  // Reproduz o som gravado
  async function playRecordedSound() {
    if (!recordedSound) return;
    try {
      await recordedSound.replayAsync();
    } catch (error) {
      console.log(error);
    }
  }

  return (
  <View style={styles.container}>
    <TouchableOpacity
      style={[styles.button, !sound && styles.disabledButton]}
      onPress={togglePlaySound}
      disabled={!sound}
    >
      <Text style={styles.buttonText}>{isPlaying ? 'Pausar Som' : 'Tocar Som'}</Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={[styles.button, !sound && styles.disabledButton]}
      onPress={toggleLoop}
      disabled={!sound}
    >
      <Text style={styles.buttonText}>{isLooping ? 'Desativar Loop' : 'Ativar Loop'}</Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={[styles.button, !sound && styles.disabledButton]}
      onPress={unloadSound}
      disabled={!sound}
    >
      <Text style={styles.buttonText}>Descarregar Som</Text>
    </TouchableOpacity>

    <View style={styles.separator} />

    <TouchableOpacity
      style={[
        styles.button, 
        { backgroundColor: isRecording ? '#dc3545' : '#28a745' } // Vermelho se gravando, verde se não
      ]}
      onPress={toggleRecording}
    >
      <Text style={styles.buttonText}>{isRecording ? '⏹ Parar Gravação' : '🎙 Gravar'}</Text>
    </TouchableOpacity>

    <TouchableOpacity
      style={[styles.button, !recordedSound && styles.disabledButton]}
      onPress={playRecordedSound}
      disabled={!recordedSound}
    >
      <Text style={styles.buttonText}>▶ Reproduzir Gravação</Text>
    </TouchableOpacity>
  </View>
);
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    gap: 12,
    backgroundColor: '#f5f5f5' // Um fundo leve para destacar os botões
  },
  separator: { 
    height: 20 
  },
  button: {
    backgroundColor: '#007bff', // Cor padrão azul (estilo Expo/iOS)
    width: 250,                 // Largura fixa para que TODOS fiquem iguais
    height: 50,                 // Altura fixa
    borderRadius: 25,           // Metade da altura deixa os cantos perfeitamente redondos (pílula)
    justifyContent: 'center',   // Alinha o texto verticalmente no centro
    alignItems: 'center',       // Alinha o texto horizontalmente no centro
    elevation: 3,               // Sombra leve no Android
    shadowColor: '#000',        // Sombra leve no iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  disabledButton: {
    backgroundColor: '#cccccc', // Cor cinza para quando o botão estiver desativado
    elevation: 0,               // Remove a sombra se estiver desativado
    shadowOpacity: 0,
  },
  buttonText: {
    color: '#ffffff',           // Texto sempre branco
    fontSize: 16,
    fontWeight: 'bold',
  },
});