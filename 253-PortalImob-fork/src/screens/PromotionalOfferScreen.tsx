import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Gift, Clock, CheckCircle, Star, Calendar, Zap } from 'lucide-react-native';
import AlertModal from '../components/AlertModal';

interface PromotionalOfferScreenProps {
  advertiserType: 'corretor' | 'imobiliaria' | 'incorporadora';
  onAcceptOffer: () => void;
  onSkipOffer: () => void;
  onBack: () => void;
}

export default function PromotionalOfferScreen({ 
  advertiserType, 
  onAcceptOffer, 
  onSkipOffer, 
  onBack 
}: PromotionalOfferScreenProps) {
  const [timeRemaining, setTimeRemaining] = useState(15 * 60); // 15 minutos em segundos
  const [isEligible, setIsEligible] = useState(true);
  const [acceptModal, setAcceptModal] = useState(false);
  const [skipModal, setSkipModal] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          setIsEligible(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getOfferDetails = () => {
    switch (advertiserType) {
      case 'corretor':
        return {
          freeAds: 3,
          days: 60,
          color: '#3B82F6',
          icon: Star,
          benefits: [
            '3 anúncios gratuitos por 60 dias',
            'Ferramentas de gestão incluídas',
            'Relatórios de performance',
            'Suporte prioritário'
          ]
        };
      case 'imobiliaria':
        return {
          freeAds: 10,
          days: 60,
          color: '#10B981',
          icon: Gift,
          benefits: [
            '10 anúncios gratuitos por 60 dias',
            'Painel administrativo completo',
            'Gestão de equipe incluída',
            'Relatórios avançados'
          ]
        };
      case 'incorporadora':
        return {
          freeAds: 'Ilimitados',
          days: 60,
          color: '#F59E0B',
          icon: Zap,
          benefits: [
            'Anúncios ilimitados por 60 dias',
            'Ferramentas avançadas de marketing',
            'Suporte dedicado 24/7',
            'Integração com CRM'
          ]
        };
      default:
        return {
          freeAds: 3,
          days: 60,
          color: '#3B82F6',
          icon: Star,
          benefits: []
        };
    }
  };

  const offerDetails = getOfferDetails();
  const IconComponent = offerDetails.icon;

  const handleAcceptOffer = () => {
    setAcceptModal(true);
  };

  const handleSkipOffer = () => {
    setSkipModal(true);
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <View style={styles.logoBackground}>
              <Text style={styles.logoText}>acessus</Text>
            </View>
          </View>
          <Text style={styles.welcomeText}>Oferta Especial!</Text>
          <Text style={styles.subtitleText}>
            Aproveite esta oportunidade única
          </Text>
        </View>


        {/* Timer */}
        {isEligible && (
          <View style={styles.timerContainer}>
            <Clock size={20} color="#EF4444" />
            <Text style={styles.timerText}>
              Oferta expira em: {formatTime(timeRemaining)}
            </Text>
          </View>
        )}

        {/* Offer Card */}
        <View style={styles.offerContainer}>
          <View style={[styles.offerHeader, { backgroundColor: offerDetails.color }]}>
            <IconComponent size={32} color="#FFFFFF" />
            <Text style={styles.offerTitle}>60 Dias Grátis!</Text>
            <Text style={styles.offerSubtitle}>
              {offerDetails.freeAds} anúncios gratuitos
            </Text>
          </View>

          <View style={styles.offerContent}>
            <Text style={styles.offerDescription}>
              Como {advertiserType === 'corretor' ? 'corretor' : 
                   advertiserType === 'imobiliaria' ? 'imobiliária' : 'incorporadora'}, 
              você tem direito a uma oferta especial de lançamento!
            </Text>

            <View style={styles.benefitsContainer}>
              <Text style={styles.benefitsTitle}>O que você ganha:</Text>
              {offerDetails.benefits.map((benefit, index) => (
                <View key={index} style={styles.benefitItem}>
                  <CheckCircle size={20} color="#10B981" />
                  <Text style={styles.benefitText}>{benefit}</Text>
                </View>
              ))}
            </View>

            <View style={styles.valueContainer}>
              <Text style={styles.valueLabel}>Valor normal:</Text>
              <Text style={styles.valuePrice}>R$ 297/mês</Text>
              <Text style={styles.valueFree}>Você paga: R$ 0,00</Text>
            </View>
          </View>
        </View>

        {/* Features */}
        <View style={styles.featuresContainer}>
          <Text style={styles.featuresTitle}>Recursos Inclusos</Text>
          
          <View style={styles.featureGrid}>
            <View style={styles.featureItem}>
              <Calendar size={24} color="#1E3A8A" />
              <Text style={styles.featureTitle}>Gestão de Anúncios</Text>
              <Text style={styles.featureDescription}>
                Crie e gerencie seus anúncios com facilidade
              </Text>
            </View>
            
            <View style={styles.featureItem}>
              <Star size={24} color="#1E3A8A" />
              <Text style={styles.featureTitle}>Destaque Premium</Text>
              <Text style={styles.featureDescription}>
                Seus anúncios aparecem primeiro nas buscas
              </Text>
            </View>
            
            <View style={styles.featureItem}>
              <Zap size={24} color="#1E3A8A" />
              <Text style={styles.featureTitle}>Ferramentas Avançadas</Text>
              <Text style={styles.featureDescription}>
                Relatórios e analytics para otimizar vendas
              </Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.acceptButton, { backgroundColor: offerDetails.color }]}
            onPress={handleAcceptOffer}
            disabled={!isEligible}
          >
            <Text style={styles.acceptButtonText}>
              Aceitar Oferta Grátis
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkipOffer}
          >
            <Text style={styles.skipButtonText}>
              Pular Oferta
            </Text>
          </TouchableOpacity>
        </View>

        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>Voltar</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Accept Offer Modal */}
      <AlertModal
        visible={acceptModal}
        title="Oferta Aceita!"
        message="Parabéns! Você ganhou acesso gratuito aos nossos serviços por 60 dias."
        onClose={() => setAcceptModal(false)}
        onConfirm={() => {
          setAcceptModal(false);
          onAcceptOffer();
        }}
        type="success"
      />

      {/* Skip Offer Modal */}
      <AlertModal
        visible={skipModal}
        title="Pular Oferta"
        message="Tem certeza que deseja pular esta oferta especial? Você não poderá aproveitá-la novamente."
        onClose={() => setSkipModal(false)}
        onConfirm={() => {
          setSkipModal(false);
          onSkipOffer();
        }}
        type="warning"
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 30,
  },
  logoContainer: {
    marginBottom: 20,
  },
  logoBackground: {
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  progressContainer: {
    marginBottom: 20,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#1E3A8A',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  timerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
    marginLeft: 8,
  },
  offerContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  offerHeader: {
    padding: 24,
    alignItems: 'center',
  },
  offerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 12,
    marginBottom: 4,
  },
  offerSubtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  offerContent: {
    padding: 24,
  },
  offerDescription: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    marginBottom: 20,
    textAlign: 'center',
  },
  benefitsContainer: {
    marginBottom: 20,
  },
  benefitsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  benefitText: {
    fontSize: 16,
    color: '#374151',
    marginLeft: 12,
    flex: 1,
  },
  valueContainer: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  valueLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  valuePrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6B7280',
    textDecorationLine: 'line-through',
    marginBottom: 4,
  },
  valueFree: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10B981',
  },
  featuresContainer: {
    marginBottom: 30,
  },
  featuresTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  featureGrid: {
    gap: 16,
  },
  featureItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 12,
    marginBottom: 8,
  },
  featureDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  actionsContainer: {
    marginBottom: 20,
  },
  acceptButton: {
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  acceptButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  skipButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  skipButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '500',
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  backButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '500',
  },
});
