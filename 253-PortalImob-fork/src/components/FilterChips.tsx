import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { X } from 'lucide-react-native';
import { FilterOptions } from '../types';

interface FilterChipsProps {
  filters: FilterOptions;
  onRemoveFilter: (key: keyof FilterOptions) => void;
  onClearAll: () => void;
}

export default function FilterChips({ filters, onRemoveFilter, onClearAll }: FilterChipsProps) {
  const getActiveFilters = () => {
    const activeFilters: Array<{ key: keyof FilterOptions; label: string; value: string }> = [];

    if (filters.type) {
      const typeLabels = { venda: 'Venda', aluguel: 'Aluguel', temporada: 'Temporada' };
      activeFilters.push({ key: 'type', label: 'Tipo', value: typeLabels[filters.type] });
    }

    if (filters.priceRange?.min || filters.priceRange?.max) {
      const min = filters.priceRange.min ? `R$ ${filters.priceRange.min.toLocaleString()}` : 'R$ 0';
      const max = filters.priceRange.max ? `R$ ${filters.priceRange.max.toLocaleString()}` : 'Sem limite';
      activeFilters.push({ key: 'priceRange', label: 'Preço', value: `${min} - ${max}` });
    }

    if (filters.location?.city) {
      activeFilters.push({ key: 'location', label: 'Cidade', value: filters.location.city });
    }

    if (filters.location?.neighborhood) {
      activeFilters.push({ key: 'location', label: 'Bairro', value: filters.location.neighborhood });
    }

    if (filters.bedrooms) {
      activeFilters.push({ key: 'bedrooms', label: 'Quartos', value: `${filters.bedrooms}+` });
    }

    if (filters.parkingSpaces) {
      activeFilters.push({ key: 'parkingSpaces', label: 'Vagas', value: `${filters.parkingSpaces}+` });
    }

    if (filters.areaRange?.min || filters.areaRange?.max) {
      const min = filters.areaRange.min || 0;
      const max = filters.areaRange.max || '∞';
      activeFilters.push({ key: 'areaRange', label: 'Área', value: `${min} - ${max} m²` });
    }

    if (filters.condominiumMax) {
      activeFilters.push({ key: 'condominiumMax', label: 'Condomínio', value: `Até R$ ${filters.condominiumMax.toLocaleString()}` });
    }

    if (filters.furnished) {
      activeFilters.push({ key: 'furnished', label: 'Mobiliado', value: 'Sim' });
    }

    return activeFilters;
  };

  const activeFilters = getActiveFilters();

  if (activeFilters.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Filtros Ativos</Text>
        <TouchableOpacity onPress={onClearAll} style={styles.clearAllButton}>
          <Text style={styles.clearAllText}>Limpar Todos</Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.chipsContainer}>
        {activeFilters.map((filter, index) => (
          <View key={index} style={styles.chip}>
            <Text style={styles.chipLabel}>{filter.label}:</Text>
            <Text style={styles.chipValue}>{filter.value}</Text>
            <TouchableOpacity
              onPress={() => onRemoveFilter(filter.key)}
              style={styles.removeButton}
            >
              <X size={14} color="#6B7280" />
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  clearAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: 16,
  },
  clearAllText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  chipLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  chipValue: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1F2937',
  },
  removeButton: {
    marginLeft: 4,
    padding: 2,
  },
});
