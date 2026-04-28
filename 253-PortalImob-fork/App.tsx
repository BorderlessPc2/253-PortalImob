import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { onAuthStateChanged } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from './firebase';
import { ToastProvider, useToast } from './src/contexts/ToastContext';
import SplashScreen from './src/screens/SplashScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import HomeScreen from './src/screens/HomeScreen';
import PropertyDetailScreen from './src/screens/PropertyDetailScreen';
import FavoritesScreen from './src/screens/FavoritesScreen';
import AdvertisementFormScreen from './src/screens/AdvertisementFormScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SubscriptionScreen from './src/screens/SubscriptionScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import NotificationProfileScreen from './src/screens/NotificationProfileScreen';
import FinancingSimulatorScreen from './src/screens/FinancingSimulatorScreen';
import { TransactionHistoryScreen } from './src/screens/TransactionHistoryScreen';
import { Property, Notification, NotificationProfile } from './src/types';
import { saveAdvertisement, getActiveAdvertisements } from './src/services/advertisementService';
import {
  sendPropertyNotification,
  requestNotificationPermissions,
  initNotificationListeners,
} from './src/services/notificationService';

type Screen =
  | 'splash'
  | 'onboarding'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'dashboard'
  | 'home'
  | 'property-detail'
  | 'favorites'
  | 'advertisement-form'
  | 'profile'
  | 'settings'
  | 'subscription'
  | 'notifications'
  | 'notification-profile'
  | 'financing'
  | 'transaction-history';

const NOTIFICATION_PROFILES_KEY = 'notification_profiles'; 
const ONBOARDING_DONE_KEY = 'onboarding_done';

