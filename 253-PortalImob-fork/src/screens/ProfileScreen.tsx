import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  ActivityIndicator,
  Share,
  Modal,
} from 'react-native';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Edit3, 
  LogOut, 
  Settings, 
  Heart, 
  Star,
  ArrowLeft,
  Save,
  X,
  Lock,
  Navigation,
} from 'lucide-react-native';
import { signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, query as fbQuery, where } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import * as Location from 'expo-location';

interface ProfileScreenProps {
  onBack: () => void;
  onLogout: () => void;
  onNavigateToSettings: () => void;
  onNavigateToLogin: () => void;
  onNavigateToTransactionHistory: () => void;
  favoritesCount: number;
  isAuthenticated: boolean;
}

interface UserProfileData {
  name: string;
  email: string;
  phone: string;
  city: string;
  neighborhood: string;
}

export default function ProfileScreen({ 
  onBack, 
  onLogout, 
  onNavigateToSettings, 
  onNavigateToLogin,
  onNavigateToTransactionHistory,
  favoritesCount, 
  isAuthenticated 
}: ProfileScreenProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userData, setUserData] = useState<UserProfileData>({
    name: '',
    email: '',
    phone: '',
    city: '',
    neighborhood: ''
  });
  const [editData, setEditData] = useState<UserProfileData>(userData);
  const [locationPermission, setLocationPermission] = useState<boolean | null>(null);
  const [isLocationEnabled, setIsLocationEnabled] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [alertModal, setAlertModal] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info' as 'error' | 'warning' | 'success' | 'info',
  });

  const showAlert = (title: string, message: string, type: 'error' | 'warning' | 'success' | 'info' = 'info') => {
    setAlertModal({ visible: true, title, message, type });
  };

  const closeAlert = () => {
    setAlertModal({ visible: false, title: '', message: '', type: 'info' });
  };

  // Verificar permissão de localização
  useEffect(() => {
    checkLocationPermission();
  }, []);

  const checkLocationPermission = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      const hasPermission = status === 'granted';
      setLocationPermission(hasPermission);
      // Por padrão, sempre começa desativado, mesmo se tiver permissão
      setIsLocationEnabled(false);
    } catch (error) {
      console.error('Erro ao verificar permissão de localização:', error);
      setIsLocationEnabled(false);
    }
  };

  const handleToggleLocation = async () => {
    // Se já está ativado, desativa
    if (isLocationEnabled) {
      setIsLocationEnabled(false);
      showAlert(
        'Localização Desativada',
        'A localização foi desativada. Você não receberá resultados baseados em sua localização.',
        'info'
      );
      return;
    }

    // Se não está ativado, tenta ativar
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        setIsLocationEnabled(true);
        setLocationPermission(true);
        
        // Opcional: obter localização atual
        try {
          const location = await Location.getCurrentPositionAsync({});
          showAlert(
            'Localização Ativada',
            `Localização obtida com sucesso!\nLatitude: ${location.coords.latitude.toFixed(4)}\nLongitude: ${location.coords.longitude.toFixed(4)}`,
            'success'
          );
        } catch (locationError) {
          showAlert(
            'Localização Ativada',
            'Permissão concedida com sucesso!',
            'success'
          );
        }
      } else {
        setIsLocationEnabled(false);
        setLocationPermission(false);
        showAlert(
          'Permissão Negada',
          'É necessário permitir o acesso à localização para usar esta funcionalidade. Você pode ativar nas configurações do dispositivo.',
          'error'
        );
      }
    } catch (error) {
      console.error('Erro ao solicitar permissão de localização:', error);
      showAlert('Erro', 'Não foi possível solicitar permissão de localização.', 'error');
      setIsLocationEnabled(false);
    }
  };

  // Carregar dados do perfil do Firestore
  useEffect(() => {
    const currentUser = auth.currentUser;
    if (!isAuthenticated || !currentUser) {
      setIsLoading(false);
      return;
    }

    const loadUserProfile = async () => {
      try {

        // Buscar dados do perfil no Firestore
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const data = userDoc.data();
          const profileData: UserProfileData = {
            name: data.name || currentUser.displayName || '',
            email: data.email || currentUser.email || '',
            phone: data.phone || '',
            city: data.city || '',
            neighborhood: data.neighborhood || ''
          };
          setUserData(profileData);
          setEditData(profileData);
        } else {
          // Criar perfil inicial com dados do auth
          const initialData: UserProfileData = {
            name: currentUser.displayName || '',
            email: currentUser.email || '',
            phone: '',
            city: '',
            neighborhood: ''
          };
          setUserData(initialData);
          setEditData(initialData);
          // Salvar perfil inicial no Firestore
          await setDoc(userDocRef, initialData);
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
        showAlert('Erro', 'Não foi possível carregar os dados do perfil.', 'error');
      } finally {
        setIsLoading(false);
      }
    };

    loadUserProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = () => {
    setShowLogoutModal(false);
    signOut(auth)
      .then(() => {
        onLogout();
      })
      .catch((error) => {
        console.error('Erro ao sair:', error);
        showAlert('Erro', 'Não foi possível sair da conta. Tente novamente.', 'error');
      });
  };

  const cancelLogout = () => {
    setShowLogoutModal(false);
  };

  const handleEdit = () => {
    setEditData(userData);
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        showAlert('Erro', 'Usuário não autenticado.', 'error');
        return;
      }

      setIsLoading(true);
      
      // Salvar no Firestore
      const userDocRef = doc(db, 'users', currentUser.uid);
      await setDoc(userDocRef, {
        ...editData,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      setUserData(editData);
      setIsEditing(false);
      showAlert('Sucesso', 'Perfil atualizado com sucesso!', 'success');
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      showAlert('Erro', 'Não foi possível salvar o perfil. Tente novamente.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setEditData(userData);
    setIsEditing(false);
  };

  const handleInputChange = (field: string, value: string) => {
    setEditData(prev => ({ ...prev, [field]: value }));
  };

  const renderProfileInfo = () => {
    if (isEditing) {
      return (
        <View style={styles.editContainer}>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Nome</Text>
            <TextInput
              style={styles.input}
              value={editData.name}
              onChangeText={(value) => handleInputChange('name', value)}
              placeholder="Seu nome completo"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.input}
              value={editData.email}
              onChangeText={(value) => handleInputChange('email', value)}
              placeholder="seu@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Telefone</Text>
            <TextInput
              style={styles.input}
              value={editData.phone}
              onChangeText={(value) => handleInputChange('phone', value)}
              placeholder="(11) 99999-9999"
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Cidade</Text>
            <TextInput
              style={styles.input}
              value={editData.city}
              onChangeText={(value) => handleInputChange('city', value)}
              placeholder="Sua cidade"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Bairro</Text>
            <TextInput
              style={styles.input}
              value={editData.neighborhood}
              onChangeText={(value) => handleInputChange('neighborhood', value)}
              placeholder="Seu bairro"
            />
          </View>

          <View style={styles.editButtons}>
            <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
              <X size={20} color="#6B7280" />
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Save size={20} color="#FFFFFF" />
              <Text style={styles.saveButtonText}>Salvar</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.infoContainer}>
        <View style={styles.infoItem}>
          <User size={20} color="#1E3A8A" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Nome</Text>
            <Text style={styles.infoValue}>{userData.name}</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <Mail size={20} color="#1E3A8A" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{userData.email}</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <Phone size={20} color="#1E3A8A" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Telefone</Text>
            <Text style={styles.infoValue}>{userData.phone}</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <MapPin size={20} color="#1E3A8A" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Localização</Text>
            <Text style={styles.infoValue}>{userData.neighborhood}, {userData.city}</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderExportButton = () => (
    <View style={styles.exportContainer}>
      <TouchableOpacity style={styles.exportButton} onPress={handleExportPropertiesCsv} disabled={exporting}>
        {exporting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Save size={16} color="#FFFFFF" />
            <Text style={styles.exportButtonText}>Exportar meus anúncios (CSV)</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );

  // Verificar autenticação real do Firebase (mais confiável que apenas o prop)
  const currentUser = auth.currentUser;

  const handleExportPropertiesCsv = async () => {
    if (!currentUser) {
      showAlert('Erro', 'Usuário não autenticado.', 'error');
      return;
    }

    setExporting(true);
    try {
      const propsRef = collection(db, 'properties');
      const q = fbQuery(propsRef, where('ownerId', '==', currentUser.uid));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
          showAlert('Sem anúncios', 'Nenhum imóvel encontrado para exportação.', 'warning');
        setExporting(false);
        return;
      }

      const rows: string[] = [];
      // headers
      rows.push('id,título,preço,tipo,cidade,bairro,quartos,banheiros,área,data_criação');

      snapshot.forEach(docSnap => {
        const d = docSnap.data() as any;
        const createdAt = d.createdAt ? (typeof d.createdAt === 'string' ? d.createdAt : d.createdAt.toDate ? d.createdAt.toDate().toISOString() : new Date(d.createdAt).toISOString()) : '';
        const line = [
          docSnap.id,
          `"${(d.title || '').replace(/"/g, '""')}"`,
          d.price ?? '',
          d.priceType ?? '',
          `"${(d.location?.city || '').replace(/"/g, '""')}"`,
          `"${(d.location?.neighborhood || '').replace(/"/g, '""')}"`,
          d.bedrooms ?? '',
          d.bathrooms ?? '',
          d.area ?? '',
          createdAt,
        ].join(',');
        rows.push(line);
      });

      const csv = rows.join('\n');

      await Share.share({
        title: 'Relatório de Imóveis',
        message: csv,
      });
    } catch (error) {
      console.error('Erro exportando CSV:', error);
      showAlert('Erro', 'Não foi possível exportar o relatório.', 'error');
    } finally {
      setExporting(false);
    }
  };
  const isUserAuthenticated = isAuthenticated && !!currentUser;

  // Tela bloqueada para usuários não autenticados
  if (!isUserAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <ArrowLeft size={24} color="#1E3A8A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Meu Perfil</Text>
          <View style={styles.headerPlaceholder} />
        </View>

        <View style={styles.lockedContainer}>
          <View style={styles.lockedIconContainer}>
            <Lock size={64} color="#6B7280" />
          </View>
          <Text style={styles.lockedTitle}>Acesso Restrito</Text>
          <Text style={styles.lockedMessage}>
            Você precisa estar logado para acessar seu perfil.
          </Text>
          <TouchableOpacity 
            style={styles.loginButton} 
            onPress={onNavigateToLogin}
          >
            <Text style={styles.loginButtonText}>Fazer Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Tela de loading
  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <ArrowLeft size={24} color="#1E3A8A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Meu Perfil</Text>
          <View style={styles.headerPlaceholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1E3A8A" />
          <Text style={styles.loadingText}>Carregando perfil...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <ArrowLeft size={24} color="#1E3A8A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Meu Perfil</Text>
        {!isEditing && (
          <TouchableOpacity style={styles.editButton} onPress={handleEdit}>
            <Edit3 size={20} color="#1E3A8A" />
          </TouchableOpacity>
        )}
        {isEditing && <View style={styles.headerPlaceholder} />}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Avatar Section */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarContainer}>
            <User size={40} color="#FFFFFF" />
          </View>
          <Text style={styles.userName}>{userData.name}</Text>
          <Text style={styles.userEmail}>{userData.email}</Text>
        </View>

        {/* Profile Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informações Pessoais</Text>
          {renderProfileInfo()}
        </View>

        {/* Relatórios */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Relatórios</Text>
          {renderExportButton()}
        </View>

        {/* Stats Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Suas Atividades</Text>
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Heart size={24} color="#EF4444" />
              <Text style={styles.statNumber}>{favoritesCount}</Text>
              <Text style={styles.statLabel}>Favoritos</Text>
            </View>
            <View style={styles.statItem}>
              <Star size={24} color="#F59E0B" />
              <Text style={styles.statNumber}>12</Text>
              <Text style={styles.statLabel}>Visualizações</Text>
            </View>
          </View>
        </View>

        {/* Menu Options */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Configurações</Text>
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem} onPress={onNavigateToSettings}>
              <Settings size={20} color="#6B7280" />
              <Text style={styles.menuText}>Configurações</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.menuItem} 
              onPress={handleToggleLocation}
            >
              <Navigation size={20} color={isLocationEnabled ? "#10B981" : "#6B7280"} />
              <View style={styles.menuItemContent}>
                <Text style={styles.menuText}>
                  {isLocationEnabled ? 'Desativar Localização' : 'Ativar Localização'}
                </Text>
                {isLocationEnabled && (
                  <Text style={styles.menuSubtext}>GPS ativo</Text>
                )}
              </View>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.menuItem}>
              <Heart size={20} color="#6B7280" />
              <Text style={styles.menuText}>Meus Favoritos</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={onNavigateToTransactionHistory}>
              <Mail size={20} color="#6B7280" />
              <Text style={styles.menuText}>Histórico de Transações</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <LogOut size={20} color="#FFFFFF" />
          <Text style={styles.logoutButtonText}>Sair da Conta</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal de Confirmação de Logout */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={cancelLogout}
      >
        <View style={styles.logoutModalOverlay}>
          <View style={styles.logoutModalContent}>
            <Text style={styles.logoutModalTitle}>Confirmar Saída</Text>
            <Text style={styles.logoutModalMessage}>Tem certeza que deseja sair da sua conta?</Text>
            
            <View style={styles.logoutModalButtons}>
              <TouchableOpacity
                style={[styles.logoutModalButton, styles.cancelButton]}
                onPress={cancelLogout}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.logoutModalButton, styles.confirmButton]}
                onPress={confirmLogout}
              >
                <Text style={styles.confirmButtonText}>Sair</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Alert Modal */}
      <AlertModal
        visible={alertModal.visible}
        title={alertModal.title}
        message={alertModal.message}
        onClose={closeAlert}
        type={alertModal.type}
      />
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
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  editButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: '#FFFFFF',
    marginTop: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1E3A8A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: '#6B7280',
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  exportContainer: {
    marginTop: 8,
    alignItems: 'flex-start',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  exportButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  infoContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  infoContent: {
    marginLeft: 16,
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '500',
  },
  editContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    color: '#1F2937',
  },
  editButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flex: 1,
    marginRight: 10,
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flex: 1,
    marginLeft: 10,
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  menuContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuText: {
    fontSize: 16,
    color: '#1F2937',
    marginLeft: 16,
    fontWeight: '500',
  },
  menuItemContent: {
    flex: 1,
    marginLeft: 16,
  },
  menuSubtext: {
    fontSize: 12,
    color: '#10B981',
    marginTop: 2,
    fontWeight: '400',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    borderRadius: 12,
    paddingVertical: 16,
    marginTop: 30,
    marginBottom: 40,
    shadowColor: '#EF4444',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  headerPlaceholder: {
    width: 36,
  },
  lockedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  lockedIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  lockedTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  lockedMessage: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  loginButton: {
    backgroundColor: '#1E3A8A',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    shadowColor: '#1E3A8A',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  logoutModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 28,
    marginHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  logoutModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
  },
  logoutModalMessage: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
    marginBottom: 24,
  },
  logoutModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  logoutModalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#F3F4F6',
  },
  confirmButton: {
    backgroundColor: '#EF4444',
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

import AlertModal from '../components/AlertModal';
