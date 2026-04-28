import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import {
  Heart,
  Home,
  Bell,
  User,
  TrendingUp,
  ArrowRight,
  MapPin,
  Bed,
  Bath,
  Star,
  Zap,
  CheckCircle,
  Clock,
} from 'lucide-react-native';
import { auth } from '../../firebase';
import { Property, Subscription } from '../types';
import { getActiveSubscriptions } from '../services/paymentService';

interface DashboardScreenProps {
  properties: Property[];
  favorites: string[];
  unreadNotificationsCount: number;
  onNavigateToHome: () => void;
  onNavigateToProfile: () => void;
  onNavigateToFavorites: () => void;
  onNavigateToNotifications: () => void;
  onNavigateToAdvertise: () => void;
  onPropertyPress: (property: Property) => void;
}

const { width } = Dimensions.get('window');

export default function DashboardScreen({
  properties,
  favorites,
  unreadNotificationsCount,
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToFavorites,
  onNavigateToNotifications,
  onNavigateToAdvertise,
  onPropertyPress,
}: DashboardScreenProps) {
  const currentUser = auth.currentUser;
  const userName = currentUser?.displayName || 'Usuário';
  const [activeSubscription, setActiveSubscription] = useState<Subscription | null>(null);
  const [loadingSubscription, setLoadingSubscription] = useState(true);

  // Carregar assinatura ativa ao montar
  useEffect(() => {
    loadActiveSubscription();
  }, []);

  const loadActiveSubscription = async () => {
    try {
      if (!currentUser?.uid) return;
      const subs = await getActiveSubscriptions(currentUser.uid);
      if (subs.length > 0) {
        // Pegar a assinatura mais recente
        setActiveSubscription(subs[0]);
      }
    } catch (error) {
      console.error('Erro ao carregar assinatura ativa:', error);
    } finally {
      setLoadingSubscription(false);
    }
  };

  // Featured properties
  const featuredProperties = useMemo(
    () => properties.filter(p => p.featured).slice(0, 3),
    [properties]
  );

  // Properties by type count
  const propertyStats = useMemo(() => {
    const stats = {
      venda: 0,
      aluguel: 0,
      temporada: 0,
    };
    properties.forEach(p => {
      if (p.priceType in stats) {
        stats[p.priceType as keyof typeof stats]++;
      }
    });
    return stats;
  }, [properties]);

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

  const getPlanLabel = (planId: string) => {
    const labels: Record<string, string> = {
      basic: 'Plano Basic',
      impulsionar: 'Plano Impulsionar',
      comercial: 'Plano Comercial',
    };
    return labels[planId] || 'Assinatura Ativa';
  };

  const getPlanColor = (planId: string) => {
    const colors: Record<string, string> = {
      basic: '#3B82F6',
      impulsionar: '#F59E0B',
      comercial: '#8B5CF6',
    };
    return colors[planId] || '#6366F1';
  };

  const getEndDateLabel = (endDate: Date) => {
    const today = new Date();
    const daysLeft = Math.ceil(
      (endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysLeft < 0) return 'Expirada';
    if (daysLeft === 0) return 'Expira hoje';
    if (daysLeft === 1) return 'Expira amanhã';
    return `${daysLeft} dias restantes`;
  };

  const renderSubscriptionWidget = () => {
    if (loadingSubscription) {
      return (
        <View style={styles.subscriptionWidget}>
          <ActivityIndicator size="small" color="#6366F1" />
        </View>
      );
    }

    if (!activeSubscription) {
      return (
        <TouchableOpacity style={styles.subscriptionWidgetEmpty} onPress={onNavigateToAdvertise}>
          <Zap size={20} color="#8B5CF6" />
          <View style={{ flex: 1 }}>
            <Text style={styles.subscriptionWidgetTitle}>Nenhuma Assinatura Ativa</Text>
            <Text style={styles.subscriptionWidgetSubtitle}>Contratar um plano para impulsar seus anúncios</Text>
          </View>
          <ArrowRight size={16} color="#8B5CF6" />
        </TouchableOpacity>
      );
    }

    const planColor = getPlanColor(activeSubscription.planId);
    const endDateLabel = getEndDateLabel(activeSubscription.endDate);
    const daysLeft = Math.ceil(
      (activeSubscription.endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
    const isExpiringSoon = daysLeft <= 7 && daysLeft >= 0;

    return (
      <TouchableOpacity style={[styles.subscriptionWidget, { borderLeftColor: planColor }]} onPress={onNavigateToAdvertise}>
        <View style={[styles.subscriptionIconContainer, { backgroundColor: `${planColor}15` }]}>
          <CheckCircle size={20} color={planColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.subscriptionWidgetTitle}>{getPlanLabel(activeSubscription.planId)}</Text>
          <Text style={[styles.subscriptionWidgetSubtitle, { color: isExpiringSoon ? '#EF4444' : '#6B7280' }]}>
            {endDateLabel}
          </Text>
        </View>
        {isExpiringSoon && (
          <View style={styles.expiringBadge}>
            <Clock size={12} color="#FFFFFF" />
          </View>
        )}
        <ArrowRight size={16} color="#9CA3AF" />
      </TouchableOpacity>
    );
  };

  const renderStatCard = (
    icon: React.ReactNode,
    title: string,
    value: string | number,
    color: string,
    onPress: () => void
  ) => (
    <TouchableOpacity style={[styles.statCard, { borderLeftColor: color }]} onPress={onPress}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
        {icon}
      </View>
      <View style={styles.statContent}>
        <Text style={styles.statTitle}>{title}</Text>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
      </View>
      <ArrowRight size={16} color="#9CA3AF" />
    </TouchableOpacity>
  );

  const renderPropertyCard = (property: Property) => (
    <TouchableOpacity
      key={property.id}
      style={styles.propertyCard}
      onPress={() => onPropertyPress(property)}
    >
      <View style={styles.propertyImageContainer}>
        <Image source={{ uri: property.images[0] }} style={styles.propertyImage} />
        <View style={[styles.propertyBadge, { backgroundColor: getTypeColor(property.priceType) }]}>
          <Text style={styles.propertyBadgeText}>{getTypeLabel(property.priceType)}</Text>
        </View>
      </View>
      <View style={styles.propertyInfo}>
        <Text style={styles.propertyTitle} numberOfLines={2}>
          {property.title}
        </Text>
        <Text style={styles.propertyPrice}>{formatPrice(property.price, property.priceType)}</Text>
        <View style={styles.propertyMeta}>
          <View style={styles.metaItem}>
            <Bed size={12} color="#6B7280" />
            <Text style={styles.metaText}>{property.bedrooms}</Text>
          </View>
          <View style={styles.metaItem}>
            <Bath size={12} color="#6B7280" />
            <Text style={styles.metaText}>{property.bathrooms}</Text>
          </View>
          <View style={styles.metaItem}>
            <MapPin size={12} color="#6B7280" />
            <Text style={styles.metaText} numberOfLines={1}>
              {property.location.neighborhood}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.greeting}>Olá, {userName}! 👋</Text>
          <Text style={styles.subGreeting}>Bem-vindo ao Acessus Imóvel</Text>
        </View>
        <TouchableOpacity style={styles.profileButton} onPress={onNavigateToProfile}>
          <User size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Subscription Widget */}
        <View style={styles.subscriptionSection}>
          {renderSubscriptionWidget()}
        </View>

        {/* Stats Cards */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Seu Resumo</Text>
          <View style={styles.statsGrid}>
            {renderStatCard(
              <Heart size={20} color="#EF4444" />,
              'Favoritos',
              favorites.length,
              '#EF4444',
              onNavigateToFavorites
            )}
            {renderStatCard(
              <TrendingUp size={20} color="#3B82F6" />,
              'Total de Imóveis',
              properties.length,
              '#3B82F6',
              onNavigateToHome
            )}
            {renderStatCard(
              <Bell size={20} color="#F59E0B" />,
              'Notificações',
              unreadNotificationsCount,
              '#F59E0B',
              onNavigateToNotifications
            )}
          </View>
        </View>

        {/* Quick Filters */}
        <View style={styles.quickFiltersSection}>
          <Text style={styles.sectionTitle}>Filtros Rápidos</Text>
          <View style={styles.filterButtons}>
            <TouchableOpacity style={styles.filterButton} onPress={onNavigateToHome}>
              <Text style={styles.filterButtonText}>🏠 Vendas ({propertyStats.venda})</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.filterButton} onPress={onNavigateToHome}>
              <Text style={styles.filterButtonText}>🔑 Aluguel ({propertyStats.aluguel})</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.filterButton} onPress={onNavigateToHome}>
              <Text style={styles.filterButtonText}>📅 Temporada ({propertyStats.temporada})</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.filterButton} onPress={onNavigateToHome}>
              <Text style={styles.filterButtonText}>✨ Todos os Imóveis</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Featured Properties */}
        {featuredProperties.length > 0 && (
          <View style={styles.featuredSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Destaques</Text>
              <TouchableOpacity onPress={onNavigateToHome}>
                <Text style={styles.viewAllLink}>Ver todos</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              contentContainerStyle={styles.featuredScroll}
            >
              {featuredProperties.map(property => (
                <TouchableOpacity
                  key={property.id}
                  style={styles.featuredCard}
                  onPress={() => onPropertyPress(property)}
                >
                  <Image
                    source={{ uri: property.images[0] }}
                    style={styles.featuredImage}
                  />
                  <View style={styles.featuredOverlay}>
                    <View style={[styles.featuredBadge, { backgroundColor: getTypeColor(property.priceType) }]}>
                      <Star size={14} color="#FFFFFF" fill="#FFFFFF" />
                      <Text style={styles.featuredBadgeText}>Destaque</Text>
                    </View>
                  </View>
                  <View style={styles.featuredInfo}>
                    <Text style={styles.featuredTitle} numberOfLines={2}>
                      {property.title}
                    </Text>
                    <Text style={styles.featuredPrice}>
                      {formatPrice(property.price, property.priceType)}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Recent Properties */}
        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Imóveis Recentes</Text>
            <TouchableOpacity onPress={onNavigateToHome}>
              <Text style={styles.viewAllLink}>Ver todos</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.propertyList}>
            {properties.slice(0, 4).map(renderPropertyCard)}
          </View>
        </View>

        {/* CTA Buttons */}
        <View style={styles.ctaSection}>
          <TouchableOpacity style={styles.ctaButton} onPress={onNavigateToHome}>
            <Home size={20} color="#FFFFFF" />
            <Text style={styles.ctaButtonText}>Explorar Mais Imóveis</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.ctaButton, styles.ctaButtonSecondary]} onPress={onNavigateToFavorites}>
            <Heart size={20} color="#1E3A8A" />
            <Text style={styles.ctaButtonTextSecondary}>Meus Favoritos</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.spacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#0c61b2',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerContent: {
    flex: 1,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subGreeting: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  profileButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 10,
    marginLeft: 16,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewAllLink: {
    color: '#0c61b2',
    fontWeight: '600',
    fontSize: 14,
  },
  statsSection: {
    marginBottom: 24,
  },
  statsGrid: {
    gap: 12,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statContent: {
    flex: 1,
  },
  statTitle: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 2,
  },
  quickFiltersSection: {
    marginBottom: 24,
  },
  filterButtons: {
    gap: 8,
  },
  filterButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
  },
  featuredSection: {
    marginBottom: 24,
  },
  featuredScroll: {
    paddingRight: 24,
    gap: 12,
  },
  featuredCard: {
    width: 280,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  featuredImage: {
    width: '100%',
    height: 160,
    resizeMode: 'cover',
  },
  featuredOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  featuredBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  featuredInfo: {
    padding: 12,
  },
  featuredTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 6,
    lineHeight: 18,
  },
  featuredPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  recentSection: {
    marginBottom: 24,
  },
  propertyList: {
    gap: 12,
  },
  propertyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    overflow: 'hidden',
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  propertyImageContainer: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  propertyImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  propertyBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  propertyBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  propertyInfo: {
    flex: 1,
    padding: 10,
    justifyContent: 'space-between',
  },
  propertyTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  propertyPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1E3A8A',
    marginBottom: 6,
  },
  propertyMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  metaText: {
    fontSize: 11,
    color: '#6B7280',
  },
  ctaSection: {
    gap: 10,
    marginBottom: 20,
  },
  ctaButton: {
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  ctaButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
  ctaButtonSecondary: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#1E3A8A',
  },
  ctaButtonTextSecondary: {
    color: '#1E3A8A',
    fontWeight: '600',
    fontSize: 16,
  },
  spacer: {
    height: 20,
  },
  subscriptionSection: {
    marginBottom: 20,
  },
  subscriptionWidget: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#6366F1',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  subscriptionWidgetEmpty: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#8B5CF6',
    borderStyle: 'dashed',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  subscriptionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F615',
  },
  subscriptionWidgetTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  subscriptionWidgetSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  expiringBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 6,
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
