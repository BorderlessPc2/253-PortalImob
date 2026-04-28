import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../../firebase';

export interface Review {
  id: string;
  propertyId: string;
  userId: string;
  userName: string;
  rating: number; // 1-5 stars
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Fetch all reviews for a property
 */
export async function getPropertyReviews(propertyId: string): Promise<Review[]> {
  try {
    const reviewsRef = collection(db, 'reviews');
    const q = query(
      reviewsRef,
      where('propertyId', '==', propertyId)
    );
    const snapshot = await getDocs(q);
    
    const reviews: Review[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      reviews.push({
        id: docSnap.id,
        propertyId: data.propertyId,
        userId: data.userId,
        userName: data.userName,
        rating: data.rating,
        comment: data.comment,
        createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt),
        updatedAt: data.updatedAt?.toDate?.() || new Date(data.updatedAt),
      });
    });
    
    // Ordenar por data de criação (mais recente primeiro) no código
    reviews.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    
    return reviews;
  } catch (error) {
    console.error('Erro ao buscar reviews:', error);
    throw error;
  }
}

/**
 * Create a new review
 */
export async function createReview(
  propertyId: string,
  userId: string,
  userName: string,
  rating: number,
  comment: string
): Promise<string> {
  try {
    const reviewsRef = collection(db, 'reviews');
    const now = Timestamp.now();
    
    const docRef = await addDoc(reviewsRef, {
      propertyId,
      userId,
      userName,
      rating: Math.min(5, Math.max(1, rating)),
      comment,
      createdAt: now,
      updatedAt: now,
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Erro ao criar review:', error);
    throw error;
  }
}

/**
 * Update an existing review
 */
export async function updateReview(
  reviewId: string,
  updates: { rating?: number; comment?: string }
): Promise<void> {
  try {
    const reviewRef = doc(db, 'reviews', reviewId);
    const updateData: any = { updatedAt: Timestamp.now() };
    
    if (updates.rating !== undefined) {
      updateData.rating = Math.min(5, Math.max(1, updates.rating));
    }
    if (updates.comment !== undefined) {
      updateData.comment = updates.comment;
    }
    
    await updateDoc(reviewRef, updateData);
  } catch (error) {
    console.error('Erro ao atualizar review:', error);
    throw error;
  }
}

/**
 * Delete a review
 */
export async function deleteReview(reviewId: string): Promise<void> {
  try {
    const reviewRef = doc(db, 'reviews', reviewId);
    await deleteDoc(reviewRef);
  } catch (error) {
    console.error('Erro ao deletar review:', error);
    throw error;
  }
}

/**
 * Calculate average rating for a property
 */
export async function getPropertyAverageRating(propertyId: string): Promise<number> {
  try {
    const reviews = await getPropertyReviews(propertyId);
    
    if (reviews.length === 0) return 0;
    
    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    return Math.round((totalRating / reviews.length) * 10) / 10;
  } catch (error) {
    console.error('Erro ao calcular rating médio:', error);
    return 0;
  }
}
