export type PropertyFilters = {
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  parkingSpots?: number;
  minArea?: number;
  maxArea?: number;
  furnished?: boolean;
};

export type Property = {
  id: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  parkingSpots: number;
  area: number;
  furnished: boolean;
};

export function filterProperties(
  properties: Property[],
  filters: PropertyFilters
): Property[] {
  return properties.filter(property => {
    if (
      filters.minPrice !== undefined &&
      property.price < filters.minPrice
    ) {
      return false;
    }

    if (
      filters.maxPrice !== undefined &&
      property.price > filters.maxPrice
    ) {
      return false;
    }

    if (
      filters.bedrooms !== undefined &&
      property.bedrooms < filters.bedrooms
    ) {
      return false;
    }

    if (
      filters.bathrooms !== undefined &&
      property.bathrooms < filters.bathrooms
    ) {
      return false;
    }

    if (
      filters.parkingSpots !== undefined &&
      property.parkingSpots < filters.parkingSpots
    ) {
      return false;
    }

    if (
      filters.minArea !== undefined &&
      property.area < filters.minArea
    ) {
      return false;
    }

    if (
      filters.maxArea !== undefined &&
      property.area > filters.maxArea
    ) {
      return false;
    }

    if (
      filters.furnished !== undefined &&
      property.furnished !== filters.furnished
    ) {
      return false;
    }

    return true;
  });
}