function AppContent() {
  const { showInfo, showSuccess } = useToast();
  const [currentScreen, setCurrentScreen] = useState<Screen>('splash');
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);
  const [splashDone, setSplashDone] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [advertiserType, setAdvertiserType] =
    useState<'corretor' | 'imobiliaria' | 'incorporadora' | null>(null);
  const [advertisementData, setAdvertisementData] = useState<any>(null);
  const [firebaseProperties, setFirebaseProperties] = useState<Property[]>([]);
  const [notificationProfiles, setNotificationProfiles] = useState<NotificationProfile[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // 🔔 Listeners de notificação
  useEffect(() => {
    const subscription = initNotificationListeners(
      notification => {
        console.log('Notificação recebida:', notification);
      },
      response => {
        const data = response.notification.request.content.data as any;
        if (data?.propertyId) {
          const property = firebaseProperties.find(p => p.id === data.propertyId);
          if (property) {
            setSelectedProperty(property);
            setCurrentScreen('property-detail');
          }
        }
      }
    );

    return () => subscription.remove();
  }, [firebaseProperties]);

  // 🔐 Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, user => {
      setIsAuthenticated(!!user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const loadOnboardingStatus = async () => {
      try {
        const stored = await AsyncStorage.getItem(ONBOARDING_DONE_KEY);
        setHasSeenOnboarding(stored === '1');
      } catch (error) {
        console.error('Erro ao carregar status do onboarding:', error);
        setHasSeenOnboarding(false);
      }
    };

    loadOnboardingStatus();
  }, []);

  useEffect(() => {
    if (currentScreen !== 'splash') return;
    if (!splashDone || hasSeenOnboarding === null) return;
    setCurrentScreen(hasSeenOnboarding ? 'login' : 'onboarding');
  }, [splashDone, hasSeenOnboarding, currentScreen]);

  const loadNotificationProfiles = async () => {
    try {
      const stored = await AsyncStorage.getItem(NOTIFICATION_PROFILES_KEY);
      if (stored) {
        setNotificationProfiles(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Erro ao carregar perfis de notificação:', error);
    }
  };

  const persistNotificationProfiles = async (profiles: NotificationProfile[]) => {
    try {
      await AsyncStorage.setItem(
        NOTIFICATION_PROFILES_KEY,
        JSON.stringify(profiles)
      );
    } catch (error) {
      console.error('Erro ao salvar perfis de notificação:', error);
      throw error;
    }
  };

  const saveNotificationProfiles = async (profiles: NotificationProfile[]) => {
    setNotificationProfiles(profiles);
    await persistNotificationProfiles(profiles);
  };

  // Buscar anúncios
  useEffect(() => {
    const loadAdvertisements = async () => {
      try {
        const advertisements = await getActiveAdvertisements();
        setFirebaseProperties(advertisements);
      } catch (error) {
        console.error('Erro ao carregar anúncios:', error);
      }
    };

    if (isAuthenticated) {
      loadAdvertisements();
      loadNotificationProfiles(); // 🔽 AGORA FUNCIONA
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      requestNotificationPermissions().catch(console.error);
    }
  }, [isAuthenticated]);

  // 🔔 Match de imóveis x perfis (inalterado)
  const propertyMatchesProfile = (property: Property, profile: NotificationProfile): boolean => {
    if (!profile.isActive) return false;
    if (profile.priceType && property.priceType !== profile.priceType) return false;
    if (profile.priceRange) {
      if (profile.priceRange.min && property.price < profile.priceRange.min) return false;
      if (profile.priceRange.max && property.price > profile.priceRange.max) return false;
    }
    if (
      profile.location?.city &&
      !property.location.city.toLowerCase().includes(profile.location.city.toLowerCase())
    ) return false;
    if (
      profile.location?.neighborhood &&
      !property.location.neighborhood.toLowerCase().includes(profile.location.neighborhood.toLowerCase())
    ) return false;
    if (profile.bedrooms && property.bedrooms < profile.bedrooms) return false;
    if (profile.bathrooms && property.bathrooms < profile.bathrooms) return false;
    if (profile.parkingSpaces && property.parkingSpaces < profile.parkingSpaces) return false;
    if (profile.areaRange) {
      if (profile.areaRange.min && property.area < profile.areaRange.min) return false;
      if (profile.areaRange.max && property.area > profile.areaRange.max) return false;
    }
    if (profile.condominiumMax && property.condominium.value > profile.condominiumMax) return false;
    if (profile.furnished !== undefined && property.furnished !== profile.furnished) return false;
    return true;
  };

  // 🔔 Gerar notificações
  useEffect(() => {
    if (!isAuthenticated || notificationProfiles.length === 0) return;

    const allProperties = firebaseProperties;
    const activeProfiles = notificationProfiles.filter(p => p.isActive);

    setNotifications(prev => {
      const newNotifications: Notification[] = [];
      const existingIds = new Set(prev.map(n => `${n.propertyId}-${n.profileId}`));

      allProperties.forEach(property => {
        activeProfiles.forEach(profile => {
          if (propertyMatchesProfile(property, profile)) {
            const key = `${property.id}-${profile.id}`;
            if (!existingIds.has(key)) {
              newNotifications.push({
                id: `${property.id}-${profile.id}-${Date.now()}`,
                userId: auth.currentUser?.uid || '',
                propertyId: property.id,
                property,
                profileId: profile.id,
                profileName: profile.name,
                read: false,
                createdAt: new Date(),
              });
              existingIds.add(key);
              sendPropertyNotification(property, profile).catch(console.error);
            }
          }
        });
      });

      return newNotifications.length ? [...newNotifications, ...prev] : prev;
    });
  }, [firebaseProperties.length, notificationProfiles.length, isAuthenticated]);

  const handleSplashComplete = () => {
    setSplashDone(true);
  };

  const handleCompleteOnboarding = async (nextScreen: 'login' | 'register') => {
    try {
      await AsyncStorage.setItem(ONBOARDING_DONE_KEY, '1');
    } catch (error) {
      console.error('Erro ao salvar status do onboarding:', error);
    }
    setHasSeenOnboarding(true);
    setCurrentScreen(nextScreen);
  };

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setCurrentScreen('dashboard');
  };

  const handleRegisterSuccess = () => {
    setIsAuthenticated(true);
    setCurrentScreen('dashboard');
  };

  const handleNavigateToRegister = () => {
    setCurrentScreen('register');
  };

  const handleNavigateToLogin = () => {
    setCurrentScreen('login');
  };

  const handleNavigateToForgotPassword = () => {
    setCurrentScreen('forgot-password');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentScreen('onboarding');
  };

  const handlePropertyPress = (property: Property) => {
    setSelectedProperty(property);
    setCurrentScreen('property-detail');
  };

  const handleBackToHome = () => {
    setCurrentScreen('dashboard');
  };

  const handleToggleFavorite = (propertyId: string) => {
    const isCurrentlyFavorite = favorites.includes(propertyId);
    
    // Buscar o imóvel antes de atualizar o estado
    const allProps = firebaseProperties;
    const property = allProps.find(p => p.id === propertyId);
    const propertyTitle = property?.title || 'Imóvel';
    
    setFavorites(prev => 
      prev.includes(propertyId) 
        ? prev.filter(id => id !== propertyId)
        : [...prev, propertyId]
    );

    // Mostrar toast de status
    if (isCurrentlyFavorite) {
      showInfo(`${propertyTitle} removido dos favoritos`);
    } else {
      showSuccess(`${propertyTitle} adicionado aos favoritos`);
    }
  };

  const handleNavigateToFavorites = () => {
    setCurrentScreen('favorites');
  };

  const handleNavigateToProfile = () => {
    setCurrentScreen('profile');
  };

  const handleNavigateToFinancing = () => {
    setCurrentScreen('financing');
  };

  const handleNavigateToHome = () => {
    setCurrentScreen('home');
  };

  const handleNavigateToDashboard = () => {
    setCurrentScreen('dashboard');
  };

  const handleNavigateToSettings = () => {
    setCurrentScreen('settings');
  };

  const handleNavigateToNotifications = () => {
    setCurrentScreen('notifications');
  };

  const handleNavigateToNotificationProfile = () => {
    setCurrentScreen('notification-profile');
  };

  const handleNavigateToTransactionHistory = () => {
    setCurrentScreen('transaction-history');
  };

  const handleSaveNotificationProfile = async (profileData: Omit<NotificationProfile, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newProfile: NotificationProfile = {
        id: `profile-${Date.now()}`,
        userId: auth.currentUser?.uid || '',
        ...profileData,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const updatedProfiles = [...notificationProfiles, newProfile];
      await saveNotificationProfiles(updatedProfiles);
      showSuccess('Perfil criado com sucesso!');
    } catch (error) {
      console.error('Erro ao criar perfil:', error);
      showError('Não foi possível criar o perfil. Tente novamente.');
    }
  };

  const handleUpdateNotificationProfile = async (profileId: string, updates: Partial<NotificationProfile>) => {
    try {
      const updatedProfiles = notificationProfiles.map(profile =>
        profile.id === profileId
          ? { ...profile, ...updates, updatedAt: new Date() }
          : profile
      );
      await saveNotificationProfiles(updatedProfiles);
      showSuccess('Perfil atualizado com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar perfil:', error);
      showError('Não foi possível atualizar o perfil. Tente novamente.');
    }
  };

  const handleDeleteNotificationProfile = async (profileId: string) => {
    try {
      const updatedProfiles = notificationProfiles.filter(profile => profile.id !== profileId);
      await saveNotificationProfiles(updatedProfiles);
      // Remover notificações relacionadas
      setNotifications(prev => prev.filter(n => n.profileId !== profileId));
      showSuccess('Perfil excluído com sucesso!');
    } catch (error) {
      console.error('Erro ao excluir perfil:', error);
      showError('Não foi possível excluir o perfil. Tente novamente.');
    }
  };

  const handleMarkNotificationAsRead = (notificationId: string) => {
    setNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
    );
  };

  const handleMarkAllNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleDeleteNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  const handleRemoveFavorite = (propertyId: string) => {
    // Buscar o imóvel antes de remover
    const property = firebaseProperties.find(p => p.id === propertyId);
    const propertyTitle = property?.title || 'Imóvel';
    
    setFavorites(prev => prev.filter(id => id !== propertyId));
    
    // Mostrar toast de status
    showInfo(`${propertyTitle} removido dos favoritos`);
  };

  // Fluxo de Anúncios
  const handleNavigateToAdvertise = (hasSubscription: boolean) => {
    // Sempre mostrar tela de planos quando clicar em "Anuncie Aqui"
    setCurrentScreen('subscription');
  };

  const handleSubscribeSuccess = () => {
    // Usar role 'corretor' como padrão
    setAdvertiserType('corretor');
    setCurrentScreen('advertisement-form');
  };

  const handleAdvertisementFormContinue = async (formData: any) => {
    if (!advertiserType) {
      showError('Tipo de anunciante não definido');
      return;
    }

    try {
      // Salvar anúncio no Firestore
      await saveAdvertisement(formData, advertiserType);
      
      // Atualizar lista de anúncios
      const advertisements = await getActiveAdvertisements();
      setFirebaseProperties(advertisements);
      
      showSuccess('Anúncio criado com sucesso!');
      setAdvertisementData(formData);
      
      // Voltar para home após criar anúncio
      setCurrentScreen('home');
    } catch (error) {
      console.error('Erro ao salvar anúncio:', error);
      showError('Não foi possível salvar o anúncio. Tente novamente.');
    }
  };

  // Usar apenas imóveis do Firebase
  const allProperties = firebaseProperties;

  // Função para obter os imóveis favoritados
  const getFavoriteProperties = () => {
    return allProperties.filter(property => favorites.includes(property.id));
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'splash':
        return <SplashScreen onAnimationComplete={handleSplashComplete} />;
      case 'onboarding':
        return (
          <OnboardingScreen
            onLogin={() => handleCompleteOnboarding('login')}
            onRegister={() => handleCompleteOnboarding('register')}
          />
        );
      case 'login':
        return (
          <LoginScreen
            onLoginSuccess={handleLoginSuccess}
            onNavigateToRegister={handleNavigateToRegister}
            onNavigateToForgotPassword={handleNavigateToForgotPassword}
          />
        );
      case 'forgot-password':
        return (
          <ForgotPasswordScreen
            onBack={handleNavigateToLogin}
          />
        );
      case 'register':
        return (
          <RegisterScreen
            onRegisterSuccess={handleRegisterSuccess}
            onNavigateToLogin={handleNavigateToLogin}
          />
        );
      case 'dashboard':
        return (
          <DashboardScreen
            properties={allProperties}
            favorites={favorites}
            unreadNotificationsCount={notifications.filter(n => !n.read).length}
            onNavigateToHome={handleNavigateToHome}
            onNavigateToProfile={handleNavigateToProfile}
            onNavigateToFavorites={handleNavigateToFavorites}
            onNavigateToNotifications={handleNavigateToNotifications}
            onNavigateToAdvertise={handleNavigateToAdvertise}
            onPropertyPress={handlePropertyPress}
          />
        );
      case 'home':
        return (
          <HomeScreen 
            onNavigateToProfile={handleNavigateToProfile}
            onNavigateToFinancing={handleNavigateToFinancing}
            onPropertyPress={handlePropertyPress}
            onNavigateToFavorites={handleNavigateToFavorites}
            onNavigateToNotifications={handleNavigateToNotifications}
            onNavigateToAdvertise={handleNavigateToAdvertise}
            onNavigateToDashboard={handleNavigateToDashboard}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            properties={allProperties}
            unreadNotificationsCount={notifications.filter(n => !n.read).length}
          />
        );
      case 'property-detail':
        return selectedProperty ? (
          <PropertyDetailScreen
            property={selectedProperty}
            onBack={handleBackToHome}
            onToggleFavorite={handleToggleFavorite}
            isFavorite={favorites.includes(selectedProperty.id)}
          />
        ) : null;
      case 'favorites':
        return (
          <FavoritesScreen
            favorites={getFavoriteProperties()}
            onBack={handleBackToHome}
            onRemoveFavorite={handleRemoveFavorite}
            onPropertyPress={handlePropertyPress}
          />
        );
      case 'subscription':
        return (
          <SubscriptionScreen
            onSubscribeSuccess={handleSubscribeSuccess}
            onBack={handleBackToHome}
          />
        );
      case 'advertisement-form':
        return advertiserType ? (
          <AdvertisementFormScreen
            advertiserType={advertiserType}
            onContinue={handleAdvertisementFormContinue}
            onBack={handleBackToHome}
          />
        ) : null;
      case 'profile':
        return (
          <ProfileScreen
            onBack={handleBackToHome}
            onLogout={handleLogout}
            onNavigateToSettings={handleNavigateToSettings}
            onNavigateToLogin={handleNavigateToLogin}
            onNavigateToTransactionHistory={handleNavigateToTransactionHistory}
            favoritesCount={favorites.length}
            isAuthenticated={isAuthenticated}
          />
        );
        case 'financing':
          return (
            <FinancingSimulatorScreen onBack={handleBackToHome} />
          );
      case 'settings':
        return (
          <SettingsScreen
            onBack={handleBackToHome}
          />
        );
      case 'notifications':
        return (
          <NotificationsScreen
            notifications={notifications}
            onBack={handleBackToHome}
            onNavigateToProfile={handleNavigateToNotificationProfile}
            onPropertyPress={handlePropertyPress}
            onMarkAsRead={handleMarkNotificationAsRead}
            onMarkAllAsRead={handleMarkAllNotificationsAsRead}
            onDeleteNotification={handleDeleteNotification}
          />
        );
      case 'notification-profile':
        return (
          <NotificationProfileScreen
            profiles={notificationProfiles}
            onBack={handleBackToHome}
            onSaveProfile={handleSaveNotificationProfile}
            onUpdateProfile={handleUpdateNotificationProfile}
            onDeleteProfile={handleDeleteNotificationProfile}
            currentUserId={auth.currentUser?.uid || ''}
          />
        );
      case 'transaction-history':
        return (
          <TransactionHistoryScreen
            onBack={handleBackToHome}
          />
        );
      default:
        return <SplashScreen onAnimationComplete={handleSplashComplete} />;
    }
  };

  return (
    <View style={styles.container}>
      {renderScreen()}
      <StatusBar style="auto" />
    </View>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});