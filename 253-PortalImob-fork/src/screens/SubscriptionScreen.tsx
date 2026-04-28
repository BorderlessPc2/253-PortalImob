import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Image,
  Linking,
} from 'react-native';
import { CheckCircle, X } from 'lucide-react-native';
import { auth } from '../../firebase';
import { updateUserRole } from '../services/userService';
import { 
  createPaymentPreference, 
  openMercadoPagoCheckout,
  createSubscription,
  checkPaymentStatus,
  updateSubscriptionStatus,
} from '../services/paymentService';
import { PaymentPeriod, UserRole } from '../types';
import { useToast } from '../contexts/ToastContext';

interface SubscriptionScreenProps {
  onSubscribeSuccess: () => void;
  onBack: () => void;
}

interface PlanFeature {
  text: string;
  included: boolean;
}

interface Plan {
  id: 'basic' | 'impulsionar' | 'comercial';
  title: string;
  priceMonth: string;
  priceYear: string;
  color: string;
  features: PlanFeature[];
}

export default function SubscriptionScreen({ onSubscribeSuccess, onBack }: SubscriptionScreenProps) {
  const { showSuccess, showError, showInfo } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'basic' | 'impulsionar' | 'comercial' | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<PaymentPeriod>('monthly');
  const [pendingSubscription, setPendingSubscription] = useState<{
    id: string;
    planId: 'basic' | 'impulsionar' | 'comercial';
    period: PaymentPeriod;
  } | null>(null);

  const plans: Plan[] = [
    {
      id: 'basic',
      title: 'PLANO BASIC',
      priceMonth: 'R$ 49,90',
      priceYear: 'R$ 419,16',
      color: '#F97316', // Laranja
      features: [
        { text: 'Relevância Mundial', included: true },
        { text: 'Gestão de Anúncio', included: true },
        { text: 'Suporte por e-mail', included: false },
        { text: 'Visto no Buscador', included: false },
        { text: 'Visto em Carrossel aleatório', included: false },
        { text: 'Visto em Destaque aleatório', included: false },
      ],
    },
    {
      id: 'impulsionar',
      title: 'PLANO IMPULSIONAR',
      priceMonth: 'R$ 69,90',
      priceYear: 'R$ 587,16',
      color: '#9333EA', // Roxo
      features: [
        { text: 'Relevância Mundial', included: true },
        { text: 'Gestão de Anúncio', included: true },
        { text: 'Suporte por e-mail', included: true },
        { text: 'Visto no Buscador', included: true },
        { text: 'Visto em Carrossel aleatório', included: true },
        { text: 'Visto em Destaque aleatório', included: true },
      ],
    },
    {
      id: 'comercial',
      title: 'PUBLI COMERCIAL',
      priceMonth: 'R$ 299,90',
      priceYear: 'R$ 2.519,16',
      color: '#2563EB', // Azul
      features: [
        { text: 'Relevância Mundial', included: true },
        { text: 'Suporte por e-mail', included: true },
        { text: 'Visto no Acessus Shopping', included: true },
        { text: 'Visto em Carrossel aleatório', included: true },
      ],
    },
  ];

  // Valores dos planos em centavos
  const planPrices: Record<string, { monthly: number; yearly: number }> = {
    basic: { monthly: 4990, yearly: 41916 },
    impulsionar: { monthly: 6990, yearly: 58716 },
    comercial: { monthly: 29990, yearly: 251916 },
  };

  // Listener para deep links de retorno do pagamento
  useEffect(() => {
    const handleDeepLink = async (url: string) => {
      if (url.includes('payment/success')) {
        // Extrair payment_id da URL se disponível
        const urlParams = new URLSearchParams(url.split('?')[1] || '');
        const paymentId = urlParams.get('payment_id');

        const planId = selectedPlan ?? pendingSubscription?.planId;
        const subscriptionId = pendingSubscription?.id;

        if (paymentId && subscriptionId && planId) {
          try {
            setIsLoading(true);
            const paymentStatus = await checkPaymentStatus(paymentId);

            await updateSubscriptionStatus(subscriptionId, paymentStatus, paymentId);
            
            if (paymentStatus === 'approved') {
              const currentUser = auth.currentUser;
              if (currentUser) {
                // Atualizar role do usuário
                const roleMap: Record<'basic' | 'impulsionar' | 'comercial', UserRole> = {
                  'basic': 'basico',
                  'impulsionar': 'impulsionar',
                  'comercial': 'comercial',
                };
                const role: UserRole = roleMap[planId] || 'basico';
                await updateUserRole(currentUser.uid, role);
                setPendingSubscription(null);
                
                showSuccess('Pagamento aprovado! Sua assinatura foi ativada com sucesso!');
                setTimeout(onSubscribeSuccess, 1500);
              }
            } else {
              showInfo('Seu pagamento está sendo processado. Você receberá uma confirmação em breve.');
            }
          } catch (error) {
            console.error('Erro ao processar pagamento:', error);
            showError('Não foi possível verificar o status do pagamento.');
          } finally {
            setIsLoading(false);
          }
        } else if (paymentId) {
          showInfo('Pagamento recebido, mas não foi possível localizar a assinatura localmente. Tente abrir o app novamente.');
        }
      } else if (url.includes('payment/failure')) {
        showError('O pagamento não foi concluído. Tente novamente quando estiver pronto.');
        setIsLoading(false);
      } else if (url.includes('payment/pending')) {
        showInfo('Seu pagamento está sendo processado. Você receberá uma confirmação em breve.');
        setIsLoading(false);
      }
    };

    // Listener para deep links
    const subscription = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    // Verificar se o app foi aberto via deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [selectedPlan, pendingSubscription, onSubscribeSuccess]);

  const handleCardPress = async (planId: 'basic' | 'impulsionar' | 'comercial') => {
    setSelectedPlan(planId);
    // Delay pequeno para garantir que o estado foi atualizado
    setTimeout(() => {
      handleSubscribeInternal(planId);
    }, 0);
  };

  const handleSubscribe = async () => {
    if (!selectedPlan) {
      showInfo('Por favor, selecione um plano para continuar');
      return;
    }

    handleSubscribeInternal(selectedPlan);
  };

  const handleSubscribeInternal = async (planId: 'basic' | 'impulsionar' | 'comercial') => {
    setIsLoading(true);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        showError('Você precisa estar logado para assinar');
        setIsLoading(false);
        return;
      }

      // Obter dados do usuário
      const userEmail = currentUser.email || '';
      const userName = currentUser.displayName || undefined;

      // Criar assinatura no Firestore
      const price = selectedPeriod === 'monthly' 
        ? planPrices[planId].monthly 
        : planPrices[planId].yearly;

      const subscriptionId = await createSubscription(
        currentUser.uid,
        planId,
        selectedPeriod,
        price
      );

      setPendingSubscription({
        id: subscriptionId,
        planId,
        period: selectedPeriod,
      });

      // Criar preferência de pagamento no Mercado Pago
      // Passar subscriptionId para incluir no external_reference
      const preference = await createPaymentPreference(
        planId,
        selectedPeriod,
        userEmail,
        userName,
        currentUser.uid,
        subscriptionId
      );

      // Salvar subscriptionId na preferência (através do external_reference)
      // Isso será usado no webhook para atualizar a assinatura

      // Abrir checkout do Mercado Pago
      await openMercadoPagoCheckout(preference.id, false); // false = produção, true = sandbox
      
      // O loading será desativado quando o deep link retornar
    } catch (error: any) {
      setIsLoading(false);
      console.error('Erro ao processar pagamento:', error);
      showError(error.message || 'Não foi possível processar sua assinatura. Tente novamente.');
    }
  };

  const getSelectedPrice = () => {
    if (!selectedPlan) return null;
    return selectedPeriod === 'monthly' 
      ? plans.find(p => p.id === selectedPlan)?.priceMonth
      : plans.find(p => p.id === selectedPlan)?.priceYear;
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
            <Image
              source={require('../../assets/images/01.1.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
            <Text style={styles.logoText}>acessus</Text>
          </View>
          <Text style={styles.welcomeText}>Escolha seu plano</Text>
          <Text style={styles.subtitleText}>
            Selecione o plano ideal para seus anúncios
          </Text>
        </View>

        {/* Period Selection */}
        <View style={styles.periodSelector}>
          <TouchableOpacity
            style={[
              styles.periodButton,
              selectedPeriod === 'monthly' && styles.periodButtonActive
            ]}
            onPress={() => setSelectedPeriod('monthly')}
          >
            <Text style={[
              styles.periodButtonText,
              selectedPeriod === 'monthly' && styles.periodButtonTextActive
            ]}>
              Mensal
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.periodButton,
              selectedPeriod === 'yearly' && styles.periodButtonActive
            ]}
            onPress={() => setSelectedPeriod('yearly')}
          >
            <Text style={[
              styles.periodButtonText,
              selectedPeriod === 'yearly' && styles.periodButtonTextActive
            ]}>
              Anual
            </Text>
          </TouchableOpacity>
        </View>

        {/* Plans */}
        <View style={styles.plansContainer}>
          {plans.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            const displayPrice = selectedPeriod === 'monthly' 
              ? plan.priceMonth 
              : plan.priceYear;
            const displayPeriod = selectedPeriod === 'monthly' 
              ? 'Por Anúncio / mês' 
              : 'Por Anúncio / Ano';
            
            return (
              <TouchableOpacity
                key={plan.id}
                style={[
                  styles.planCard,
                  isSelected && [styles.planCardSelected, { borderColor: plan.color }],
                ]}
                onPress={() => handleCardPress(plan.id)}
              >
                <Text style={[styles.planTitle, { color: plan.color }]}>
                  {plan.title}
                </Text>
                
                <View style={styles.priceContainer}>
                  <View style={styles.priceRow}>
                    <Text style={styles.priceDisplay}>{displayPrice}</Text>
                    <Text style={styles.pricePeriod}>{displayPeriod}</Text>
                  </View>
                  {selectedPeriod === 'yearly' && (
                    <Text style={styles.savingsText}>
                      Economize {Math.round(((planPrices[plan.id].monthly * 12 - planPrices[plan.id].yearly) / (planPrices[plan.id].monthly * 12)) * 100)}% com o plano anual
                    </Text>
                  )}
                </View>

                <Text style={styles.paymentMethod}>PIX ou Cartão</Text>
                
                <View style={styles.featuresContainer}>
                  {plan.features.map((feature, index) => (
                    <View key={index} style={styles.featureItem}>
                      {feature.included ? (
                        <CheckCircle size={18} color="#10B981" />
                      ) : (
                        <X size={18} color="#EF4444" />
                      )}
                      <Text style={[
                        styles.featureText,
                        !feature.included && styles.featureTextDisabled
                      ]}>
                        {feature.text}
                      </Text>
                    </View>
                  ))}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>Voltar</Text>
        </TouchableOpacity>

        {/* Legal Text */}
        <Text style={styles.legalText}>
          Ao assinar, você concorda com nossos Termos de Uso e Política de Privacidade.
          A assinatura será cobrada mensalmente e pode ser cancelada a qualquer momento.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e9ef05',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    paddingBottom: 30,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  logoImage: {
    width: 60,
    height: 60,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: '600',
    color: '#4B83FF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 16,
    color: '#4B83FF',
    textAlign: 'center',
    lineHeight: 22,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
    gap: 8,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  periodButtonActive: {
    backgroundColor: '#4B83FF',
  },
  periodButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  periodButtonTextActive: {
    color: '#FFFFFF',
  },
  plansContainer: {
    marginBottom: 30,
  },
  planCard: {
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
  planCardSelected: {
    borderWidth: 3,
    shadowOpacity: 0.2,
    elevation: 8,
  },
  planTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  priceContainer: {
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  priceDisplay: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginRight: 8,
  },
  priceMonth: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginRight: 8,
  },
  priceYear: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginRight: 8,
  },
  pricePeriod: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  savingsText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  paymentMethod: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center',
  },
  featuresContainer: {
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  featureTextDisabled: {
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  announceButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  announceButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  subscribeContainer: {
    marginBottom: 12,
  },
  totalText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 12,
  },
  subscribeButton: {
    backgroundColor: '#4B83FF',
    borderRadius: 12,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: '#4B83FF',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  subscribeButtonDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
    elevation: 0,
  },
  subscribeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  backButton: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  backButtonText: {
    color: '#4B83FF',
    fontSize: 16,
    fontWeight: '500',
  },
  legalText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 16,
    marginBottom: 40,
  },
});
