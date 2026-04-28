import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native';
import { Heart, MapPin } from 'lucide-react-native';
import { Property } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH * 0.85;
const CARD_SPACING = 16;

interface FeaturedCarouselProps {
  title: string;
  properties: Property[];
  favorites: string[];
  onToggleFavorite: (propertyId: string) => void;
  onPropertyPress: (property: Property) => void;
  getTypeColor: (type: string) => string;
  getTypeLabel: (type: string) => string;
  formatPrice: (price: number, type: string) => string;
}

export default function FeaturedCarousel({
  title,
  properties,
  favorites,
  onToggleFavorite,
  onPropertyPress,
  getTypeColor,
  getTypeLabel,
  formatPrice,
}: FeaturedCarouselProps) {
  if (properties.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {properties.length > 1 && (
          <Text style={styles.count}>{properties.length} imóveis</Text>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        nestedScrollEnabled={true}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + CARD_SPACING}
        snapToAlignment="start"
        bounces={false}
        alwaysBounceHorizontal={false}
      >
        {properties.map((property, index) => (
          <TouchableOpacity
            key={property.id}
            style={[
              styles.card,
              index === 0 && styles.firstCard,
              index === properties.length - 1 && styles.lastCard,
            ]}
            onPress={() => onPropertyPress(property)}
            activeOpacity={0.9}
          >
            <View style={styles.imageContainer}>
              <Image
                source={{ uri: property.images[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400' }}
                style={styles.image}
                resizeMode="cover"
              />
              <View style={styles.overlay} />
              
              {/* Badges */}
              <View style={styles.badgesContainer}>
                <View
                  style={[
                    styles.typeBadge,
                    { backgroundColor: getTypeColor(property.priceType) },
                  ]}
                >
                  <Text style={styles.typeBadgeText}>
                    {getTypeLabel(property.priceType)}
                  </Text>
                </View>
                {property.featured && (
                  <View style={styles.featuredBadge}>
                    <Text style={styles.featuredBadgeText}>⭐ Destaque</Text>
                  </View>
                )}
              </View>

              {/* Botão de favorito */}
              <TouchableOpacity
                style={styles.favoriteButton}
                onPress={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(property.id);
                }}
              >
                <Heart
                  size={20}
                  color={favorites.includes(property.id) ? '#EF4444' : '#FFFFFF'}
                  fill={favorites.includes(property.id) ? '#EF4444' : 'none'}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.content}>
              <Text style={styles.propertyTitle} numberOfLines={2}>
                {property.title}
              </Text>
              <Text style={styles.price}>{formatPrice(property.price, property.priceType)}</Text>
              
              <View style={styles.locationContainer}>
                <MapPin size={14} color="#6B7280" />
                <Text style={styles.location} numberOfLines={1}>
                  {property.location.neighborhood}, {property.location.city}
                </Text>
              </View>

              <View style={styles.detailsContainer}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailValue}>{property.bedrooms}</Text>
                  <Text style={styles.detailLabel}>Quartos</Text>
                </View>
                <View style={styles.detailDivider} />
                <View style={styles.detailItem}>
                  <Text style={styles.detailValue}>{property.bathrooms}</Text>
                  <Text style={styles.detailLabel}>Banheiros</Text>
                </View>
                <View style={styles.detailDivider} />
                <View style={styles.detailItem}>
                  <Text style={styles.detailValue}>{property.area}m²</Text>
                  <Text style={styles.detailLabel}>Área</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0c61b2',
  },
  count: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  scrollView: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: 24,
    gap: CARD_SPACING,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  firstCard: {
    marginLeft: 0,
  },
  lastCard: {
    marginRight: 24,
  },
  imageContainer: {
    position: 'relative',
    height: 220,
    width: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  badgesContainer: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  typeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  typeBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  featuredBadge: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  featuredBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  favoriteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 8,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
  },
  propertyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    lineHeight: 24,
  },
  price: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0c61b2',
    marginBottom: 8,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 4,
  },
  location: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  detailsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  detailItem: {
    alignItems: 'center',
    flex: 1,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  detailLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  detailDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#E5E7EB',
  },
});

