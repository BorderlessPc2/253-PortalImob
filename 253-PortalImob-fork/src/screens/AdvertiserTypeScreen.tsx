import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { User, Building, Home } from 'lucide-react-native';

interface AdvertiserTypeScreenProps {
  onTypeSelected: (type: 'corretor' | 'imobiliaria' | 'incorporadora') => void;
  onBack: () => void;
}

export default function AdvertiserTypeScreen({ onTypeSelected, onBack }: AdvertiserTypeScreenProps) {
  const [selectedType, setSelectedType] = useState<'corretor' | 'imobiliaria' | 'incorporadora' | null>(null);

  const advertiserTypes = [
    {
      id: 'corretor' as const,
      title: 'Corretor',
      description: 'Profissional autônomo com CRECI',
      icon: User,
      color: '#3B82F6',
      benefits: [
        'Até 3 anúncios gratuitos',
        'Ferramentas de gestão',
        'Relatórios de performance'
      ]
    },
    {
      id: 'imobiliaria' as const,
      title: 'Imobiliária',
      description: 'Empresa do setor imobiliário',
      icon: Building,
      color: '#10B981',
      benefits: [
        'Até 10 anúncios gratuitos',
        'Painel administrativo',
        'Gestão de equipe'
      ]
    },
    {
      id: 'incorporadora' as const,
      title: 'Incorporadora',
      description: 'Empresa de construção e incorporação',
      icon: Home,
      color: '#F59E0B',
      benefits: [
        'Anúncios ilimitados',
        'Ferramentas avançadas',
        'Suporte prioritário'
      ]
    }
  ];

  const handleContinue = () => {
    if (selectedType) {
      onTypeSelected(selectedType);
    }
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
          <Text style={styles.welcomeText}>Anuncie Aqui</Text>
          <Text style={styles.subtitleText}>
            Escolha o tipo de anunciante para começar
          </Text>
        </View>

       

        {/* Advertiser Types */}
        <View style={styles.typesContainer}>
          {advertiserTypes.map((type) => {
            const IconComponent = type.icon;
            const isSelected = selectedType === type.id;
            
            return (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.typeCard,
                  isSelected && styles.typeCardSelected,
                  { borderColor: isSelected ? type.color : '#E5E7EB' }
                ]}
                onPress={() => setSelectedType(type.id)}
              >
                <View style={styles.typeHeader}>
                  <View style={[styles.typeIcon, { backgroundColor: type.color }]}>
                    <IconComponent size={24} color="#FFFFFF" />
                  </View>
                  <View style={styles.typeInfo}>
                    <Text style={styles.typeTitle}>{type.title}</Text>
                    <Text style={styles.typeDescription}>{type.description}</Text>
                  </View>
                </View>
                
                <View style={styles.benefitsContainer}>
                  <Text style={styles.benefitsTitle}>Benefícios:</Text>
                  {type.benefits.map((benefit, index) => (
                    <View key={index} style={styles.benefitItem}>
                      <View style={[styles.benefitDot, { backgroundColor: type.color }]} />
                      <Text style={styles.benefitText}>{benefit}</Text>
                    </View>
                  ))}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            !selectedType && styles.continueButtonDisabled
          ]}
          onPress={handleContinue}
          disabled={!selectedType}
        >
          <Text style={styles.continueButtonText}>
            Continuar
          </Text>
        </TouchableOpacity>

        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>Voltar</Text>
        </TouchableOpacity>
      </ScrollView>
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
    marginBottom: 30,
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
  typesContainer: {
    flex: 1,
    marginBottom: 30,
  },
  typeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  typeCardSelected: {
    shadowColor: '#1E3A8A',
    shadowOpacity: 0.2,
    elevation: 8,
  },
  typeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  typeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  typeInfo: {
    flex: 1,
  },
  typeTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  typeDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  benefitsContainer: {
    marginTop: 8,
  },
  benefitsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  benefitDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },
  benefitText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  continueButton: {
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#1E3A8A',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  continueButtonDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
    elevation: 0,
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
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
