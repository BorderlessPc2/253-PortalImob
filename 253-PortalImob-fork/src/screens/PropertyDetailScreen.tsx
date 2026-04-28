import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Linking,
  Share,
} from 'react-native';
import { 
  ArrowLeft, 
  Heart, 
  Share2, 
  MapPin, 
  Phone, 
  Mail, 
  MessageCircle,
  Bed,
  Bath,
  Square,
  Car,
  Wifi,
  Shield,
  Home,
  Star
} from 'lucide-react-native';
import { Property } from '../types';
import AlertModal from '../components/AlertModal';
import ReviewsSection from '../components/ReviewsSection';

interface PropertyDetailScreenProps {
  property: Property;
  onBack: () => void;
  onToggleFavorite: (propertyId: string) => void;
  isFavorite: boolean;
}

const { width } = Dimensions.get('window');

export default function PropertyDetailScreen({ 
  property, 
  onBack, 
  onToggleFavorite, 
  isFavorite 
}: PropertyDetailScreenProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [shareErrorModal, setShareErrorModal] = useState({
    visible: false,
    title: '',
    message: '',
  });

  const handleCall = () => {
    Linking.openURL(`tel:${property.contact.phone}`);
  };

  const handleWhatsApp = () => {
    const message = `Olá! Tenho interesse no imóvel: ${property.title}`;
    const url = `whatsapp://send?phone=${property.contact.whatsapp}&text=${encodeURIComponent(message)}`;
    Linking.openURL(url);
  };

  const handleEmail = () => {
    const subject = `Interesse no imóvel: ${property.title}`;
    const body = `Olá,\n\nTenho interesse no imóvel "${property.title}" localizado em ${property.location.neighborhood}, ${property.location.city}.\n\nGostaria de mais informações.\n\nAtenciosamente.`;
    const url = `mailto:${property.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    Linking.openURL(url);
  };

  const handleShare = async () => {
    try {
      const shareMessage = `
🏡 ${property.title}

📍 ${property.location.neighborhood}, ${property.location.city}
💰 ${formatPrice(property.price, property.priceType)}

🛏️ ${property.bedrooms} quartos | 🚿 ${property.bathrooms} banheiros
📐 ${property.area}m² ${property.parkingSpaces > 0 ? `| 🚗 ${property.parkingSpaces} vagas` : ''}

${property.description}

📞 Contato: ${property.contact.name}
📱 ${property.contact.phone}
      `.trim();

      const result = await Share.share({
        message: shareMessage,
        title: property.title,
      });

      if (result.action === Share.sharedAction) {
        console.log('Imóvel compartilhado com sucesso');
      }
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
      setShareErrorModal({
        visible: true,
        title: 'Erro',
        message: 'Não foi possível compartilhar o imóvel',
      });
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

  return (
    <View style={styles.container}>
      {/* Header com Imagem */}
      <View style={styles.imageContainer}>
        <ScrollView 
          horizontal 
          pagingEnabled 
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => {
            const index = Math.round(event.nativeEvent.contentOffset.x / width);
            setCurrentImageIndex(index);
          }}
        >
          {property.images.map((image, index) => (
            <Image key={index} source={{ uri: image }} style={styles.propertyImage} />
          ))}
        </ScrollView>
        
        {/* Indicadores de Imagem */}
        {property.images.length > 1 && (
          <View style={styles.imageIndicators}>
            {property.images.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.indicator,
                  index === currentImageIndex && styles.activeIndicator,
                ]}
              />
            ))}
          </View>
        )}

        {/* Botões do Header */}
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.headerButton} onPress={onBack}>
            <ArrowLeft size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.rightButtons}>
            <TouchableOpacity 
              style={styles.headerButton} 
              onPress={() => onToggleFavorite(property.id)}
            >
              <Heart 
                size={24} 
                color="#FFFFFF" 
                fill={isFavorite ? "#EF4444" : "none"}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerButton} onPress={handleShare}>
              <Share2 size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Badge de Tipo */}
        <View style={[styles.typeBadge, { backgroundColor: getTypeColor(property.priceType) }]}>
          <Text style={styles.typeBadgeText}>{getTypeLabel(property.priceType)}</Text>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Informações Principais */}
        <View style={styles.mainInfo}>
          <Text style={styles.title}>{property.title}</Text>
          <Text style={styles.price}>{formatPrice(property.price, property.priceType)}</Text>
          
          <View style={styles.locationContainer}>
            <MapPin size={16} color="#6B7280" />
            <Text style={styles.location}>
              {property.location.address}, {property.location.neighborhood}, {property.location.city}
            </Text>
          </View>
        </View>

        {/* Características */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Características</Text>
          <View style={styles.characteristics}>
            <View style={styles.characteristicItem}>
              <Bed size={20} color="#1E3A8A" />
              <Text style={styles.characteristicText}>{property.bedrooms} quartos</Text>
            </View>
            <View style={styles.characteristicItem}>
              <Bath size={20} color="#1E3A8A" />
              <Text style={styles.characteristicText}>{property.bathrooms} banheiros</Text>
            </View>
            <View style={styles.characteristicItem}>
              <Square size={20} color="#1E3A8A" />
              <Text style={styles.characteristicText}>{property.area}m²</Text>
            </View>
            <View style={styles.characteristicItem}>
              <Car size={20} color="#1E3A8A" />
              <Text style={styles.characteristicText}>{property.parkingSpaces} vagas</Text>
            </View>
          </View>
        </View>

        {/* Descrição */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Descrição</Text>
          <Text style={styles.description}>{property.description}</Text>
        </View>

        {/* Amenidades */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Amenidades</Text>
          <View style={styles.amenities}>
            {property.amenities.map((amenity, index) => (
              <View key={index} style={styles.amenityItem}>
                <Star size={16} color="#1E3A8A" />
                <Text style={styles.amenityText}>{amenity}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Informações do Condomínio */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Condomínio</Text>
          <View style={styles.condominiumInfo}>
            <View style={styles.condominiumItem}>
              <Home size={20} color="#1E3A8A" />
              <Text style={styles.condominiumText}>{property.condominium.name}</Text>
            </View>
            <View style={styles.condominiumItem}>
              <Shield size={20} color="#1E3A8A" />
              <Text style={styles.condominiumText}>
                Condomínio: R$ {property.condominium.value.toLocaleString('pt-BR')}/mês
              </Text>
            </View>
          </View>
        </View>

        {/* Contato */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contato</Text>
          <View style={styles.contactInfo}>
            <Text style={styles.contactName}>{property.contact.name}</Text>
            <Text style={styles.contactPhone}>{property.contact.phone}</Text>
            <Text style={styles.contactEmail}>{property.contact.email}</Text>
          </View>
          
          <View style={styles.contactButtons}>
            <TouchableOpacity style={styles.contactButton} onPress={handleCall}>
              <Phone size={20} color="#FFFFFF" />
              <Text style={styles.contactButtonText}>Ligar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.contactButton, styles.whatsappButton]} onPress={handleWhatsApp}>
              <MessageCircle size={20} color="#FFFFFF" />
              <Text style={styles.contactButtonText}>WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.contactButton} onPress={handleEmail}>
              <Mail size={20} color="#FFFFFF" />
              <Text style={styles.contactButtonText}>Email</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Reviews Section */}
        <ReviewsSection propertyId={property.id} />

        <View style={styles.spacer} />
      </ScrollView>

      {/* Modal de Erro ao Compartilhar */}
      <AlertModal
        visible={shareErrorModal.visible}
        title={shareErrorModal.title}
        message={shareErrorModal.message}
        onClose={() => setShareErrorModal({ visible: false, title: '', message: '' })}
        type="error"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  imageContainer: {
    height: 300,
    position: 'relative',
  },
  propertyImage: {
    width: width,
    height: 300,
    resizeMode: 'cover',
  },
  imageIndicators: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  activeIndicator: {
    backgroundColor: '#FFFFFF',
  },
  headerButtons: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  headerButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 8,
    padding: 10,
  },
  rightButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  typeBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  typeBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  mainInfo: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    lineHeight: 32,
  },
  price: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E3A8A',
    marginBottom: 12,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  location: {
    flex: 1,
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  characteristics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  characteristicItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    marginBottom: 12,
  },
  characteristicText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
  },
  amenities: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    marginBottom: 8,
  },
  amenityText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#4B5563',
  },
  condominiumInfo: {
    gap: 12,
  },
  condominiumItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  condominiumText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#4B5563',
    flex: 1,
  },
  contactInfo: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 16,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  contactPhone: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 4,
  },
  contactEmail: {
    fontSize: 14,
    color: '#4B5563',
  },
  contactButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  contactButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#1E3A8A',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  whatsappButton: {
    backgroundColor: '#25D366',
  },
  contactButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  spacer: {
    height: 40,
  },
});
