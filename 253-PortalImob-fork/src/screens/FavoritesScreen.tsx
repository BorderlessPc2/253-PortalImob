import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
} from 'react-native';
import { ArrowLeft, Heart, Bed, Bath, Square, MapPin } from 'lucide-react-native';
import { Property } from '../types';

interface FavoritesScreenProps {
  favorites: Property[];
  onBack: () => void;
  onRemoveFavorite: (propertyId: string) => void;
  onPropertyPress: (property: Property) => void;
}

export default function FavoritesScreen({ 
  favorites, 
  onBack, 
  onRemoveFavorite, 
  onPropertyPress 
}: FavoritesScreenProps) {
  const formatPrice = (price: number, type: string) => {
    if (type === 'venda') {
      return `R$ ${price.toLocaleString('pt-BR')}`;
    } else if (type === 'aluguel') {
      return `R$ ${price.toLocaleString('pt-BR')}/mês`;
    } else {
      return `R$ ${price.toLocaleString('pt-BR')}/dia`;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'venda': return '#10B981';
      case 'aluguel': return '#3B82F6';
      case 'temporada': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'venda': return 'Venda';
      case 'aluguel': return 'Aluguel';
      case 'temporada': return 'Temporada';
      default: return type;
    }
  };

  const renderPropertyCard = ({ item }: { item: Property }) => (
    <TouchableOpacity 
      style={styles.propertyCard}
      onPress={() => onPropertyPress(item)}
    >
      <View style={styles.propertyImageContainer}>
        <Image source={{ uri: item.images[0] }} style={styles.propertyImage} />
        <View style={[styles.typeBadge, { backgroundColor: getTypeColor(item.priceType) }]}>
          <Text style={styles.typeBadgeText}>{getTypeLabel(item.priceType)}</Text>
        </View>
        <TouchableOpacity 
          style={styles.favoriteButton}
          onPress={() => onRemoveFavorite(item.id)}
        >
          <Heart size={20} color="#EF4444" fill="#EF4444" />
        </TouchableOpacity>
      </View>
      
      <View style={styles.propertyContent}>
        <Text style={styles.propertyTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.propertyPrice}>{formatPrice(item.price, item.priceType)}</Text>
        <View style={styles.locationContainer}>
          <MapPin size={14} color="#6B7280" />
          <Text style={styles.propertyLocation}>
            {item.location.neighborhood}, {item.location.city}
          </Text>
        </View>
        
        <View style={styles.propertyDetails}>
          <View style={styles.detailItem}>
            <Bed size={16} color="#6B7280" />
            <Text style={styles.detailText}>{item.bedrooms} quartos</Text>
          </View>
          <View style={styles.detailItem}>
            <Bath size={16} color="#6B7280" />
            <Text style={styles.detailText}>{item.bathrooms} banheiros</Text>
          </View>
          <View style={styles.detailItem}>
            <Square size={16} color="#6B7280" />
            <Text style={styles.detailText}>{item.area}m²</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Heart size={64} color="#E5E7EB" />
      <Text style={styles.emptyTitle}>Nenhum favorito ainda</Text>
      <Text style={styles.emptyDescription}>
        Os imóveis que você favoritar aparecerão aqui
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Favoritos</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Lista de Favoritos */}
      {favorites.length > 0 ? (
        <FlatList
          data={favorites}
          renderItem={renderPropertyCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        renderEmptyState()
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  placeholder: {
    width: 40,
  },
  listContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  propertyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  propertyImageContainer: {
    position: 'relative',
    height: 200,
  },
  propertyImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  typeBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  typeBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  favoriteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 8,
  },
  propertyContent: {
    padding: 16,
  },
  propertyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    lineHeight: 24,
  },
  propertyPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E3A8A',
    marginBottom: 8,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 4,
  },
  propertyLocation: {
    fontSize: 14,
    color: '#6B7280',
  },
  propertyDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 48,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 24,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
});
