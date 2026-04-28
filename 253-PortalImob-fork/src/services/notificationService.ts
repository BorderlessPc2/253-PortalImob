import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Property, NotificationProfile } from '../types';

// Configurar como as notificações devem ser tratadas quando o app está em foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface PushNotificationData extends Record<string, unknown> {
  propertyId: string;
  profileId: string;
  profileName: string;
}

/**
 * Solicita permissão para enviar notificações push
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return false;
    }

    // Configurar canal de notificação para Android
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('property-alerts', {
        name: 'Alertas de Imóveis',
        description: 'Notificações sobre novos imóveis que correspondem ao seu perfil',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#1E3A8A',
        sound: 'default',
      });
    }

    return true;
  } catch (error) {
    console.error('Erro ao solicitar permissão de notificação:', error);
    return false;
  }
}

/**
 * Verifica se o usuário tem permissão para notificações
 */
export async function hasNotificationPermission(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Erro ao verificar permissão de notificação:', error);
    return false;
  }
}

/**
 * Obtém o token de notificação do dispositivo
 */
export async function getNotificationToken(): Promise<string | null> {
  try {
    const hasPermission = await hasNotificationPermission();
    if (!hasPermission) {
      return null;
    }

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: 'f7201959-af8a-4b49-8019-ac8694fa2ccb',
    });
    return tokenData.data;
  } catch (error) {
    console.error('Erro ao obter token de notificação:', error);
    return null;
  }
}

/**
 * Envia uma notificação push local sobre um novo imóvel
 */
export async function sendPropertyNotification(
  property: Property,
  profile: NotificationProfile
): Promise<void> {
  try {
    const hasPermission = await hasNotificationPermission();
    if (!hasPermission) {
      console.log('Permissão de notificação não concedida');
      return;
    }

    const priceText =
      property.priceType === 'venda'
        ? `R$ ${property.price.toLocaleString('pt-BR')}`
        : property.priceType === 'aluguel'
        ? `R$ ${property.price.toLocaleString('pt-BR')}/mês`
        : `R$ ${property.price.toLocaleString('pt-BR')}/dia`;

    const locationText = `${property.location.neighborhood}, ${property.location.city}`;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🏠 Novo imóvel encontrado!',
        body: `${property.title}\n${priceText} - ${locationText}`,
        data: {
          propertyId: property.id,
          profileId: profile.id,
          profileName: profile.name,
        } as PushNotificationData,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: null,
    });
  } catch (error) {
    console.error('Erro ao enviar notificação:', error);
  }
}

/**
 * Envia uma notificação de teste
 */
export async function sendTestNotification(): Promise<void> {
  try {
    const hasPermission = await hasNotificationPermission();
    if (!hasPermission) {
      throw new Error('Permissão de notificação não concedida');
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🔔 Teste de Notificação',
        body: 'Esta é uma notificação de teste. Se você recebeu isso, as notificações push estão funcionando!',
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: null,
    });
  } catch (error) {
    console.error('Erro ao enviar notificação de teste:', error);
    throw error;
  }
}

/**
 * Cancela todas as notificações agendadas
 */
export async function cancelAllNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Erro ao cancelar notificações:', error);
  }
}

/**
 * Obtém o número de notificações não lidas (badge)
 */
export async function getBadgeCount(): Promise<number> {
  try {
    return await Notifications.getBadgeCountAsync();
  } catch (error) {
    console.error('Erro ao obter contagem de badge:', error);
    return 0;
  }
}

/**
 * Limpa o badge de notificações
 */
export async function clearBadge(): Promise<void> {
  try {
    await Notifications.setBadgeCountAsync(0);
  } catch (error) {
    console.error('Erro ao limpar badge:', error);
  }
}

/**
 * Inicializa listeners de notificação (foreground e clique)
 * Deve ser chamado UMA vez (ex: App.tsx)
 */
export function initNotificationListeners(
  onReceive?: (notification: Notifications.Notification) => void,
  onResponse?: (response: Notifications.NotificationResponse) => void
) {
  const receivedListener =
    Notifications.addNotificationReceivedListener(notification => {
      onReceive?.(notification);
    });

  const responseListener =
    Notifications.addNotificationResponseReceivedListener(response => {
      onResponse?.(response);
    });

  return {
    remove: () => {
      receivedListener.remove();
      responseListener.remove();
    },
  };
}
