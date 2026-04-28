import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Modal,
} from 'react-native';
import { Plus, X, MapPin, Bed, Bath, Square, Car, Camera, Image as ImageIcon } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useToast } from '../contexts/ToastContext';
import AlertModal from '../components/AlertModal';

interface AdvertisementFormScreenProps {
  advertiserType: 'corretor' | 'imobiliaria' | 'incorporadora';
  onContinue: (formData: any) => void | Promise<void>;
  onBack: () => void;
}

export default function AdvertisementFormScreen({ 
  advertiserType, 
  onContinue, 
  onBack 
}: AdvertisementFormScreenProps) {
  const { showError } = useToast();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    priceType: 'venda' as 'venda' | 'aluguel' | 'temporada',
    cep: '',
    city: '',
    neighborhood: '',
    address: '',
    number: '',
    complement: '',
    bedrooms: '',
    bathrooms: '',
    parkingSpaces: '',
    area: '',
    furnished: false,
    condominiumName: '',
    condominiumValue: '',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    contactWhatsapp: '',
    amenities: [] as string[],
    images: [] as string[],
  });

  const [newAmenity, setNewAmenity] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [imagePickerModalVisible, setImagePickerModalVisible] = useState(false);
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

  const formatCep = (value: string): string => {
    // Remove todos os caracteres não numéricos
    const numbers = value.replace(/\D/g, '');
    
    // Limita a 8 dígitos
    const limitedNumbers = numbers.slice(0, 8);
    
    // Aplica a formatação XXXXX-XXX
    if (limitedNumbers.length <= 5) {
      return limitedNumbers;
    } else {
      return `${limitedNumbers.slice(0, 5)}-${limitedNumbers.slice(5)}`;
    }
  };

  const formatPrice = (value: string): string => {
    // Remove todos os caracteres não numéricos
    const numbers = value.replace(/\D/g, '');
    
    // Se não houver números, retorna vazio
    if (!numbers) return '';
    
    // Converte para número e divide por 100 para obter centavos
    const number = parseInt(numbers, 10);
    
    // Formata como moeda brasileira
    const formatted = (number / 100).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    
    return formatted;
  };

  const formatPhone = (value: string): string => {
    // Remove todos os caracteres não numéricos
    const numbers = value.replace(/\D/g, '');
    
    // Limita a 11 dígitos
    const limitedNumbers = numbers.slice(0, 11);
    
    // Aplica a formatação (XX) XXXXX-XXXX
    if (limitedNumbers.length <= 2) {
      return limitedNumbers;
    } else if (limitedNumbers.length <= 7) {
      return `(${limitedNumbers.slice(0, 2)}) ${limitedNumbers.slice(2)}`;
    } else {
      return `(${limitedNumbers.slice(0, 2)}) ${limitedNumbers.slice(2, 7)}-${limitedNumbers.slice(7)}`;
    }
  };

  const fetchCepData = async (cep: string) => {
    // Remove formatação do CEP
    const cleanCep = cep.replace(/\D/g, '');
    
    // Verifica se tem 8 dígitos
    if (cleanCep.length !== 8) {
      return;
    }

    setIsLoadingCep(true);
    
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await response.json();
      
      if (!data.erro) {
        setFormData(prev => ({
          ...prev,
          city: data.localidade || '',
          neighborhood: data.bairro || '',
          address: data.logradouro || '',
        }));
      } else {
        showAlert('Erro', 'CEP não encontrado. Verifique e tente novamente.', 'error');
      }
    } catch (error) {
      showAlert('Erro', 'Erro ao buscar CEP. Verifique sua conexão e tente novamente.', 'error');
    } finally {
      setIsLoadingCep(false);
    }
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    if (field === 'cep') {
      const formattedCep = formatCep(value as string);
      setFormData(prev => ({ ...prev, [field]: formattedCep }));
      
      // Busca o CEP quando tiver 8 dígitos
      const cleanCep = formattedCep.replace(/\D/g, '');
      if (cleanCep.length === 8) {
        fetchCepData(formattedCep);
      }
    } else if (field === 'price') {
      const formattedPrice = formatPrice(value as string);
      setFormData(prev => ({ ...prev, [field]: formattedPrice }));
    } else if (field === 'contactPhone' || field === 'contactWhatsapp') {
      const formattedPhone = formatPhone(value as string);
      setFormData(prev => ({ ...prev, [field]: formattedPhone }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleAddAmenity = () => {
    if (newAmenity.trim() && !formData.amenities.includes(newAmenity.trim())) {
      setFormData(prev => ({
        ...prev,
        amenities: [...prev.amenities, newAmenity.trim()]
      }));
      setNewAmenity('');
    }
  };

  const handleRemoveAmenity = (amenity: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.filter(a => a !== amenity)
    }));
  };

  const handleOpenCamera = async () => {
    try {
      // Fechar modal primeiro
      setImagePickerModalVisible(false);
      
      // Aguardar um pouco para o modal fechar completamente
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Verificar e solicitar permissão da câmera
      if (Platform.OS !== 'web') {
        const { status: existingStatus } = await ImagePicker.getCameraPermissionsAsync();
        console.log('Status da permissão da câmera:', existingStatus);
        
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          finalStatus = status;
          console.log('Status após solicitar permissão:', status);
          
          if (finalStatus !== 'granted') {
            showAlert(
              'Permissão necessária', 
              'É necessário permitir o acesso à câmera para tirar fotos. Por favor, ative a permissão nas configurações do dispositivo.',
              'error'
            );
            return;
          }
        }
      }

      console.log('Tentando abrir a câmera...');
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      console.log('Resultado da câmera:', result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newImages = result.assets.map(asset => asset.uri);
        console.log('Imagens capturadas:', newImages);
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, ...newImages]
        }));
      } else {
        console.log('Câmera foi cancelada ou nenhuma imagem capturada');
      }
    } catch (error: any) {
      console.error('Erro ao abrir câmera:', error);
      console.error('Detalhes do erro:', JSON.stringify(error, null, 2));
      showAlert('Erro', `Não foi possível abrir a câmera. ${error.message || 'Verifique se a câmera está disponível.'}`, 'error');
    }
  };

  const handleOpenGallery = async () => {
    try {
      setImagePickerModalVisible(false);
      
      // Verificar e solicitar permissão da galeria
      if (Platform.OS !== 'web') {
        const { status: existingStatus } = await ImagePicker.getMediaLibraryPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          finalStatus = status;
          
          if (finalStatus !== 'granted') {
            showAlert(
              'Permissão necessária', 
              'É necessário permitir o acesso à galeria para selecionar fotos. Por favor, ative a permissão nas configurações do dispositivo.',
              'error'
            );
            return;
          }
        }
      }

      // Aguardar um pouco para o modal fechar completamente
      await new Promise(resolve => setTimeout(resolve, 300));

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newImages = result.assets.map(asset => asset.uri);
        const remainingSlots = 5 - formData.images.length;
        const imagesToAdd = newImages.slice(0, remainingSlots);
        
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, ...imagesToAdd]
        }));

        if (newImages.length > remainingSlots) {
          showAlert('Aviso', `Você pode adicionar no máximo 5 fotos. ${remainingSlots} foto(s) adicionada(s).`, 'warning');
        }
      }
    } catch (error: any) {
      console.error('Erro ao abrir galeria:', error);
      showAlert('Erro', `Não foi possível abrir a galeria. ${error.message || 'Verifique se a galeria está disponível.'}`, 'error');
    }
  };

  const handleAddImage = () => {
    if (formData.images.length >= 5) {
      showAlert('Limite atingido', 'Você pode adicionar no máximo 5 fotos.', 'warning');
      return;
    }
    setImagePickerModalVisible(true);
  };

  const handleRemoveImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const validateForm = () => {
    const requiredFields = [
      'title', 'description', 'price', 'city', 'neighborhood', 'address', 'number',
      'bedrooms', 'bathrooms', 'area', 'contactName', 'contactPhone', 'contactEmail'
    ];

    for (const field of requiredFields) {
      if (!formData[field as keyof typeof formData]) {
        showAlert('Atenção', 'Por favor, preencha todos os campos obrigatórios', 'warning');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    
    try {
      // Chamar função de continuação (pode ser assíncrona)
      await onContinue(formData);
    } catch (error) {
      console.error('Erro ao processar formulário:', error);
      showAlert('Erro', 'Não foi possível processar o formulário. Tente novamente.', 'error');
    } finally {
      setIsLoading(false);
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
          <Text style={styles.welcomeText}>Cadastro do Anúncio</Text>
          <Text style={styles.subtitleText}>
            Preencha os dados do seu imóvel
          </Text>
        </View>


        {/* Form */}
        <View style={styles.formContainer}>
          {/* Basic Info */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Informações Básicas</Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Título do Anúncio *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Apartamento 2 quartos no Centro"
                placeholderTextColor="#9CA3AF"
                value={formData.title}
                onChangeText={(value) => handleInputChange('title', value)}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Descrição *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Descreva o imóvel..."
                placeholderTextColor="#9CA3AF"
                value={formData.description}
                onChangeText={(value) => handleInputChange('description', value)}
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.rowContainer}>
              <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>Preço(R$): *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="1.000.000,00"
                  placeholderTextColor="#9CA3AF"
                  value={formData.price}
                  onChangeText={(value) => handleInputChange('price', value)}
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>Tipo *</Text>
                <View style={styles.typeButtons}>
                  {(['venda', 'aluguel', 'temporada'] as const).map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.typeButton,
                        formData.priceType === type && styles.typeButtonActive
                      ]}
                      onPress={() => handleInputChange('priceType', type)}
                    >
                      <Text 
                        style={[
                          styles.typeButtonText,
                          formData.priceType === type && styles.typeButtonTextActive
                        ]}
                        numberOfLines={1}
                      >
                        {getTypeLabel(type)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </View>

          {/* Location */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Localização</Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>CEP</Text>
              <TextInput
                style={styles.input}
                placeholder="00000-000"
                placeholderTextColor="#9CA3AF"
                value={formData.cep}
                onChangeText={(value) => handleInputChange('cep', value)}
                keyboardType="numeric"
                maxLength={9}
              />
              {isLoadingCep && (
                <Text style={styles.cepLoadingText}>Buscando dados do CEP...</Text>
              )}
            </View>
            
            <View style={styles.rowContainer}>
              <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>Cidade *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="São Paulo"
                  placeholderTextColor="#9CA3AF"
                  value={formData.city}
                  onChangeText={(value) => handleInputChange('city', value)}
                  editable={!isLoadingCep}
                />
              </View>
              <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>Bairro *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Centro"
                  placeholderTextColor="#9CA3AF"
                  value={formData.neighborhood}
                  onChangeText={(value) => handleInputChange('neighborhood', value)}
                  editable={!isLoadingCep}
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Endereço *</Text>
              <TextInput
                style={styles.input}
                placeholder="Rua Augusta"
                placeholderTextColor="#9CA3AF"
                value={formData.address}
                onChangeText={(value) => handleInputChange('address', value)}
                editable={!isLoadingCep}
              />
            </View>

            <View style={styles.rowContainer}>
              <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>Número *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="1000"
                  placeholderTextColor="#9CA3AF"
                  value={formData.number}
                  onChangeText={(value) => handleInputChange('number', value)}
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>Complemento</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Apto 101"
                  placeholderTextColor="#9CA3AF"
                  value={formData.complement}
                  onChangeText={(value) => handleInputChange('complement', value)}
                />
              </View>
            </View>
          </View>

          {/* Property Details */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Características do Imóvel</Text>
            
            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Bed size={20} color="#6B7280" />
                <Text style={styles.detailLabel}>Quartos</Text>
                <TextInput
                  style={styles.detailInput}
                  placeholder="2"
                  placeholderTextColor="#9CA3AF"
                  value={formData.bedrooms}
                  onChangeText={(value) => handleInputChange('bedrooms', value)}
                  keyboardType="numeric"
                />
              </View>
              
              <View style={styles.detailItem}>
                <Bath size={20} color="#6B7280" />
                <Text style={styles.detailLabel}>Banheiros</Text>
                <TextInput
                  style={styles.detailInput}
                  placeholder="2"
                  placeholderTextColor="#9CA3AF"
                  value={formData.bathrooms}
                  onChangeText={(value) => handleInputChange('bathrooms', value)}
                  keyboardType="numeric"
                />
              </View>
              
              <View style={styles.detailItem}>
                <Car size={20} color="#6B7280" />
                <Text style={styles.detailLabel}>Vagas</Text>
                <TextInput
                  style={styles.detailInput}
                  placeholder="1"
                  placeholderTextColor="#9CA3AF"
                  value={formData.parkingSpaces}
                  onChangeText={(value) => handleInputChange('parkingSpaces', value)}
                  keyboardType="numeric"
                />
              </View>
              
              <View style={styles.detailItem}>
                <Square size={20} color="#6B7280" />
                <Text style={styles.detailLabel}>Área (m²)</Text>
                <TextInput
                  style={styles.detailInput}
                  placeholder="85"
                  placeholderTextColor="#9CA3AF"
                  value={formData.area}
                  onChangeText={(value) => handleInputChange('area', value)}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.checkboxContainer}>
              <TouchableOpacity
                style={styles.checkbox}
                onPress={() => handleInputChange('furnished', !formData.furnished)}
              >
                <View style={[
                  styles.checkboxInner,
                  formData.furnished && styles.checkboxInnerActive
                ]}>
                  {formData.furnished && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <Text style={styles.checkboxLabel}>Imóvel mobiliado</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Images */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Fotos do Imóvel</Text>
            <Text style={styles.sectionSubtitle}>Adicione fotos (opcional)</Text>
            
            <View style={styles.imagesContainer}>
              {formData.images.map((image, index) => (
                <View key={index} style={styles.imageItem}>
                  <Image source={{ uri: image }} style={styles.imagePreview} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => handleRemoveImage(index)}
                  >
                    <X size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ))}
              
              {formData.images.length < 5 && (
                <TouchableOpacity style={styles.addImageButton} onPress={handleAddImage}>
                  <Plus size={24} color="#6B7280" />
                  <Text style={styles.addImageText}>Adicionar Foto</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Image Picker Modal */}
          <Modal
            visible={imagePickerModalVisible}
            transparent={true}
            animationType="slide"
            onRequestClose={() => setImagePickerModalVisible(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Selecionar Foto</Text>
                <Text style={styles.modalSubtitle}>Escolha como deseja adicionar a foto</Text>
                
                <TouchableOpacity style={styles.modalOption} onPress={handleOpenCamera}>
                  <View style={styles.modalOptionIcon}>
                    <Camera size={24} color="#1E3A8A" />
                  </View>
                  <Text style={styles.modalOptionText}>Tirar Foto</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.modalOption} onPress={handleOpenGallery}>
                  <View style={styles.modalOptionIcon}>
                    <ImageIcon size={24} color="#1E3A8A" />
                  </View>
                  <Text style={styles.modalOptionText}>Escolher da Galeria</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.modalCancelButton} 
                  onPress={() => setImagePickerModalVisible(false)}
                >
                  <Text style={styles.modalCancelText}>Cancelar</Text>
                </TouchableOpacity>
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

          {/* Amenities */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Comodidades</Text>
            
            <View style={styles.amenitiesContainer}>
              {formData.amenities.map((amenity, index) => (
                <View key={index} style={styles.amenityChip}>
                  <Text style={styles.amenityText}>{amenity}</Text>
                  <TouchableOpacity
                    onPress={() => handleRemoveAmenity(amenity)}
                    style={styles.removeAmenityButton}
                  >
                    <X size={14} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
            
            <View style={styles.addAmenityContainer}>
              <TextInput
                style={styles.amenityInput}
                placeholder="Ex: Piscina, Academia, Salão de Festas"
                placeholderTextColor="#9CA3AF"
                value={newAmenity}
                onChangeText={setNewAmenity}
                onSubmitEditing={handleAddAmenity}
              />
              <TouchableOpacity style={styles.addAmenityButton} onPress={handleAddAmenity}>
                <Plus size={16} color="#1E3A8A" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Contact */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Dados de Contato</Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Nome *</Text>
              <TextInput
                style={styles.input}
                placeholder="Seu nome completo"
                placeholderTextColor="#9CA3AF"
                value={formData.contactName}
                onChangeText={(value) => handleInputChange('contactName', value)}
              />
            </View>

            <View style={styles.rowContainer}>
              <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>Telefone *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="(11) 99999-9999"
                  placeholderTextColor="#9CA3AF"
                  value={formData.contactPhone}
                  onChangeText={(value) => handleInputChange('contactPhone', value)}
                  keyboardType="phone-pad"
                />
              </View>
              <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>WhatsApp</Text>
                <TextInput
                  style={styles.input}
                  placeholder="(11) 99999-9999"
                  placeholderTextColor="#9CA3AF"
                  value={formData.contactWhatsapp}
                  onChangeText={(value) => handleInputChange('contactWhatsapp', value)}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email *</Text>
              <TextInput
                style={styles.input}
                placeholder="seu@email.com"
                placeholderTextColor="#9CA3AF"
                value={formData.contactEmail}
                onChangeText={(value) => handleInputChange('contactEmail', value)}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            <Text style={styles.submitButtonText}>
              {isLoading ? 'Salvando...' : 'Continuar'}
            </Text>
          </TouchableOpacity>

          {/* Back Button */}
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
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
  formContainer: {
    flex: 1,
    paddingBottom: 30,
  },
  sectionContainer: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    color: '#1F2937',
  },
  cepLoadingText: {
    fontSize: 12,
    color: '#1E3A8A',
    marginTop: 4,
    fontStyle: 'italic',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  rowContainer: {
    flexDirection: 'row',
  },
  typeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    flex: 1,
    flexShrink: 1,
    minWidth: 70,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#1E3A8A',
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
  },
  typeButtonTextActive: {
    color: '#FFFFFF',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 16,
  },
  detailItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
    marginBottom: 8,
  },
  detailInput: {
    width: '100%',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingVertical: 8,
  },
  checkboxContainer: {
    marginTop: 16,
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxInner: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxInnerActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 16,
    color: '#374151',
  },
  imagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageItem: {
    position: 'relative',
    width: 80,
    height: 80,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageButton: {
    width: 80,
    height: 80,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  amenitiesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  amenityText: {
    color: '#FFFFFF',
    fontSize: 14,
    marginRight: 6,
  },
  removeAmenityButton: {
    marginLeft: 4,
  },
  addAmenityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amenityInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  addAmenityButton: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 10,
  },
  submitButton: {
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
  submitButtonDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
    textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  modalOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  modalOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  modalCancelButton: {
    marginTop: 12,
    padding: 16,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
});
