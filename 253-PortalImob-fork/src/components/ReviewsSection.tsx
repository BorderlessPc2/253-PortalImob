import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
  Modal,
} from 'react-native';
import { Star, Trash2 } from 'lucide-react-native';
import { auth } from '../../firebase';
import { useToast } from '../contexts/ToastContext';
import {
  getPropertyReviews,
  createReview,
  updateReview,
  deleteReview,
  getPropertyAverageRating,
} from '../services/reviewService';

interface Review {
  id: string;
  propertyId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ReviewsSectionProps {
  propertyId: string;
}

export default function ReviewsSection({ propertyId }: ReviewsSectionProps) {
  const { showSuccess, showError } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [formRating, setFormRating] = useState(5);
  const [formComment, setFormComment] = useState('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState<string | null>(null);

  useEffect(() => {
    loadReviews();
  }, [propertyId]);

  const loadReviews = async () => {
    try {
      setIsLoading(true);
      const loadedReviews = await getPropertyReviews(propertyId);
      setReviews(loadedReviews);
      
      const avgRating = await getPropertyAverageRating(propertyId);
      setAverageRating(avgRating);
    } catch (error) {
      console.error('Erro ao carregar reviews:', error);
      showError('Não foi possível carregar as avaliações');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!auth.currentUser) {
      showError('Você precisa estar logado para avaliar');
      return;
    }

    if (!formComment.trim()) {
      showError('Por favor, escreva um comentário');
      return;
    }

    try {
      setIsSubmitting(true);
      
      await createReview(
        propertyId,
        auth.currentUser.uid,
        auth.currentUser.displayName || 'Usuário',
        formRating,
        formComment
      );
      
      showSuccess('Avaliação enviada com sucesso!');
      setFormRating(5);
      setFormComment('');
      setShowForm(false);
      
      // Recarregar reviews
      await loadReviews();
    } catch (error) {
      console.error('Erro ao enviar avaliação:', error);
      showError('Não foi possível enviar a avaliação');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReview = (reviewId: string) => {
    setReviewToDelete(reviewId);
    setDeleteModalVisible(true);
  };

  const confirmDeleteReview = async () => {
    if (!reviewToDelete) return;
    
    try {
      await deleteReview(reviewToDelete);
      showSuccess('Avaliação deletada com sucesso!');
      setDeleteModalVisible(false);
      setReviewToDelete(null);
      await loadReviews();
    } catch (error) {
      console.error('Erro ao deletar review:', error);
      showError('Não foi possível deletar a avaliação');
    }
  };

  const cancelDeleteReview = () => {
    setDeleteModalVisible(false);
    setReviewToDelete(null);
  };

  const renderStars = (rating: number, interactive = false, onPress?: (r: number) => void) => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => onPress?.(star)}
            disabled={!interactive}
            activeOpacity={interactive ? 0.6 : 1}
          >
            <Star
              size={interactive ? 28 : 16}
              color={star <= rating ? '#F59E0B' : '#D1D5DB'}
              fill={star <= rating ? '#F59E0B' : 'none'}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E3A8A" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Avaliações</Text>

      {/* Rating Summary */}
      <View style={styles.ratingSummary}>
        <View style={styles.ratingStats}>
          <Text style={styles.averageRating}>{averageRating.toFixed(1)}</Text>
          <View>
            {renderStars(Math.round(averageRating))}
            <Text style={styles.reviewCount}>
              {reviews.length} {reviews.length === 1 ? 'avaliação' : 'avaliações'}
            </Text>
          </View>
        </View>
        
        {!showForm && (
          <TouchableOpacity
            style={styles.addReviewButton}
            onPress={() => setShowForm(true)}
          >
            <Text style={styles.addReviewButtonText}>Avaliar</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Form to add review */}
      {showForm && (
        <View style={styles.reviewForm}>
          <Text style={styles.formLabel}>Sua avaliação</Text>
          {renderStars(formRating, true, setFormRating)}

          <Text style={styles.formLabel}>Comentário</Text>
          <TextInput
            style={styles.commentInput}
            placeholder="Compartilhe sua experiência com esta propriedade..."
            placeholderTextColor="#9CA3AF"
            value={formComment}
            onChangeText={setFormComment}
            multiline
            numberOfLines={4}
          />

          <View style={styles.formButtons}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                setShowForm(false);
                setFormRating(5);
                setFormComment('');
              }}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleSubmitReview}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>Enviar</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            Nenhuma avaliação ainda. Seja o primeiro a avaliar!
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.reviewsList}>
          {reviews.map((review) => {
            const isOwner = auth.currentUser?.uid === review.userId;
            return (
              <View key={review.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <View>
                    <Text style={styles.reviewAuthor}>{review.userName}</Text>
                    {renderStars(review.rating)}
                    <Text style={styles.reviewDate}>
                      {new Date(review.createdAt).toLocaleDateString('pt-BR')}
                    </Text>
                  </View>
                  {isOwner && (
                    <TouchableOpacity
                      onPress={() => handleDeleteReview(review.id)}
                      style={styles.deleteButton}
                    >
                      <Trash2 size={18} color="#EF4444" />
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={styles.reviewComment}>{review.comment}</Text>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* Modal de Confirmação de Exclusão */}
      <Modal
        transparent={true}
        visible={deleteModalVisible}
        animationType="fade"
        onRequestClose={cancelDeleteReview}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Deletar Avaliação</Text>
            <Text style={styles.modalMessage}>
              Tem certeza que deseja deletar esta avaliação?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={cancelDeleteReview}
              >
                <Text style={styles.modalCancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDeleteButton}
                onPress={confirmDeleteReview}
              >
                <Text style={styles.modalDeleteButtonText}>Deletar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    paddingHorizontal: 0,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  ratingSummary: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratingStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  averageRating: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  reviewCount: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  addReviewButton: {
    backgroundColor: '#1E3A8A',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  addReviewButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  reviewForm: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
    marginTop: 12,
  },
  commentInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#1F2937',
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  formButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#6B7280',
    fontWeight: '600',
    fontSize: 14,
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#1E3A8A',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  reviewsList: {
    maxHeight: 400,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyState: {
    paddingHorizontal: 20,
    paddingVertical: 30,
    alignItems: 'center',
  },
  emptyStateText: {
    color: '#6B7280',
    textAlign: 'center',
    fontSize: 14,
  },
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  reviewAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  reviewDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  reviewComment: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
  },
  deleteButton: {
    padding: 8,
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
