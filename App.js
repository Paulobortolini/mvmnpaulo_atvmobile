import React, { useState, useEffect } from 'react';
import {
  Text,
  View,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Platform,
  TouchableOpacity,
  Alert,
  Button
} from 'react-native';

import * as Database from './services/Database';
import Formulario from './components/Formulario';
import ListaRegistros from './components/Listaregistros';
import Grafico from './components/Grafico';
import * as Sharing from 'expo-sharing';


export default function App() {
  const [registros, setRegistros] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [ordenacao, setOrdenacao] = useState('recentes'); // valor inicial
  const [registroEmEdicao, setRegistroEmEdicao] = useState(null);

  useEffect(() => {
    const init = async () => {
      const dados = await Database.carregarDados();
      setRegistros(dados);
      setCarregando(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (!carregando) {
      Database.salvarDados(registros);
    }
  }, [registros, carregando]);

  const handleSave = (coposAgua, minutosExercicio, calorias) => {
  // (sua lógica de conversão para números e validação continua aqui...)
  const AguaNum = parseFloat(coposAgua) || 0;
  const ExercicioNum = parseFloat(minutosExercicio) || 0;
  const CaloriasNum = parseFloat(calorias) || 0;

  if (registroEmEdicao) {
    // MODO DE ATUALIZAÇÃO
    const registrosAtualizados = registros.map(reg =>
      reg.id === registroEmEdicao.id
        ? { ...reg, agua: AguaNum, exercicio: ExercicioNum, calorias: CaloriasNum } // Mantém o ID e a data, atualiza o resto
        : reg
    );
    setRegistros(registrosAtualizados);
    Alert.alert('Sucesso!', 'Registro atualizado!');
  } else {
    // MODO DE CRIAÇÃO
    const novoRegistro = { id: new Date().getTime(), data: new Date().toLocaleDateString('pt-BR'), agua: AguaNum, exercicio: ExercicioNum, calorias: CaloriasNum };
    setRegistros([...registros, novoRegistro]);
    Alert.alert('Sucesso!', 'Registro salvo!');
  }

  setRegistroEmEdicao(null); // Limpa o estado de edição e o formulário
};

  const handleDelete = (id) => {
    setRegistros(registros.filter(reg => reg.id !== id));
    Alert.alert('Sucesso!', 'O registro foi deletado.');
  };

  const handleEdit = (registro) => {
    setEditingId(registro.id);
  };

  const handleCancel = () => {
    setEditingId(null);
  };

  const exportarDados = async () => {
      const fileUri = Database.fileUri; // Usando a variável exportada se disponível, senão recriar
      if (Platform.OS === 'web') {
          const jsonString = JSON.stringify(registros, null, 2);
          if (registros.length === 0) { return Alert.alert("Aviso", "Nenhum dado para exportar."); }
          const blob = new Blob([jsonString], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = 'dados.json'; a.click();
          URL.revokeObjectURL(url);
      } else {
          const fileInfo = await FileSystem.getInfoAsync(fileUri);
          if (!fileInfo.exists) { return Alert.alert("Aviso", "Nenhum dado para exportar."); }
          if (!(await Sharing.isAvailableAsync())) { return Alert.alert("Erro", "Compartilhamento não disponível."); }
          await Sharing.shareAsync(fileUri);
      }
  };

  if (carregando) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color="#3498db" /></View>;
  }

  let registrosExibidos = [...registros]; // Sempre trabalhe com uma cópia! 

if (ordenacao === 'maior_agua') {
  // O método .sort() modifica o array, por isso a cópia é importante. 
  // ⚡️ Substitua 'agua' pelo nome do seu campo. 
  registrosExibidos.sort((a, b) => b.agua - a.agua);
} else {
  // Ordenação padrão por 'recentes' (ID maior primeiro)
  registrosExibidos.sort((a, b) => b.id - a.id);
}
    
    // Esta função será chamada pelo botão "Editar" de um item da lista
    const handleIniciarEdicao = (registro) => {
      setRegistroEmEdicao(registro);
    };
    
    // Esta função será chamada pelo botão "Cancelar Edição" do formulário
    const handleCancelarEdicao = () => {
      setRegistroEmEdicao(null);
    };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <Text style={styles.titulo}>Meu Diário Fit 💪</Text>
        <Text style={styles.subtituloApp}>App Componentizado</Text>

        <Formulario 
          onSave={handleSave} 
          onCancel={handleCancel}
          registroEmEdicao={registros.find(r => r.id === editingId) || null}
        />

        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 10, gap: 10 }}>
  <Button title="Mais Recentes" onPress={() => setOrdenacao('recentes')} />
  {/* ⚡️ Substitua 'agua' pelo nome de um dos seus campos! */}
  <Button title="Maior Valor (Água)" onPress={() => setOrdenacao('maior_agua')} />
</View>



        <ListaRegistros 
          registros={registrosExibidos}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />

        <View style={styles.card}>
            <Text style={styles.subtitulo}>Exportar "Banco de Dados"</Text>
            <TouchableOpacity style={styles.botaoExportar} onPress={exportarDados}>
                <Text style={styles.botaoTexto}>Exportar arquivo dados.json</Text>
            </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: Platform.OS === 'android' ? 25 : 0, backgroundColor: '#f0f4f7' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  titulo: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginVertical: 20, color: '#1e3a5f' },
  subtituloApp: { textAlign: 'center', fontSize: 16, color: '#555', marginTop: -20, marginBottom: 20, fontStyle: 'italic' },
  card: { backgroundColor: 'white', borderRadius: 8, padding: 15, marginHorizontal: 15, marginBottom: 20, elevation: 3 },
  subtitulo: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, color: '#34495e' },
  botaoExportar: { backgroundColor: '#27ae60', padding: 15, borderRadius: 5, alignItems: 'center', marginTop: 5 },
  botaoTexto: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});