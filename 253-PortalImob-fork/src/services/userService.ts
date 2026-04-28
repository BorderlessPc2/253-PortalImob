import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  query, 
  where, 
  getDocs,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../../firebase';
import { User, UserRole } from '../types';

const COLLECTION_NAME = 'users';

/**
 * Cria um novo usuário na coleção users do Firestore
 */
export async function createUser(
  userId: string,
  email: string,
  role: UserRole,
  data?: Partial<Omit<User, 'id' | 'email' | 'role' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const userRef = doc(db, COLLECTION_NAME, userId);
  
  const userData: Omit<User, 'id'> = {
    email,
    role,
    name: data?.name || '',
    phone: data?.phone || '',
    isActive: data?.isActive !== undefined ? data.isActive : true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await setDoc(userRef, {
    ...userData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/**
 * Busca um usuário pelo ID
 */
export async function getUserById(userId: string): Promise<User | null> {
  const userRef = doc(db, COLLECTION_NAME, userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    return null;
  }

  const data = userSnap.data();
  return {
    id: userSnap.id,
    email: data.email,
    name: data.name,
    phone: data.phone,
    role: data.role,
    isActive: data.isActive ?? true,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
}

/**
 * Busca um usuário pelo email
 */
export async function getUserByEmail(email: string): Promise<User | null> {
  const q = query(collection(db, COLLECTION_NAME), where('email', '==', email));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) {
    return null;
  }

  const docSnap = querySnapshot.docs[0];
  const data = docSnap.data();
  
  return {
    id: docSnap.id,
    email: data.email,
    name: data.name,
    phone: data.phone,
    role: data.role,
    isActive: data.isActive ?? true,
    createdAt: data.createdAt?.toDate() || new Date(),
    updatedAt: data.updatedAt?.toDate() || new Date(),
  };
}

/**
 * Atualiza os dados de um usuário
 */
export async function updateUser(
  userId: string,
  data: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const userRef = doc(db, COLLECTION_NAME, userId);
  
  await updateDoc(userRef, {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Atualiza a role de um usuário
 */
export async function updateUserRole(userId: string, role: UserRole): Promise<void> {
  await updateUser(userId, { role });
}

/**
 * Cria um usuário a partir de um email existente no Firebase Auth
 * Útil para migrar usuários existentes que não têm documento na coleção users
 */
export async function createUserFromEmail(
  email: string,
  role: UserRole = 'cliente',
  additionalData?: Partial<Omit<User, 'id' | 'email' | 'role' | 'createdAt' | 'updatedAt'>>
): Promise<string> {
  // Verificar se já existe
  const existingUser = await getUserByEmail(email);
  if (existingUser) {
    console.log(`Usuário ${email} já existe com ID: ${existingUser.id}`);
    return existingUser.id;
  }

  // Criar com ID baseado no email (normalizado)
  // NOTA: Idealmente, você deveria usar o UID do Firebase Auth
  const userId = email.toLowerCase().replace(/[^a-z0-9]/g, '_');
  
  await createUser(userId, email, role, additionalData);
  return userId;
}

