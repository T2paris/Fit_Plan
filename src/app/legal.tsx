import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function LegalScreen() {
  const [tab, setTab] = useState<'privacy' | 'terms' | 'medical'>('privacy');

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>← Voltar</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Informação Legal</Text>
      </View>

      <View style={styles.tabs}>
        <Pressable
          style={[styles.tabBtn, tab === 'privacy' && styles.tabBtnOn]}
          onPress={() => setTab('privacy')}
        >
          <Text style={[styles.tabText, tab === 'privacy' && styles.tabTextOn]}>
            Privacidade
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, tab === 'terms' && styles.tabBtnOn]}
          onPress={() => setTab('terms')}
        >
          <Text style={[styles.tabText, tab === 'terms' && styles.tabTextOn]}>
            Termos
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, tab === 'medical' && styles.tabBtnOn]}
          onPress={() => setTab('medical')}
        >
          <Text style={[styles.tabText, tab === 'medical' && styles.tabTextOn]}>
            Aviso Médico
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'privacy' && (
          <View style={styles.card}>
            <Text style={styles.h2}>Política de Privacidade (RGPD)</Text>
            <Text style={styles.meta}>Última atualização: Dezembro 2026</Text>

            <Text style={styles.h3}>1. Dados recolhidos</Text>
            <Text style={styles.body}>
              A FitPlan recolhe apenas os dados necessários para personalizar e sincronizar o teu
              treino: email de conta, nome de exibição, idade, peso, altura, modalidades, objetivos,
              limitações físicas, fotografia de perfil (opcional), histórico de treinos/cargas,
              corridas GPS (quando inicias uma gravação) e mensagens enviadas ao Coach IA.
            </Text>

            <Text style={styles.h3}>2. Finalidade e armazenamento</Text>
            <Text style={styles.body}>
              Os teus dados são utilizados exclusivamente para gerar o teu plano semanal, calcular
              progresso/ranking na tua modalidade e sincronizar a conta entre dispositivos através de
              infraestrutura segura (Supabase) com Row Level Security (RLS). Nunca vendemos dados
              pessoais a terceiros.
            </Text>

            <Text style={styles.h3}>3. Localização (GPS) e Galeria</Text>
            <Text style={styles.body}>
              A localização GPS só é acedida quando inicias ativamente uma corrida no Run Tracker. A
              galeria de fotos só é acedida quando escolhes carregar ou alterar a tua foto de perfil.
            </Text>

            <Text style={styles.h3}>4. Os teus direitos e eliminação de conta</Text>
            <Text style={styles.body}>
              Podes atualizar os teus dados ou eliminar permanentemente a tua conta e todos os dados
              associados a qualquer momento em Ajustes → Conta → Eliminar conta permanentemente.
            </Text>
          </View>
        )}

        {tab === 'terms' && (
          <View style={styles.card}>
            <Text style={styles.h2}>Termos de Serviço</Text>
            <Text style={styles.meta}>Aplicação FitPlan</Text>

            <Text style={styles.h3}>1. Utilização da aplicação</Text>
            <Text style={styles.body}>
              Ao criar conta ou utilizar a FitPlan, comprometes-te a fornecer informações verdadeiras,
              manter a confidencialidade da tua palavra-passe e utilizar a aplicação de forma
              responsável (incluindo o Coach IA, rankings e equipas).
            </Text>

            <Text style={styles.h3}>2. Contas de Atleta e Coach</Text>
            <Text style={styles.body}>
              Os treinadores (Modo Coach) são responsáveis pelos códigos de equipa partilhados com os
              seus atletas. Qualquer atleta pode sair de uma equipa a qualquer momento nos Ajustes.
            </Text>

            <Text style={styles.h3}>3. Disponibilidade e alterações</Text>
            <Text style={styles.body}>
              A FitPlan procura manter o serviço disponível de forma contínua, podendo atualizar
              funcionalidades, limites do Coach IA ou estes termos sempre que necessário.
            </Text>
          </View>
        )}

        {tab === 'medical' && (
          <View style={styles.card}>
            <Text style={styles.h2}>Aviso Médico e de Segurança</Text>
            <Text style={styles.meta}>Leitura importante antes de treinar</Text>

            <Text style={styles.body}>
              A FitPlan (incluindo planos de treino, sugestões de nutrição, suplementação e respostas
              do Coach IA) tem caráter exclusivamente informativo e educativo.
            </Text>
            <Text style={[styles.body, { marginTop: 10 }]}>
              • A aplicação não substitui o diagnóstico, aconselhamento ou acompanhamento de um
              médico, fisioterapeuta, nutricionista ou treinador certificado.
            </Text>
            <Text style={[styles.body, { marginTop: 8 }]}>
              • Antes de iniciar qualquer programa de exercício físico intenso, especialmente se
              tiveres lesões, limitações articulares ou condições médicas pré-existentes, consulta um
              profissional de saúde.
            </Text>
            <Text style={[styles.body, { marginTop: 8 }]}>
              • Interrompe imediatamente o exercício caso sintas dor aguda, tonturas, falta de ar
              anormal ou desconforto no peito.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#0A1128' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#26335F',
    backgroundColor: '#121B3A',
  },
  backText: { color: '#F5F7FF', fontSize: 13, fontWeight: '600' },
  headerTitle: { color: '#F5F7FF', fontSize: 16, fontWeight: '700' },
  tabs: {
    flexDirection: 'row',
    gap: 6,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 4,
    borderRadius: 99,
    backgroundColor: '#121B3A',
    borderWidth: 1,
    borderColor: '#26335F',
  },
  tabBtn: {
    flex: 1,
    height: 36,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnOn: { backgroundColor: '#C6F432' },
  tabText: { color: '#8D98BD', fontSize: 12.5, fontWeight: '600' },
  tabTextOn: { color: '#0A1128', fontWeight: '700' },
  content: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#121B3A',
    borderWidth: 1,
    borderColor: '#26335F',
    borderRadius: 18,
    padding: 18,
  },
  h2: { color: '#F5F7FF', fontSize: 18, fontWeight: '700' },
  meta: { color: '#8D98BD', fontSize: 12, marginTop: 4, marginBottom: 14 },
  h3: { color: '#C6F432', fontSize: 14, fontWeight: '700', marginTop: 14, marginBottom: 4 },
  body: { color: '#E2E8F0', fontSize: 13.5, lineHeight: 21 },
});
