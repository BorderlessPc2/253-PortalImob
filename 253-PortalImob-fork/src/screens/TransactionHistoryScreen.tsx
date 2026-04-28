import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { ArrowLeft, Download } from 'lucide-react-native';
import { auth } from '../../firebase';
import { Transaction } from '../types';
import {
  getUserTransactions,
  getRecentTransactions,
  getTransactionsByStatus,
} from '../services/transactionService';
import { exportTransactionsToCSV } from '../services/exportService';
import { TransactionList } from '../components/TransactionList';
import { useToast } from '../contexts/ToastContext';

type FilterType = 'all' | 'recent' | 'approved' | 'pending' | 'rejected';

interface TransactionHistoryScreenProps {
  onBack?: () => void;
}

export const TransactionHistoryScreen: React.FC<TransactionHistoryScreenProps> = ({ onBack }) => {
  const currentUser = auth.currentUser;
  const { showError } = useToast();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [exporting, setExporting] = useState(false);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [endDate, setEndDate] = useState<string | null>(null);

  const loadTransactions = useCallback(async (filterType: FilterType = activeFilter) => {
    if (!currentUser?.uid) return;

    try {
      setLoading(true);
      let data: Transaction[] = [];

      switch (filterType) {
        case 'recent':
          data = await getRecentTransactions(currentUser.uid, 30);
          break;
        case 'approved':
          data = await getTransactionsByStatus(currentUser.uid, 'approved');
          break;
        case 'pending':
          data = await getTransactionsByStatus(currentUser.uid, 'pending');
          break;
        case 'rejected':
          data = await getTransactionsByStatus(currentUser.uid, 'rejected');
          break;
        default:
          data = await getUserTransactions(currentUser.uid);
      }

      setTransactions(data);
      setFilteredTransactions(data);
    } catch (error) {
      console.error('Erro ao carregar transações:', error);
      showError('Não foi possível carregar o histórico de transações');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.uid, activeFilter]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadTransactions();
    } finally {
      setRefreshing(false);
    }
  }, [loadTransactions]);

  const handleFilterChange = useCallback((filter: FilterType) => {
    setActiveFilter(filter);
    loadTransactions(filter);
  }, [loadTransactions]);

  const handleExportCSV = useCallback(async () => {
    try {
      setExporting(true);
      const status = activeFilter !== 'all' && activeFilter !== 'recent' ? activeFilter : undefined;
      await exportTransactionsToCSV(status, startDate || undefined, endDate || undefined);
    } catch (error) {
      console.error('Erro ao exportar:', error);
    } finally {
      setExporting(false);
    }
  }, [activeFilter, startDate, endDate]);

  useEffect(() => {
    if (currentUser?.uid) {
      loadTransactions();
    }
  }, [currentUser?.uid, loadTransactions]);

  const getFilterStats = () => {
    if (transactions.length === 0) {
      return { total: 0, approved: 0, pending: 0, rejected: 0 };
    }

    return {
      total: transactions.length,
      approved: transactions.filter(t => t.status === 'approved').length,
      pending: transactions.filter(t => t.status === 'pending').length,
      rejected: transactions.filter(t => t.status === 'rejected').length,
    };
  };

  const stats = getFilterStats();

  const filterButtons: Array<{ label: string; value: FilterType; badge?: number }> = [
    { label: 'Todos', value: 'all', badge: stats.total },
    { label: 'Recentes', value: 'recent' },
    { label: 'Aprovados', value: 'approved', badge: stats.approved },
    { label: 'Pendentes', value: 'pending', badge: stats.pending },
    { label: 'Rejeitados', value: 'rejected', badge: stats.rejected },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <ArrowLeft size={24} color="#1a1a1a" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Histórico de Transações</Text>
          <Text style={styles.headerSubtitle}>
            Acompanhe todos os seus pagamentos
          </Text>
        </View>
        <TouchableOpacity 
          onPress={handleExportCSV} 
          disabled={exporting}
          style={styles.exportButton}
        >
          {exporting ? (
            <ActivityIndicator size="small" color="#6366F1" />
          ) : (
            <Download size={24} color="#6366F1" />
          )}
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      {!loading && transactions.length > 0 && (
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={[styles.statCard, styles.approvedCard]}>
            <Text style={styles.statNumber}>{stats.approved}</Text>
            <Text style={styles.statLabel}>Aprovados</Text>
          </View>
          <View style={[styles.statCard, styles.pendingCard]}>
            <Text style={styles.statNumber}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pendentes</Text>
          </View>
        </View>
      )}

      {/* Filter Buttons */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContainer}
      >
        {filterButtons.map((button) => (
          <TouchableOpacity
            key={button.value}
            style={[
              styles.filterButton,
              activeFilter === button.value && styles.filterButtonActive,
            ]}
            onPress={() => handleFilterChange(button.value)}
          >
            <Text
              style={[
                styles.filterButtonText,
                activeFilter === button.value && styles.filterButtonTextActive,
              ]}
            >
              {button.label}
            </Text>
            {button.badge !== undefined && button.badge > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{button.badge}</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Transactions List */}
      <View style={styles.content}>
        <TransactionList
          transactions={filteredTransactions}
          loading={loading}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          emptyMessage={
            activeFilter === 'all'
              ? 'Nenhuma transação encontrada'
              : `Nenhuma transação ${filterButtons.find(b => b.value === activeFilter)?.label.toLowerCase()}`
          }
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    marginRight: 12,
    marginTop: 4,
  },
  exportButton: {
    marginLeft: 12,
    marginTop: 4,
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statCard: {
    flex: 1,
    marginHorizontal: 4,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eee',
  },
  approvedCard: {
    backgroundColor: '#f0f9f4',
    borderColor: '#4CAF5033',
  },
  pendingCard: {
    backgroundColor: '#fffbf0',
    borderColor: '#FFA50033',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#6366F1',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
  filterScroll: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    maxHeight: 60,
  },
  filterContainer: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    gap: 8,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 50,
    paddingVertical: 1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f8f9fa',
    height: 50,
  },
  filterButtonActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  badge: {
    marginLeft: 6,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
  },
  content: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
});
