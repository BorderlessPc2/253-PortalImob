import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Modal,
} from 'react-native';
import { ArrowLeft, Save, Trash2, Plus } from 'lucide-react-native';
import AlertModal from '../components/AlertModal';
import { NotificationProfile } from '../types';

interface NotificationProfileScreenProps {
  profiles: NotificationProfile[];
  onBack: () => void;
  onSaveProfile: (profile: Omit<NotificationProfile, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateProfile: (profileId: string, profile: Partial<NotificationProfile>) => void;
  onDeleteProfile: (profileId: string) => void;
  currentUserId: string;
}

export default function NotificationProfileScreen({
  profiles,
  onBack,
  onSaveProfile,
  onUpdateProfile,
  onDeleteProfile,
  currentUserId,
}: NotificationProfileScreenProps) {
  const [editingProfile, setEditingProfile] = useState<NotificationProfile | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [profileToDelete, setProfileToDelete] = useState<string | null>(null);
  const [alertModal, setAlertModal] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'error' as 'error' | 'warning' | 'success' | 'info',
  });
  const [formData, setFormData] = useState({
    name: '',
    priceType: '' as 'venda' | 'aluguel' | 'temporada' | '',
    priceMin: '',
    priceMax: '',
    city: '',
    neighborhood: '',
    bedrooms: '',
    bathrooms: '',
    parkingSpaces: '',
    areaMin: '',
    areaMax: '',
    furnished: false,
    condominiumMax: '',
    isActive: true,
  });

  const showAlert = (title: string, message: string, type: 'error' | 'warning' | 'success' | 'info' = 'info') => {
    setAlertModal({ visible: true, title, message, type });
  };

  const closeAlert = () => {
    setAlertModal({ visible: false, title: '', message: '', type: 'info' });
  };

  useEffect(() => {
    if (editingProfile) {
      setFormData({
        name: editingProfile.name,
        priceType: editingProfile.priceType || '',
        priceMin: editingProfile.priceRange?.min?.toString() || '',
        priceMax: editingProfile.priceRange?.max?.toString() || '',
        city: editingProfile.location?.city || '',
        neighborhood: editingProfile.location?.neighborhood || '',
        bedrooms: editingProfile.bedrooms?.toString() || '',
        bathrooms: editingProfile.bathrooms?.toString() || '',
        parkingSpaces: editingProfile.parkingSpaces?.toString() || '',
        areaMin: editingProfile.areaRange?.min?.toString() || '',
        areaMax: editingProfile.areaRange?.max?.toString() || '',
        furnished: editingProfile.furnished || false,
        condominiumMax: editingProfile.condominiumMax?.toString() || '',
        isActive: editingProfile.isActive,
      });
    }
  }, [editingProfile]);

  const handleSave = () => {
    if (!formData.name.trim()) {
      showAlert('Erro', 'Por favor, informe um nome para o perfil', 'error');
      return;
    }

    const profileData = {
      name: formData.name,
      priceType: formData.priceType || undefined,
      priceRange: (formData.priceMin || formData.priceMax) ? {
        min: formData.priceMin ? Number(formData.priceMin) : undefined,
        max: formData.priceMax ? Number(formData.priceMax) : undefined,
      } : undefined,
      location: (formData.city || formData.neighborhood) ? {
        city: formData.city || undefined,
        neighborhood: formData.neighborhood || undefined,
      } : undefined,
      bedrooms: formData.bedrooms ? Number(formData.bedrooms) : undefined,
      bathrooms: formData.bathrooms ? Number(formData.bathrooms) : undefined,
      parkingSpaces: formData.parkingSpaces ? Number(formData.parkingSpaces) : undefined,
      areaRange: (formData.areaMin || formData.areaMax) ? {
        min: formData.areaMin ? Number(formData.areaMin) : undefined,
        max: formData.areaMax ? Number(formData.areaMax) : undefined,
      } : undefined,
      furnished: formData.furnished || undefined,
      condominiumMax: formData.condominiumMax ? Number(formData.condominiumMax) : undefined,
      isActive: formData.isActive,
    };

    if (editingProfile) {
      onUpdateProfile(editingProfile.id, profileData);
    } else {
      onSaveProfile(profileData);
    }

    handleReset();
  };

  const handleReset = () => {
    setEditingProfile(null);
    setFormData({
      name: '',
      priceType: '',
      priceMin: '',
      priceMax: '',
      city: '',
      neighborhood: '',
      bedrooms: '',
      bathrooms: '',
      parkingSpaces: '',
      areaMin: '',
      areaMax: '',
      furnished: false,
      condominiumMax: '',
      isActive: true,
    });
  };

  const handleDelete = (profileId: string) => {
    setProfileToDelete(profileId);
    setDeleteModalVisible(true);
  };

  const confirmDelete = () => {
    if (profileToDelete) {
      onDeleteProfile(profileToDelete);
      setDeleteModalVisible(false);
      setProfileToDelete(null);
    }
  };

  const cancelDelete = () => {
    setDeleteModalVisible(false);
    setProfileToDelete(null);
  };

  const handleEdit = (profile: NotificationProfile) => {
    setEditingProfile(profile);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Perfis de Notificação</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Lista de Perfis */}
        {profiles.length > 0 && (
          <View style={styles.profilesSection}>
            <Text style={styles.sectionTitle}>Meus Perfis</Text>
            {profiles.map((profile) => (
              <View key={profile.id} style={styles.profileCard}>
                <View style={styles.profileHeader}>
                  <View style={styles.profileInfo}>
                    <Text style={styles.profileName}>{profile.name}</Text>
                    <View style={styles.profileStatus}>
                      <View style={[styles.statusDot, { backgroundColor: profile.isActive ? '#10B981' : '#6B7280' }]} />
                      <Text style={styles.profileStatusText}>
                        {profile.isActive ? 'Ativo' : 'Inativo'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.profileActions}>
                    <TouchableOpacity
                      style={styles.editButton}
                      onPress={() => handleEdit(profile)}
                    >
                      <Text style={styles.editButtonText}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteButton}
                      onPress={() => handleDelete(profile.id)}
                    >
                      <Trash2 size={18} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.profileDetails}>
                  {profile.priceType && (
                    <Text style={styles.profileDetailText}>
                      Tipo: {profile.priceType === 'venda' ? 'Venda' : profile.priceType === 'aluguel' ? 'Aluguel' : 'Temporada'}
                    </Text>
                  )}
                  {profile.priceRange && (
                    <Text style={styles.profileDetailText}>
                      Preço: R$ {profile.priceRange.min?.toLocaleString('pt-BR') || '0'} - R$ {profile.priceRange.max?.toLocaleString('pt-BR') || '∞'}
                    </Text>
                  )}
                  {profile.location?.city && (
                    <Text style={styles.profileDetailText}>
                      Cidade: {profile.location.city}
                    </Text>
                  )}
                  {profile.bedrooms && (
                    <Text style={styles.profileDetailText}>
                      Quartos: {profile.bedrooms}+
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Formulário */}
        <View style={styles.formSection}>
          <Text style={styles.sectionTitle}>
            {editingProfile ? 'Editar Perfil' : 'Criar Novo Perfil'}
          </Text>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Nome do Perfil *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Apartamentos em SP"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Tipo</Text>
            <View style={styles.typeButtons}>
              {(['venda', 'aluguel', 'temporada'] as const).map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeButton,
                    formData.priceType === type && styles.typeButtonActive,
                  ]}
                  onPress={() => setFormData({ ...formData, priceType: formData.priceType === type ? '' : type })}
                >
                  <Text
                    style={[
                      styles.typeButtonText,
                      formData.priceType === type && styles.typeButtonTextActive,
                    ]}
                  >
                    {type === 'venda' ? 'Venda' : type === 'aluguel' ? 'Aluguel' : 'Temporada'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, styles.formGroupHalf]}>
              <Text style={styles.label}>Preço Mínimo</Text>
              <TextInput
                style={styles.input}
                placeholder="R$ 0"
                keyboardType="numeric"
                value={formData.priceMin}
                onChangeText={(text) => setFormData({ ...formData, priceMin: text })}
              />
            </View>
            <View style={[styles.formGroup, styles.formGroupHalf]}>
              <Text style={styles.label}>Preço Máximo</Text>
              <TextInput
                style={styles.input}
                placeholder="R$ 0"
                keyboardType="numeric"
                value={formData.priceMax}
                onChangeText={(text) => setFormData({ ...formData, priceMax: text })}
              />
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, styles.formGroupHalf]}>
              <Text style={styles.label}>Cidade</Text>
              <TextInput
                style={styles.input}
                placeholder="São Paulo"
                value={formData.city}
                onChangeText={(text) => setFormData({ ...formData, city: text })}
              />
            </View>
            <View style={[styles.formGroup, styles.formGroupHalf]}>
              <Text style={styles.label}>Bairro</Text>
              <TextInput
                style={styles.input}
                placeholder="Centro"
                value={formData.neighborhood}
                onChangeText={(text) => setFormData({ ...formData, neighborhood: text })}
              />
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, styles.formGroupThird]}>
              <Text style={styles.label}>Quartos</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={formData.bedrooms}
                onChangeText={(text) => setFormData({ ...formData, bedrooms: text })}
              />
            </View>
            <View style={[styles.formGroup, styles.formGroupThird]}>
              <Text style={styles.label}>Banheiros</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={formData.bathrooms}
                onChangeText={(text) => setFormData({ ...formData, bathrooms: text })}
              />
            </View>
            <View style={[styles.formGroup, styles.formGroupThird]}>
              <Text style={styles.label}>Vagas</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={formData.parkingSpaces}
                onChangeText={(text) => setFormData({ ...formData, parkingSpaces: text })}
              />
            </View>
          </View>

          <View style={styles.formRow}>
            <View style={[styles.formGroup, styles.formGroupHalf]}>
              <Text style={styles.label}>Área Mínima (m²)</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={formData.areaMin}
                onChangeText={(text) => setFormData({ ...formData, areaMin: text })}
              />
            </View>
            <View style={[styles.formGroup, styles.formGroupHalf]}>
              <Text style={styles.label}>Área Máxima (m²)</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={formData.areaMax}
                onChangeText={(text) => setFormData({ ...formData, areaMax: text })}
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Condomínio Máximo</Text>
            <TextInput
              style={styles.input}
              placeholder="R$ 0"
              keyboardType="numeric"
              value={formData.condominiumMax}
              onChangeText={(text) => setFormData({ ...formData, condominiumMax: text })}
            />
          </View>

          <View style={styles.formGroup}>
            <View style={styles.switchContainer}>
              <Text style={styles.label}>Mobiliado</Text>
              <Switch
                value={formData.furnished}
                onValueChange={(value) => setFormData({ ...formData, furnished: value })}
                trackColor={{ false: '#E5E7EB', true: '#0c61b2' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <View style={styles.switchContainer}>
              <Text style={styles.label}>Perfil Ativo</Text>
              <Switch
                value={formData.isActive}
                onValueChange={(value) => setFormData({ ...formData, isActive: value })}
                trackColor={{ false: '#E5E7EB', true: '#10B981' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          <View style={styles.buttonRow}>
            {editingProfile && (
              <TouchableOpacity style={styles.cancelButton} onPress={handleReset}>
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Save size={20} color="#FFFFFF" />
              <Text style={styles.saveButtonText}>
                {editingProfile ? 'Salvar Alterações' : 'Criar Perfil'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Modal de Confirmação de Exclusão */}
      <Modal
        transparent={true}
        visible={deleteModalVisible}
        animationType="fade"
        onRequestClose={cancelDelete}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirmar exclusão</Text>
            <Text style={styles.modalMessage}>
              Tem certeza que deseja excluir este perfil?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={cancelDelete}
              >
                <Text style={styles.modalCancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDeleteButton}
                onPress={confirmDelete}
              >
                <Text style={styles.modalDeleteButtonText}>Excluir</Text>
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
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 40,
  },
  profilesSection: {
    marginBottom: 32,
  },
  formSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  profileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  profileStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  profileStatusText: {
    fontSize: 12,
    color: '#6B7280',
  },
  profileActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  editButtonText: {
    fontSize: 12,
    color: '#0c61b2',
    fontWeight: '600',
  },
  deleteButton: {
    padding: 6,
  },
  profileDetails: {
    gap: 4,
  },
  profileDetailText: {
    fontSize: 12,
    color: '#6B7280',
  },
  formGroup: {
    marginBottom: 16,
  },
  formGroupHalf: {
    flex: 1,
    marginRight: 8,
  },
  formGroupThird: {
    flex: 1,
    marginRight: 8,
  },
  formRow: {
    flexDirection: 'row',
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1F2937',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  typeButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeButtonActive: {
    backgroundColor: '#0c61b2',
    borderColor: '#0c61b2',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  typeButtonTextActive: {
    color: '#FFFFFF',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  saveButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#0c61b2',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  modalMessage: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 24,
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  modalCancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  modalDeleteButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#EF4444',
    alignItems: 'center',
  },
  modalDeleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

