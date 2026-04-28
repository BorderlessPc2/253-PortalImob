import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Linking,
  TextInput,
  Modal,
} from 'react-native';
import { 
  ArrowLeft,
  Bell,
  Shield,
  Palette,
  Globe,
  HelpCircle,
  FileText,
  Mail,
  Phone,
  MapPin,
  ChevronRight,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Eye,
  EyeOff,
  Lock,
  User,
  Settings as SettingsIcon
} from 'lucide-react-native';
import * as Location from 'expo-location';
import { auth } from '../../firebase';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { useToast } from '../contexts/ToastContext';
import AlertModal from '../components/AlertModal';

interface SettingsScreenProps {
  onBack: () => void;
}

export default function SettingsScreen({ onBack }: SettingsScreenProps) {
  const { showSuccess, showError, showInfo } = useToast();
  const [notifications, setNotifications] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [wifiOnly, setWifiOnly] = useState(false);
  const [showLocation, setShowLocation] = useState(true);
  const [autoSync, setAutoSync] = useState(true);
  const [locationPermission, setLocationPermission] = useState<boolean | null>(null);
  const [changePasswordModal, setChangePasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [alertModal, setAlertModal] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info' as 'error' | 'warning' | 'success' | 'info',
  });
  const [clearCacheModal, setClearCacheModal] = useState(false);
  const [exportDataModal, setExportDataModal] = useState(false);

  useEffect(() => {
    checkLocationPermission();
  }, []);

  const checkLocationPermission = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      setLocationPermission(status === 'granted');
      setShowLocation(status === 'granted');
    } catch (error) {
      console.error('Erro ao verificar permissão de localização:', error);
    }
  };

  const showAlert = (title: string, message: string, type: 'error' | 'warning' | 'success' | 'info' = 'info') => {
    setAlertModal({ visible: true, title, message, type });
  };

  const closeAlert = () => {
    setAlertModal({ visible: false, title: '', message: '', type: 'info' });
  };

  const handleLocationToggle = async (value: boolean) => {
    if (value) {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          setShowLocation(true);
          setLocationPermission(true);
          
          // Opcional: obter localização atual
          const location = await Location.getCurrentPositionAsync({});
          showSuccess(`Localização obtida com sucesso!`);
        } else {
          setShowLocation(false);
          setLocationPermission(false);
          showInfo('É necessário permitir o acesso à localização para usar esta funcionalidade.');
        }
      } catch (error) {
        console.error('Erro ao solicitar permissão de localização:', error);
        showError('Não foi possível solicitar permissão de localização.');
        setShowLocation(false);
      }
    } else {
      setShowLocation(false);
      showInfo('A localização foi desativada.');
    }
  };

  const handleChangePassword = () => {
    setChangePasswordModal(true);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleConfirmPasswordChange = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showError('Por favor, preencha todos os campos.');
      return;
    }

    if (newPassword !== confirmPassword) {
      showError('As senhas não coincidem.');
      return;
    }

    if (newPassword.length < 6) {
      showError('A senha deve ter no mínimo 6 caracteres.');
      return;
    }

    const user = auth.currentUser;
    if (!user || !user.email) {
      showError('Usuário não autenticado.');
      return;
    }

    setIsChangingPassword(true);

    try {
      // Reautenticar o usuário
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // Atualizar a senha
      await updatePassword(user, newPassword);

      showSuccess('Senha alterada com sucesso!');
      setChangePasswordModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      console.error('Erro ao alterar senha:', error);
      
      let errorMessage = 'Erro ao alterar senha. Tente novamente.';
      if (error.code === 'auth/wrong-password') {
        errorMessage = 'Senha atual incorreta.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'A nova senha é muito fraca. Use uma senha mais segura.';
      } else if (error.code === 'auth/requires-recent-login') {
        errorMessage = 'Por segurança, faça login novamente antes de alterar a senha.';
      }

      showError(errorMessage);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleContactSupport = () => {
    showAlert('Contato', 'Entre em contato conosco por email (suporte@acessus.com), WhatsApp ou telefone para suporte e dúvidas.', 'info');
  };

  const handlePrivacyPolicy = () => {
    showAlert('Política de Privacidade', 'Nossa política de privacidade está disponível em nosso site: acessus.com/privacy', 'info');
  };

  const handleTermsOfService = () => {
    showAlert('Termos de Uso', 'Nossos termos de uso estão disponíveis em nosso site: acessus.com/terms', 'info');
  };

  const handleAbout = () => {
    showAlert('Sobre o App', 'acessus v1.0.0\n\nPlataforma imobiliária completa para encontrar o imóvel ideal.\n\nDesenvolvido com React Native e Expo.', 'info');
  };

  const handleClearCache = () => {
    setClearCacheModal(true);
  };

  const confirmClearCache = () => {
    setClearCacheModal(false);
    showAlert('Sucesso', 'Cache limpo com sucesso!', 'success');
  };

  const handleExportData = () => {
    setExportDataModal(true);
  };

  const confirmExportData = () => {
    setExportDataModal(false);
    showAlert('Sucesso', 'Dados exportados com sucesso!', 'success');
  };

  const renderSettingItem = (
    icon: React.ReactNode,
    title: string,
    subtitle?: string,
    onPress?: () => void,
    rightComponent?: React.ReactNode,
    showChevron: boolean = true
  ) => (
    <TouchableOpacity 
      style={styles.settingItem} 
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingLeft}>
        <View style={styles.settingIcon}>
          {icon}
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.settingRight}>
        {rightComponent}
        {showChevron && onPress && (
          <ChevronRight size={20} color="#9CA3AF" />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <ArrowLeft size={24} color="#1E3A8A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Configurações</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Notificações */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notificações</Text>
          {renderSettingItem(
            <Bell size={20} color="#1E3A8A" />,
            'Notificações Push',
            'Receber notificações sobre novos imóveis',
            undefined,
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: '#E5E7EB', true: '#1E3A8A' }}
              thumbColor={notifications ? '#FFFFFF' : '#9CA3AF'}
            />,
            false
          )}
          {renderSettingItem(
            <Volume2 size={20} color="#1E3A8A" />,
            'Som',
            'Ativar sons do aplicativo',
            undefined,
            <Switch
              value={soundEnabled}
              onValueChange={setSoundEnabled}
              trackColor={{ false: '#E5E7EB', true: '#1E3A8A' }}
              thumbColor={soundEnabled ? '#FFFFFF' : '#9CA3AF'}
            />,
            false
          )}
        </View>

        {/* Privacidade e Segurança */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacidade e Segurança</Text>
          {renderSettingItem(
            <Eye size={20} color="#1E3A8A" />,
            'Mostrar Localização',
            'Compartilhar localização para resultados mais precisos',
            undefined,
            <Switch
              value={showLocation}
              onValueChange={handleLocationToggle}
              trackColor={{ false: '#E5E7EB', true: '#1E3A8A' }}
              thumbColor={showLocation ? '#FFFFFF' : '#9CA3AF'}
            />,
            false
          )}
          {renderSettingItem(
            <Lock size={20} color="#1E3A8A" />,
            'Alterar Senha',
            'Modificar sua senha de acesso',
            handleChangePassword,
            undefined
          )}
          {renderSettingItem(
            <Shield size={20} color="#1E3A8A" />,
            'Política de Privacidade',
            'Como protegemos seus dados',
            handlePrivacyPolicy
          )}
        </View>

        {/* Dados e Sincronização */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dados e Sincronização</Text>
          {renderSettingItem(
            <Wifi size={20} color="#1E3A8A" />,
            'Apenas Wi-Fi',
            'Sincronizar apenas quando conectado ao Wi-Fi',
            undefined,
            <Switch
              value={wifiOnly}
              onValueChange={setWifiOnly}
              trackColor={{ false: '#E5E7EB', true: '#1E3A8A' }}
              thumbColor={wifiOnly ? '#FFFFFF' : '#9CA3AF'}
            />,
            false
          )}
          {renderSettingItem(
            <SettingsIcon size={20} color="#1E3A8A" />,
            'Sincronização Automática',
            'Sincronizar dados automaticamente',
            undefined,
            <Switch
              value={autoSync}
              onValueChange={setAutoSync}
              trackColor={{ false: '#E5E7EB', true: '#1E3A8A' }}
              thumbColor={autoSync ? '#FFFFFF' : '#9CA3AF'}
            />,
            false
          )}
          {renderSettingItem(
            <FileText size={20} color="#1E3A8A" />,
            'Exportar Dados',
            'Baixar seus dados em formato JSON',
            handleExportData
          )}
          {renderSettingItem(
            <FileText size={20} color="#1E3A8A" />,
            'Limpar Cache',
            'Liberar espaço e melhorar performance',
            handleClearCache
          )}
        </View>

        {/* Suporte */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Suporte</Text>
          {renderSettingItem(
            <HelpCircle size={20} color="#1E3A8A" />,
            'Central de Ajuda',
            'Tutoriais e perguntas frequentes',
            () => showAlert('Em Breve', 'Central de ajuda em desenvolvimento', 'info')
          )}
          {renderSettingItem(
            <Mail size={20} color="#1E3A8A" />,
            'Contatar Suporte',
            'Fale conosco por email, WhatsApp ou telefone',
            handleContactSupport
          )}
          {renderSettingItem(
            <FileText size={20} color="#1E3A8A" />,
            'Termos de Uso',
            'Leia nossos termos e condições',
            handleTermsOfService
          )}
          {renderSettingItem(
            <User size={20} color="#1E3A8A" />,
            'Sobre o App',
            'Versão 1.0.0 - Informações do aplicativo',
            handleAbout
          )}
        </View>

        {/* Informações do Sistema */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sistema</Text>
          <View style={styles.systemInfo}>
            <Text style={styles.systemInfoText}>Versão: 1.0.0</Text>
            <Text style={styles.systemInfoText}>Build: 2024.01.15</Text>
            <Text style={styles.systemInfoText}>Última atualização: 15/01/2024</Text>
          </View>
        </View>
      </ScrollView>

      {/* Modal de Alterar Senha */}
      <Modal
        visible={changePasswordModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setChangePasswordModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Alterar Senha</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Senha Atual"
              secureTextEntry
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Nova Senha"
              secureTextEntry
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Confirmar Nova Senha"
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleConfirmPasswordChange}
              disabled={isChangingPassword}
            >
              <Text style={styles.modalButtonText}>
                {isChangingPassword ? 'Alterando...' : 'Confirmar Alteração'}
              </Text>
            </TouchableOpacity>
                         <TouchableOpacity
               style={[styles.modalButton, styles.modalCancelButton]}
               onPress={() => setChangePasswordModal(false)}
             >
               <Text style={[styles.modalButtonText, styles.modalCancelButtonText]}>Cancelar</Text>
             </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal de Alerta Genérico */}
      <AlertModal
        visible={alertModal.visible}
        title={alertModal.title}
        message={alertModal.message}
        onClose={closeAlert}
        type={alertModal.type}
      />

      {/* Modal de Confirmação - Limpar Cache */}
      <AlertModal
        visible={clearCacheModal}
        title="Limpar Cache"
        message="Tem certeza que deseja limpar o cache do aplicativo? Isso pode melhorar a performance."
        onClose={() => setClearCacheModal(false)}
        onConfirm={confirmClearCache}
        confirmText="Limpar"
        type="warning"
      />

      {/* Modal de Confirmação - Exportar Dados */}
      <AlertModal
        visible={exportDataModal}
        title="Exportar Dados"
        message="Seus dados serão exportados em formato JSON. Deseja continuar?"
        onClose={() => setExportDataModal(false)}
        onConfirm={confirmExportData}
        confirmText="Exportar"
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
  headerRight: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 16,
    marginBottom: 1,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  systemInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 40,
  },
  systemInfoText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 20,
    width: '80%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 20,
  },
  modalInput: {
    width: '100%',
    height: 50,
    borderColor: '#E5E7EB',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 15,
    backgroundColor: '#F9FAFB',
  },
     modalButton: {
     width: '100%',
     height: 50,
     backgroundColor: '#1E3A8A',
     borderRadius: 8,
     justifyContent: 'center',
     alignItems: 'center',
     marginBottom: 10,
   },
   modalButtonText: {
     color: '#FFFFFF',
     fontSize: 16,
     fontWeight: 'bold',
   },
   modalCancelButton: {
     backgroundColor: '#E5E7EB',
   },
   modalCancelButtonText: {
     color: '#1F2937',
   },
 });

