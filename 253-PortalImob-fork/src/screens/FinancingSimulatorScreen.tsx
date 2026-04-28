import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { ArrowLeft } from 'lucide-react-native';

interface FinancingSimulatorProps {
  onBack?: () => void;
}

function parseNumber(value: string) {
  if (!value) return 0;
  // Remove non-numeric except comma and dot
  const cleaned = value.replace(/[^0-9.,-]/g, '').replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export default function FinancingSimulatorScreen({ onBack }: FinancingSimulatorProps) {
  const [priceInput, setPriceInput] = useState('');
  const [downInput, setDownInput] = useState('');
  const [annualRateInput, setAnnualRateInput] = useState('8.5');
  const [termYearsInput, setTermYearsInput] = useState('20');

  const price = useMemo(() => parseNumber(priceInput), [priceInput]);
  const down = useMemo(() => parseNumber(downInput), [downInput]);
  const annualRate = useMemo(() => parseNumber(annualRateInput), [annualRateInput]);
  const termYears = useMemo(() => Math.max(1, Math.round(parseNumber(termYearsInput) || 1)), [termYearsInput]);

  const calc = useMemo(() => {
    const loan = Math.max(0, price - down);
    const n = termYears * 12;
    const monthlyRate = annualRate / 100 / 12;

    let monthlyPayment = 0;
    if (loan <= 0) {
      monthlyPayment = 0;
    } else if (monthlyRate === 0) {
      monthlyPayment = loan / n;
    } else {
      const r = monthlyRate;
      monthlyPayment = loan * (r / (1 - Math.pow(1 + r, -n)));
    }

    const totalLoanPayment = monthlyPayment * n;
    const totalPaid = down + totalLoanPayment;
    const totalInterest = Math.max(0, totalLoanPayment - loan);

    return {
      loan,
      n,
      monthlyRate,
      monthlyPayment,
      totalLoanPayment,
      totalPaid,
      totalInterest,
    };
  }, [price, down, annualRate, termYears]);

  const formatCurrency = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {onBack ? (
          <TouchableOpacity style={{ marginBottom: 8 }} onPress={onBack}>
            <ArrowLeft size={22} color="#1E3A8A" />
          </TouchableOpacity>
        ) : null}
        <Text style={styles.headerTitle}>Simulador de Financiamento</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.card}>
          <Text style={styles.label}>Valor do imóvel</Text>
          <TextInput
            style={styles.input}
            placeholder="0,00"
            keyboardType="numeric"
            value={priceInput}
            onChangeText={setPriceInput}
          />

          <Text style={styles.label}>Entrada</Text>
          <TextInput
            style={styles.input}
            placeholder="0,00"
            keyboardType="numeric"
            value={downInput}
            onChangeText={setDownInput}
          />

          <Text style={styles.label}>Taxa anual (%)</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: 8.5"
            keyboardType="numeric"
            value={annualRateInput}
            onChangeText={setAnnualRateInput}
          />

          <Text style={styles.label}>Prazo (anos)</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: 20"
            keyboardType="numeric"
            value={termYearsInput}
            onChangeText={setTermYearsInput}
          />
        </View>

        <View style={styles.resultsCard}>
          <Text style={styles.resultsTitle}>Resultados</Text>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Valor financiado</Text>
            <Text style={styles.resultValue}>{formatCurrency(calc.loan)}</Text>
          </View>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Parcela mensal</Text>
            <Text style={styles.resultValue}>{formatCurrency(calc.monthlyPayment)}</Text>
          </View>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Total pago (juros + principal)</Text>
            <Text style={styles.resultValue}>{formatCurrency(calc.totalLoanPayment)}</Text>
          </View>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Total de juros</Text>
            <Text style={styles.resultValue}>{formatCurrency(calc.totalInterest)}</Text>
          </View>

          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Total desembolsado</Text>
            <Text style={styles.resultValue}>{formatCurrency(calc.totalPaid)}</Text>
          </View>

          <TouchableOpacity
            style={styles.helpButton}
            onPress={() => {
              // Intentionally empty: placeholder for future help modal
            }}
          >
            <Text style={styles.helpButtonText}>Como funciona o cálculo?</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    paddingTop: 60,
    paddingBottom: 18,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1F2937' },
  content: { paddingHorizontal: 20, marginTop: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  label: { color: '#6B7280', marginBottom: 8, fontWeight: '600' },
  input: {
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#1F2937',
    marginBottom: 12,
  },
  resultsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  resultsTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, color: '#1F2937' },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  resultLabel: { color: '#6B7280', flex: 1 },
  resultValue: { fontWeight: '700', color: '#1E3A8A' },
  helpButton: { marginTop: 8, alignSelf: 'flex-start' },
  helpButtonText: { color: '#0c61b2', fontWeight: '600' },
});
