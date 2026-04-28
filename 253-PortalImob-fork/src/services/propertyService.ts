import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { FilterOptions, Property } from '../types';

export async function fetchProperties(
  filters: FilterOptions,
  searchQuery?: string
): Promise<Property[]> {
  try {
    const constraints: any[] = [];

    if (filters.type) {
      constraints.push(where('priceType', '==', filters.type));
    }

    if (filters.furnished !== undefined) {
      constraints.push(where('furnished', '==', filters.furnished));
    }

    if (filters.location?.city) {
      constraints.push(where('location.city', '==', filters.location.city));
    }

    if (filters.location?.neighborhood) {
      constraints.push(
        where('location.neighborhood', '==', filters.location.neighborhood)
      );
    }

    constraints.push(orderBy('createdAt', 'desc'));

    const q = query(
      collection(db, 'properties'),
      ...constraints,
      limit(50)
    );

    const snapshot = await getDocs(q);

    let results: Property[] = snapshot.docs.map(doc => {
      const data = doc.data() as Omit<Property, 'id'>;

      return {
        id: doc.id,
        ...data,
      };
    });

    // 🔎 Filtros de faixa e busca textual (client-side)
    if (filters.bedrooms) {
      results = results.filter(p => p.bedrooms >= filters.bedrooms!);
    }

    if (filters.parkingSpaces) {
      results = results.filter(p => p.parkingSpaces >= filters.parkingSpaces!);
    }

    if (filters.priceRange?.min !== undefined) {
      results = results.filter(p => p.price >= filters.priceRange!.min);
    }

    if (filters.priceRange?.max !== undefined) {
      results = results.filter(p => p.price <= filters.priceRange!.max);
    }

    if (filters.areaRange?.min !== undefined) {
      results = results.filter(p => p.area >= filters.areaRange!.min);
    }

    if (filters.areaRange?.max !== undefined) {
      results = results.filter(p => p.area <= filters.areaRange!.max);
    }

    // 🔎 Busca textual (client-side)
    if (searchQuery) {
      const text = searchQuery.toLowerCase();
      results = results.filter(p =>
        p.title.toLowerCase().includes(text) ||
        p.location.city.toLowerCase().includes(text) ||
        p.location.neighborhood.toLowerCase().includes(text)
      );
    }

    return results;
  } catch (error) {
    console.error('Erro ao buscar imóveis:', error);
    return [];
  }
}
