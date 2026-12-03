// App.js - Lista de Tarefas com SQLite
// Tela 1: Lista / Tela 2: Nova Tarefa

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, Alert } from 'react-native';
import * as SQLite from 'expo-sqlite';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator();

// 1. Abre o banco. Se não existir, ele cria um arquivo app.db
let db = null;
async function abrirBanco() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('tarefas.db');
    // 2. Cria a tabela se ainda não existir
    await db.execAsync(
      `CREATE TABLE IF NOT EXISTS tarefas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo TEXT NOT NULL,
        feita INTEGER DEFAULT 0
      );`
    );
  }
  return db;
}

// ---------- TELA 1: LISTA ----------
function TelaLista({ navigation }) {
  const [tarefas, setTarefas] = useState([]);

  // Carrega as tarefas do banco
  const carregar = useCallback(async () => {
    const banco = await abrirBanco();
    const lista = await banco.getAllAsync('SELECT * FROM tarefas ORDER BY id DESC');
    setTarefas(lista);
  }, []);

  // Carrega toda vez que voltar pra essa tela
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', carregar);
    return unsubscribe;
  }, [navigation, carregar]);

  // Marca como feita / desmarca
  async function mudarFeita(item) {
    const banco = await abrirBanco();
    const novoValor = item.feita ? 0 : 1;
    await banco.runAsync('UPDATE tarefas SET feita = ? WHERE id = ?', novoValor, item.id);
    carregar();
  }

  // Apaga a tarefa
  async function apagar(item) {
    Alert.alert('Apagar?', item.titulo, [
      { text: 'Cancelar' },
      { text: 'Apagar', onPress: async () => {
        const banco = await abrirBanco();
        await banco.runAsync('DELETE FROM tarefas WHERE id = ?', item.id);
        carregar();
      }},
    ]);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Minhas Tarefas 📋</Text>
      <Text style={styles.subtitulo}>Toque para marcar como feita. Segure para apagar.</Text>

      {tarefas.length === 0 ? (
        <Text style={styles.vazio}>Nenhuma tarefa ainda. Clique em + Nova Tarefa.</Text>
      ) : (
        <FlatList
          data={tarefas}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, item.feita ? styles.cardFeita : null]}
              onPress={() => mudarFeita(item)}
              onLongPress={() => apagar(item)}
            >
              <Text style={[styles.textoCard, item.feita ? styles.textoRiscado : null]}>
                {item.feita ? '✅ ' : '⬜ '} {item.titulo}
              </Text>
              <Text style={styles.dica}>Toque = concluir | Segure = apagar</Text>
            </TouchableOpacity>
          )}
        />
      )}

      <TouchableOpacity style={styles.botao} onPress={() => navigation.navigate('NovaTarefa')}>
        <Text style={styles.textoBotao}>+ Nova Tarefa</Text>
      </TouchableOpacity>
    </View>
  );
}

// ---------- TELA 2: NOVA TAREFA ----------
function TelaNova({ navigation }) {
  const [titulo, setTitulo] = useState('');

  async function salvar() {
    if (!titulo.trim()) {
      Alert.alert('Ops', 'Digite o nome da tarefa primeiro.');
      return;
    }
    const banco = await abrirBanco();
    // Salva no banco
    await banco.runAsync('INSERT INTO tarefas (titulo) VALUES (?)', titulo.trim());
    setTitulo('');
    navigation.goBack(); // Volta para a lista
  }

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Nova Tarefa ✏️</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: Estudar React Native"
        value={titulo}
        onChangeText={setTitulo}
      />
      <TouchableOpacity style={styles.botao} onPress={salvar}>
        <Text style={styles.textoBotao}>Salvar</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.voltar}>← Voltar sem salvar</Text>
      </TouchableOpacity>
    </View>
  );
}

// ---------- NAVEGAÇÃO: LIGA AS 2 TELAS ----------
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Lista" component={TelaLista} options={{ title: 'Lista de Tarefas' }} />
        <Stack.Screen name="NovaTarefa" component={TelaNova} options={{ title: 'Nova Tarefa' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// ---------- ESTILO ----------
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  titulo: { fontSize: 24, fontWeight: 'bold', marginBottom: 8 },
  subtitulo: { color: '#666', marginBottom: 16 },
  vazio: { color: '#888', marginTop: 30, textAlign: 'center' },
  card: { backgroundColor: '#f2f2f2', padding: 15, borderRadius: 10, marginBottom: 10 },
  cardFeita: { backgroundColor: '#d9f2d9' },
  textoCard: { fontSize: 17 },
  textoRiscado: { textDecorationLine: 'line-through', color: '#555' },
  dica: { fontSize: 12, color: '#888', marginTop: 5 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 12, fontSize: 17, marginBottom: 15 },
  botao: { backgroundColor: '#2e7dff', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  textoBotao: { color: '#fff', fontWeight: 'bold', fontSize: 17 },
  voltar: { color: '#2e7dff', textAlign: 'center', marginTop: 15, fontSize: 16 },
});
