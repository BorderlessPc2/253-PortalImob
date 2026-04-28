import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
} from 'react-native';
import {
  ArrowLeft,
  Bell,
  Settings,
  Bed,
  Bath,
  Square,
  MapPin,
  Trash2,
} from 'lucide-react-native';
import { Notification, Property } from '../types';

interface NotificationsScreenProps {
  notifications: Notification[];
  onBack: () => void;
  onNavigateToProfile: () => void;
  onPropertyPress: (property: Property) => void;
  onMarkAsRead: (notificationId: string) => void;
  onMarkAllAsRead: () => void;
  onDeleteNotification: (notificationId: string) => void;
}

export default function NotificationsScreen({
  notifications,
  onBack,
  onNavigateToProfile,
  onPropertyPress,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteNotification,
}: NotificationsScreenProps) {
  const unreadCount = notifications.filter(n => !n.read).length;

  const formatPrice = (price: number, type: string) => {
    if (type === 'venda') return `R$ ${price.toLocaleString('pt-BR')}`;
    if (type === 'aluguel') return `R$ ${price.toLocaleString('pt-BR')}/mês`;
    return `R$ ${price.toLocaleString('pt-BR')}/dia`;
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'venda':
        return '#10B981';
      case 'aluguel':
        return '#3B82F6';
      case 'temporada':
        return '#F59E0B';
      default:
        return '#6B7280';
    }
  };

  const formatDate = (date: Date) => {
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return 'Agora';
    if (minutes < 60) return `${minutes} min atrás`;
    if (hours < 24) return `${hours}h atrás`;
    if (days < 7) return `${days}d atrás`;
    return date.toLocaleDateString('pt-BR');
  };

  const renderNotificationItem = ({ item }: { item: Notification }) => (
    <TouchableOpacity
      style={[styles.notificationCard, !item.read && styles.unreadCard]}
      activeOpacity={0.85}
      onPress={() => {
        onMarkAsRead(item.id);
        onPropertyPress(item.property);
      }}
    >
      <View style={styles.notificationHeader}>
        <View style={styles.notificationInfo}>
          <View
            style={[
              styles.profileBadge,
              { backgroundColor: getTypeColor(item.property.priceType) },
            ]}
          >
            <Text style={styles.profileBadgeText}>{item.profileName}</Text>
          </View>
          {!item.read && <View style={styles.unreadDot} />}
        </View>

        <View style={styles.headerActions}>
          <Text style={styles.notificationTime}>
            {formatDate(item.createdAt)}
          </Text>
          <TouchableOpacity
            onPress={() => onDeleteNotification(item.id)}
            style={styles.deleteButton}
          >
            <Trash2 size={16} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.propertyPreview}>
        <Image
          source={{ uri: item.property.images[0] }}
          style={styles.propertyImage}
        />

        <View style={styles.propertyInfo}>
          <Text style={styles.propertyTitle} numberOfLines={1}>
            {item.property.title}
          </Text>

          <Text style={styles.propertyPrice}>
            {formatPrice(item.property.price, item.property.priceType)}
          </Text>

          <View style={styles.propertyDetails}>
            <View style={styles.detailItem}>
              <Bed size={12} color="#6B7280" />
              <Text style={styles.detailText}>
                {item.property.bedrooms}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Bath size={12} color="#6B7280" />
              <Text style={styles.detailText}>
                {item.property.bathrooms}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Square size={12} color="#6B7280" />
              <Text style={styles.detailText}>
                {item.property.area}m²
              </Text>
            </View>
          </View>

          <View style={styles.locationContainer}>
            <MapPin size={12} color="#6B7280" />
            <Text style={styles.locationText}>
              {item.property.location.neighborhood},{' '}
              {item.property.location.city}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Bell size={64} color="#E5E7EB" />
      <Text style={styles.emptyTitle}>Nenhuma notificação</Text>
      <Text style={styles.emptyDescription}>
        Configure seu perfil de imóvel para receber notificações personalizadas
      </Text>
      <TouchableOpacity
        style={styles.configureButton}
        onPress={onNavigateToProfile}
      >
        <Text style={styles.configureButtonText}>Configurar Perfil</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Notificações</Text>
        <View style={styles.headerRight}>
          {unreadCount > 0 && (
            <TouchableOpacity
              style={styles.markAllButton}
              onPress={onMarkAllAsRead}
            >
              <Text style={styles.markAllText}>Marcar todas</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.settingsButton}
            onPress={onNavigateToProfile}
          >
            <Settings size={24} color="#1F2937" />
          </TouchableOpacity>
        </View>
      </View>

      {notifications.length > 0 ? (
        <FlatList
          data={notifications}
          renderItem={renderNotificationItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          extraData={notifications}
        />
      ) : (
        renderEmptyState()
      )}
    </View>
  );
}

/* ================= STYLES ================= */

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
  backButton: { padding: 8 },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  markAllButton: { paddingHorizontal: 12, paddingVertical: 6 },
  markAllText: {
    fontSize: 14,
    color: '#0c61b2',
    fontWeight: '600',
  },
  settingsButton: { padding: 8 },
  listContainer: { paddingHorizontal: 24, paddingVertical: 16 },
  notificationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 4,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#0c61b2',
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  notificationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  profileBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0c61b2',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deleteButton: { padding: 4 },
  notificationTime: {
    fontSize: 12,
    color: '#6B7280',
  },
  propertyPreview: { flexDirection: 'row', gap: 12 },
  propertyImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
  },
  propertyInfo: { flex: 1 },
  propertyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  propertyPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A8A',
    marginBottom: 8,
  },
  propertyDetails: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#6B7280',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 12,
    color: '#6B7280',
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
  },
  emptyDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  configureButton: {
    backgroundColor: '#0c61b2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  configureButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
