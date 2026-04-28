import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '../../firebase';
import { Property, Advertisement } from '../types';

const COLLECTION_NAME = 'advertisements';

/**
 * Converte dados do formulário para o formato Advertisement
 */
export function formatAdvertisementData(
  formData: any,
  advertiserType: 'corretor' | 'imobiliaria' | 'incorporadora'
): Omit<Advertisement, 'id' | 'createdAt' | 'updatedAt'> {
  const userId = auth.currentUser?.uid || '';
  
  // Converter preço de string formatada para number
  const priceString = formData.price.replace(/\./g, '').replace(',', '.');
  const price = parseFloat(priceString) || 0;

  return {
    advertiserId: userId,
    title: formData.title,
    description: formData.description,
    price: price,
    priceType: formData.priceType,
    location: {
      city: formData.city,
      neighborhood: formData.neighborhood,
      address: `${formData.address}, ${formData.number}${formData.complement ? ` - ${formData.complement}` : ''}`,
      coordinates: {
        latitude: 0, // Será atualizado se necessário
        longitude: 0
      }
    },
    bedrooms: parseInt(formData.bedrooms) || 0,
    bathrooms: parseInt(formData.bathrooms) || 0,
    parkingSpaces: parseInt(formData.parkingSpaces) || 0,
    area: parseFloat(formData.area) || 0,
    images: formData.images && formData.images.length > 0 
      ? formData.images 
      : ['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400'],
    amenities: formData.amenities || [],
    furnished: formData.furnished || false,
    condominium: {
      name: formData.condominiumName || '',
      value: parseFloat(formData.condominiumValue?.replace(/\./g, '').replace(',', '.') || '0') || 0
    },
    contact: {
      name: formData.contactName || '',
      phone: formData.contactPhone || '',
      email: formData.contactEmail || '',
      whatsapp: formData.contactWhatsapp || ''
    },
    status: 'active',
    featured: false
  };
}

/**
 * Salva um novo anúncio no Firestore
 */
export async function saveAdvertisement(
  formData: any,
  advertiserType: 'corretor' | 'imobiliaria' | 'incorporadora'
): Promise<string> {
  try {
    const advertisementData = formatAdvertisementData(formData, advertiserType);
    
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      ...advertisementData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    return docRef.id;
  } catch (error) {
    console.error('Erro ao salvar anúncio:', error);
    throw error;
  }
}

/**
 * Busca todos os anúncios ativos do Firestore
 */
export async function getActiveAdvertisements(): Promise<Property[]> {
  try {
    // Primeiro buscar apenas por status para evitar problemas de índice
    const q = query(
      collection(db, COLLECTION_NAME),
      where('status', '==', 'active')
    );

    const querySnapshot = await getDocs(q);
    const advertisements: Property[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      
      // Converter timestamps do Firestore para Date
      const createdAt = data.createdAt?.toDate() || new Date();
      const updatedAt = data.updatedAt?.toDate() || new Date();

      // Imagem padrão se não houver imagens
      const images = data.images && data.images.length > 0 
        ? data.images 
        : ['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400'];

      advertisements.push({
        id: doc.id,
        title: data.title,
        price: data.price,
        priceType: data.priceType,
        propertyType: data.propertyType,
        petsAllowed: data.petsAllowed,
        location: data.location,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        parkingSpaces: data.parkingSpaces,
        area: data.area,
        images: images,
        description: data.description || '',
        amenities: data.amenities || [],
        furnished: data.furnished || false,
        condominium: data.condominium || { name: '', value: 0 },
        contact: data.contact || {
          name: '',
          phone: '',
          email: '',
          whatsapp: ''
        },
        featured: data.featured || false,
        createdAt,
        updatedAt
      });
    });

    // Ordenar por data de criação (mais recentes primeiro)
    advertisements.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return advertisements;
  } catch (error) {
    console.error('Erro ao buscar anúncios:', error);
    return [];
  }
}
