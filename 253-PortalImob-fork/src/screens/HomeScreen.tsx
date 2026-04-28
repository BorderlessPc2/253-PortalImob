import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Image,
  TextInput,
  Linking,
} from 'react-native';
import { Bed, Bath, Square, Search, Filter, Heart, MapPin, Star, User, Bell, Home, ArrowLeft } from 'lucide-react-native';
import FilterModal from '../components/FilterModal';
import FilterChips from '../components/FilterChips';
import FeaturedCarousel from '../components/FeaturedCarousel';
import { Property, FilterOptions, UserRole } from '../types';
import { auth, db } from '../../firebase';
import { doc, getDoc, collection, getDocs, query, orderBy } from 'firebase/firestore';
import { fetchProperties } from '../services/propertyService';

// Removido - usando interface do types/index.ts

interface HomeScreenProps {
  onNavigateToProfile: () => void;
  onNavigateToFinancing?: () => void;
  onPropertyPress: (property: Property) => void;
  onNavigateToFavorites: () => void;
  onNavigateToNotifications: () => void;
  onNavigateToAdvertise: (hasSubscription: boolean) => void;
  onNavigateToDashboard: () => void;
  favorites: string[];
  onToggleFavorite: (propertyId: string) => void;
  properties: Property[];
  unreadNotificationsCount?: number;
}

export default function HomeScreen({ 
  onNavigateToProfile, 
  onNavigateToFinancing,
  onPropertyPress, 
  onNavigateToFavorites,
  onNavigateToNotifications,
  onNavigateToAdvertise,
  onNavigateToDashboard,
  favorites, 
  onToggleFavorite,
  properties,
  unreadNotificationsCount = 0
}: HomeScreenProps) {
  const [selectedBlueFilter, setSelectedBlueFilter] = useState<string>('');
  const [selectedGrayFilter, setSelectedGrayFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState<FilterOptions>({});
  const [showFilters, setShowFilters] = useState(true);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [sponsors, setSponsors] = useState<Array<{ id: string; name: string; imageUrl: string; link: string; isLocal?: boolean; localImage?: any }>>([]);
  const [remoteProperties, setRemoteProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);


  // Buscar role do usuário ao carregar
  useEffect(() => {
    const loadUserRole = async () => {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        setUserRole(null);
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          setUserRole(userDoc.data().role);
        } else {
          setUserRole('cliente');
        }
      } catch (error) {
        console.error('Erro ao carregar role do usuário:', error);
        setUserRole('cliente');
      }
    };

    loadUserRole();
  }, []);

  useEffect(() => {
    // Só buscar do Firebase quando houver filtros ou busca ativos
    const hasFiltersOrSearch = Boolean(
      selectedGrayFilter ||
      searchQuery ||
      Object.keys(activeFilters).length > 0
    );

    if (!hasFiltersOrSearch) {
      // Sem filtros, usar properties da prop
      setRemoteProperties([]);
      setLoading(false);
      return;
    }

    const loadProperties = async () => {
      setLoading(true);
      // Aplicar selectedGrayFilter aos activeFilters para busca no Firebase
      const filtersToApply = selectedGrayFilter 
        ? { ...activeFilters, type: selectedGrayFilter as 'venda' | 'aluguel' | 'temporada' }
        : activeFilters;
      const data = await fetchProperties(filtersToApply, searchQuery);
      setRemoteProperties(data);
      setLoading(false);
    };

    loadProperties();
  }, [activeFilters, searchQuery, selectedGrayFilter]);


  // Mapeamento de imagens locais (para imagens que estão no assets do app)
  const localImageMap: Record<string, any> = {
    'atakarejo.png': require('../../assets/images/atakarejo.png'),
    'economico.png': require('../../assets/images/economico.png'),
  };

  // Buscar patrocinadores do Firestore
  useEffect(() => {
    const loadSponsors = async () => {
      try {
        const sponsorsRef = collection(db, 'sponsors');
        const q = query(sponsorsRef, orderBy('order', 'asc'));
        const querySnapshot = await getDocs(q);
        
        const sponsorsData: Array<{ id: string; name: string; imageUrl: string; link: string; isLocal?: boolean; localImage?: any }> = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          const imageUrl = data.imageUrl || '';
          
          // Verificar se é uma imagem local (formato "local:nome.png")
          if (imageUrl.startsWith('local:')) {
            const imageName = imageUrl.replace('local:', '');
            const localImage = localImageMap[imageName];
            if (localImage) {
              sponsorsData.push({
                id: doc.id,
                name: data.name || '',
                imageUrl: imageUrl,
                link: data.link || '',
                isLocal: true,
                localImage: localImage
              });
            }
          } else {
            // URL externa
            sponsorsData.push({
              id: doc.id,
              name: data.name || '',
              imageUrl: imageUrl,
              link: data.link || ''
            });
          }
        });
        
        // Usar apenas patrocinadores do Firebase
        setSponsors(sponsorsData);
      } catch (error) {
        console.error('Erro ao carregar patrocinadores:', error);
        // Sem fallback - array vazio se houver erro
        setSponsors([]);
      }
    };

    loadSponsors();
  }, []);

  // Dados vêm como props do App.tsx

  // Função para aplicar filtros
  const applyFilters = (properties: Property[]) => {
    return properties.filter(property => {
      // Filtro por tipo (agora baseado no filtro cinza)
      if (selectedGrayFilter && property.priceType !== selectedGrayFilter) {
        return false;
      }

      // Filtro por busca
      if (searchQuery && !property.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !property.location.city.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !property.location.neighborhood.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }

      // Filtros avançados
      if (activeFilters.type && property.priceType !== activeFilters.type) {
        return false;
      }

      if (activeFilters.propertyType && property.propertyType !== activeFilters.propertyType) {
        return false;
      }

      if (activeFilters.petsAllowed !== undefined && property.petsAllowed !== activeFilters.petsAllowed) {
        return false;
      }

      if (activeFilters.priceRange) {
        if (activeFilters.priceRange.min && property.price < activeFilters.priceRange.min) {
          return false;
        }
        if (activeFilters.priceRange.max && property.price > activeFilters.priceRange.max) {
          return false;
        }
      }

      if (activeFilters.location?.city && 
          !property.location.city.toLowerCase().includes(activeFilters.location.city.toLowerCase())) {
        return false;
      }

      if (activeFilters.location?.neighborhood && 
          !property.location.neighborhood.toLowerCase().includes(activeFilters.location.neighborhood.toLowerCase())) {
        return false;
      }

      if (activeFilters.bedrooms && property.bedrooms < activeFilters.bedrooms) {
        return false;
      }

      if (activeFilters.parkingSpaces && property.parkingSpaces < activeFilters.parkingSpaces) {
        return false;
      }

      if (activeFilters.areaRange) {
        if (activeFilters.areaRange.min && property.area < activeFilters.areaRange.min) {
          return false;
        }
        if (activeFilters.areaRange.max && property.area > activeFilters.areaRange.max) {
          return false;
        }
      }

      if (activeFilters.condominiumMax && property.condominium.value > activeFilters.condominiumMax) {
        return false;
      }

      if (activeFilters.furnished !== undefined && property.furnished !== activeFilters.furnished) {
        return false;
      }

      return true;
    });
  };

  // Usar remoteProperties se houver busca ativa, caso contrário usar properties da prop
  const baseProperties = remoteProperties.length > 0 ? remoteProperties : properties;
  const filteredProperties = applyFilters(baseProperties);
  const hasActiveFilters = Boolean(
    selectedGrayFilter ||
    searchQuery ||
    Object.keys(activeFilters).length > 0
  );
  const carouselBaseProperties = hasActiveFilters ? filteredProperties : baseProperties;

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

  const formatPrice = (price: number, type: string) => {
    if (type === 'venda') {
      return `R$ ${price.toLocaleString('pt-BR')}`;
    } else if (type === 'aluguel') {
      return `R$ ${price.toLocaleString('pt-BR')}/mês`;
    } else {
      return `R$ ${price.toLocaleString('pt-BR')}/dia`;
    }
  };

  // Removido - usando função do App.tsx

  const handleApplyFilters = (filters: FilterOptions) => {
    setActiveFilters(filters);
  };

  const handleRemoveFilter = (key: keyof FilterOptions) => {
    setActiveFilters(prev => {
      const newFilters = { ...prev };
      delete newFilters[key];
      return newFilters;
    });
  };

  const handleClearAllFilters = () => {
    setActiveFilters({});
    setSearchQuery('');
  };

  const renderPropertyCard = ({ item }: { item: Property }) => (
    <TouchableOpacity 
      style={[styles.propertyCard, item.featured && styles.featuredCard]}
      onPress={() => onPropertyPress(item)}
    >
      <View style={styles.propertyImageContainer}>
        <Image source={{ uri: item.images[0] }} style={styles.propertyImage} />
        <View style={styles.badgesContainer}>
          <View style={[styles.typeBadge, { backgroundColor: getTypeColor(item.priceType) }]}>
            <Text style={styles.typeBadgeText}>{getTypeLabel(item.priceType)}</Text>
          </View>
          {item.featured && (
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredBadgeText}>Destaque</Text>
            </View>
          )}
        </View>
        <TouchableOpacity 
          style={styles.favoriteButton}
          onPress={() => onToggleFavorite(item.id)}
        >
          <Heart 
            size={20} 
            color={favorites.includes(item.id) ? "#EF4444" : "#FFFFFF"} 
            fill={favorites.includes(item.id) ? "#EF4444" : "none"}
          />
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

  // Filtrar propriedades em destaque
  const featuredProperties = carouselBaseProperties.filter(property => property.featured);

  // Filtrar lançamentos (propriedades criadas nos últimos 30 dias)
  const getNewProperties = (source: Property[]) => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    return source.filter(property => {
      const createdAt = property.createdAt instanceof Date 
        ? property.createdAt 
        : new Date(property.createdAt);
      return createdAt >= thirtyDaysAgo;
    }).sort((a, b) => {
      const dateA = a.createdAt instanceof Date ? a.createdAt : new Date(a.createdAt);
      const dateB = b.createdAt instanceof Date ? b.createdAt : new Date(b.createdAt);
      return dateB.getTime() - dateA.getTime();
    });
  };

  const newProperties = getNewProperties(carouselBaseProperties);

  const renderShoppingCarousel = () => {
    // Se não houver patrocinadores do Firestore, não exibe o carrossel
    if (sponsors.length === 0) {
      return null;
    }

    return (
      <View style={styles.shoppingCarouselContainer}>
        <Text style={styles.shoppingTitle}>acessus Shopping</Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.shoppingScroll}
          contentContainerStyle={styles.shoppingScrollContent}
          nestedScrollEnabled={true}
          bounces={false}
          alwaysBounceHorizontal={false}
          scrollEnabled={true}
        >
          {sponsors.map((sponsor) => (
            <TouchableOpacity 
              key={sponsor.id}
              style={styles.shoppingItem}
              onPress={() => {
                if (sponsor.link) {
                  Linking.openURL(sponsor.link).catch(err => 
                    console.error('Erro ao abrir link:', err)
                  );
                }
              }}
            >
              <Image 
                source={sponsor.isLocal && sponsor.localImage ? sponsor.localImage : { uri: sponsor.imageUrl }} 
                style={styles.shoppingImage} 
                resizeMode="contain"
              />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderListHeader = () => (
    <View style={styles.listHeaderWrapper}>
      {/* Filtros Ativos */}
      <FilterChips
        filters={activeFilters}
        onRemoveFilter={handleRemoveFilter}
        onClearAll={handleClearAllFilters}
      />

      {/* Filtros - Bolas */}
      <View style={styles.filtersContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.filtersScroll}
          style={styles.filtersScrollView}
          nestedScrollEnabled={true}
          bounces={false}
          alwaysBounceHorizontal={false}
          scrollEnabled={true}
        >
            <TouchableOpacity
              style={[styles.grayCircleButton, selectedBlueFilter === 'contato' && styles.grayCircleButtonActive]}
              onPress={() => setSelectedBlueFilter(selectedBlueFilter === 'contato' ? '' : 'contato')}
            >
              <Text style={styles.grayCircleButtonText}>Contato</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.grayCircleButton, selectedBlueFilter === 'biografia' && styles.grayCircleButtonActive]}
              onPress={() => setSelectedBlueFilter(selectedBlueFilter === 'biografia' ? '' : 'biografia')}
            >
              <Text style={styles.grayCircleButtonText}>Biografia</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.grayCircleButton, selectedBlueFilter === 'termos' && styles.grayCircleButtonActive]}
              onPress={() => setSelectedBlueFilter(selectedBlueFilter === 'termos' ? '' : 'termos')}
            >
              <Text style={styles.grayCircleButtonText}>Termos de Uso</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.grayCircleButton, selectedBlueFilter === 'news' && styles.grayCircleButtonActive]}
              onPress={() => setSelectedBlueFilter(selectedBlueFilter === 'news' ? '' : 'news')}
            >
              <Text style={styles.grayCircleButtonText}>News</Text>
            </TouchableOpacity>
            <View style={styles.endSpacer} />
          </ScrollView>
        </View>

      {/* Filtros Cinzas - Bolas */}
      <View style={styles.filtersContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.filtersScroll}
          style={styles.filtersScrollView}
          nestedScrollEnabled={true}
          bounces={false}
          alwaysBounceHorizontal={false}
          scrollEnabled={true}
        >
            <TouchableOpacity
              style={[styles.grayCircleButton, selectedGrayFilter === 'aluguel' && styles.grayCircleButtonActive]}
              onPress={() => setSelectedGrayFilter(selectedGrayFilter === 'aluguel' ? null : 'aluguel')}
            >
              <Text style={styles.grayCircleButtonText}>Locação</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.grayCircleButton, selectedGrayFilter === 'venda' && styles.grayCircleButtonActive]}
              onPress={() => setSelectedGrayFilter(selectedGrayFilter === 'venda' ? null : 'venda')}
            >
              <Text style={styles.grayCircleButtonText}>Vendas</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.grayCircleButton, selectedGrayFilter === 'temporada' && styles.grayCircleButtonActive]}
              onPress={() => setSelectedGrayFilter(selectedGrayFilter === 'temporada' ? null : 'temporada')}
            >
              <Text style={styles.grayCircleButtonText}>Temporada</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.grayCircleButton, selectedGrayFilter === 'lotes' && styles.grayCircleButtonActive]}
              onPress={() => setSelectedGrayFilter(selectedGrayFilter === 'lotes' ? null : 'lotes')}
            >
              <Text style={styles.grayCircleButtonText}>Lotes</Text>
            </TouchableOpacity>
            <View style={styles.endSpacer} />
          </ScrollView>
        </View>

      {/* Carrossel Shopping */}
      {renderShoppingCarousel()}

      {/* Carrossel Destaques */}
      <FeaturedCarousel
        title="Destaques"
        properties={featuredProperties}
        favorites={favorites}
        onToggleFavorite={onToggleFavorite}
        onPropertyPress={onPropertyPress}
        getTypeColor={getTypeColor}
        getTypeLabel={getTypeLabel}
        formatPrice={formatPrice}
      />

      {/* Carrossel Lançamentos */}
      {newProperties.length > 0 && (
        <FeaturedCarousel
          title="Lançamentos"
          properties={newProperties}
          favorites={favorites}
          onToggleFavorite={onToggleFavorite}
          onPropertyPress={onPropertyPress}
          getTypeColor={getTypeColor}
          getTypeLabel={getTypeLabel}
          formatPrice={formatPrice}
        />
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoBackground}>
          <View style={styles.logoContent}>
            <TouchableOpacity style={styles.backButtonHeader} onPress={onNavigateToDashboard}>
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Image source={require('../../assets/images/logo2-imob.png')} style={styles.logoImage} />
            <Text style={styles.logoText}>acessus</Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity style={styles.notificationsButton} onPress={onNavigateToNotifications}>
              <Bell size={20} color="#FFFFFF" />
              {unreadNotificationsCount > 0 && (
                <View style={styles.notificationsBadge}>
                  <Text style={styles.notificationsBadgeText}>
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.favoritesButton} onPress={onNavigateToFavorites}>
              <Heart size={20} color="#FFFFFF" />
              {favorites.length > 0 && (
                <View style={styles.favoritesBadge}>
                  <Text style={styles.favoritesBadgeText}>{favorites.length}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileButton} onPress={onNavigateToProfile}>
              <User size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Barra de Busca (fora do FlatList para preservar foco do TextInput) */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color="#6B7280" />
          <TextInput  
            style={styles.searchInput}
            placeholder="Buscar"
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Botão de Filtros Avançados */}
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilterModal(true)}
        >
          <Filter size={20} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.announceButton}
          onPress={() => onNavigateToAdvertise(userRole !== null && userRole !== 'cliente')}
        >
          <Text style={styles.announceButtonText}>
            {userRole && userRole !== 'cliente' ? 'Criar Anúncio' : 'Anuncie Aqui'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Botão Simular Financiamento */}
      <View style={styles.simulatorContainer}>
        <TouchableOpacity 
          style={styles.simulatorButtonBelow}
          onPress={() => onNavigateToFinancing && onNavigateToFinancing()}
        >
          <Text style={styles.simulatorButtonBelowText}>Simular Financiamento</Text>
        </TouchableOpacity>
      </View>

      {/* Lista de Imóveis */}
      <FlatList
        data={filteredProperties}
        renderItem={renderPropertyCard}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderListHeader}
        contentContainerStyle={styles.propertiesList}
        style={styles.flatListStyle}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
        removeClippedSubviews={false}
        onScroll={(event) => {
          const offsetY = event.nativeEvent.contentOffset.y;
          if (offsetY > 100) {
            setShowFilters(false);
          } else if (offsetY <= 50) {
            setShowFilters(true);
          }
        }}
        scrollEventThrottle={16}
      />

      {/* Modal de Filtros */}
      <FilterModal
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApplyFilters={handleApplyFilters}
        currentFilters={activeFilters}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    overflow: 'visible',
  },
  header: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  logoBackground: {
    backgroundColor: '#0c61b2',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoImage: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  profileButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 8,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  simulatorButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  simulatorButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  notificationsButton: {
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 8,
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 8,
  },
  backButtonHeader: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 8,
    marginRight: 12,
  },
  notificationsBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationsBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  favoritesButton: {
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 8,
  },
  favoritesBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  favoritesBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  // Busca
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 8,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    flex: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
  },
  announceButton: {
    backgroundColor: '#0c61b2',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  announceButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  // Filtros
  filtersContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    width: '100%',
    marginHorizontal: 0,
  },
  filtersScrollView: {
    flexGrow: 0,
    marginHorizontal: 0,
  },
  filtersScroll: {
    paddingLeft: 24,
    paddingRight: 0,
    paddingVertical: 4,
    gap: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  endSpacer: {
    width: 48,
    minWidth: 48,
    height: 60,
    flexShrink: 0,
  },
  // Botões Azuis - Bolas
  blueCircleButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#0c61b2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  blueCircleButtonActive: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  blueCircleButtonText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  // Botões Cinzas - Bolas
  grayCircleButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#9CA3AF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  grayCircleButtonActive: {
    borderWidth: 3,
    borderColor: '#4B83FF',
  },
  grayCircleButtonText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  // Shopping Carousel
  shoppingCarouselContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  shoppingTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0c61b2',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  shoppingScroll: {
    flexGrow: 0,
  },
  shoppingScrollContent: {
    paddingHorizontal: 24,
    gap: 16,
  },
  shoppingItem: {
    width: 150,
    height: 100,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
  },
  shoppingImage: {
    width: '100%',
    height: '100%',
  },
  flatListStyle: {
    flex: 1,
  },
  listHeaderWrapper: {
    width: '100%',
  },
  // Lista de Imóveis
  propertiesList: {
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 24,
    flexGrow: 1,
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
  featuredCard: {
    borderWidth: 2,
    borderColor: '#1E3A8A',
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
    fontWeight: '600',
  },
  featuredBadge: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  featuredBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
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
    marginBottom: 4,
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
  favoriteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 8,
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
  },
  detailText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  filterButton: {
  backgroundColor: '#0c61b2',
  borderRadius: 12,
  padding: 12,
  justifyContent: 'center',
  alignItems: 'center',
},
  simulatorContainer: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  simulatorButtonBelow: {
    backgroundColor: '#0c61b2',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  simulatorButtonBelowText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
