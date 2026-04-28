import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, setDoc, serverTimestamp, getDoc, query, where, getDocs } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBTiKQlOLCOujFhn7VEJMGYJbrREjxBAbY",
  authDomain: "acessimob-78039.firebaseapp.com",
  projectId: "acessimob-78039",
  storageBucket: "acessimob-78039.firebasestorage.app",
  messagingSenderId: "575172401677",
  appId: "1:575172401677:web:d792883d9b5bb22a1d5344"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

/**
 * Cria ou atualiza um usuário na coleção users do Firestore
 * 
 * NOTA: Este script assume que o usuário já existe no Firebase Authentication.
 * O userId deve ser o UID do Firebase Auth. Se você não souber o UID, pode:
 * 1. Verificar no Console do Firebase Authentication
 * 2. Ou deixar o script buscar automaticamente (ele criará um ID baseado no email)
 * 
 * @param email - Email do usuário
 * @param userId - (Opcional) UID do Firebase Auth. Se não fornecido, será gerado baseado no email
 * @param role - Role do usuário
 */
async function createUserInFirestore(
  email: string,
  userId?: string,
  role: 'admin' | 'basico' | 'premium' | 'cliente' = 'cliente'
) {
  try {
    let userIdToUse = userId;

    // Se não forneceu o userId, verificar se já existe um usuário com esse email
    if (!userIdToUse) {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const existingDoc = querySnapshot.docs[0];
        userIdToUse = existingDoc.id;
        console.log(`📋 Usuário encontrado com ID: ${userIdToUse}`);
        
        // Verificar dados atuais
        const currentData = existingDoc.data();
        console.log('Dados atuais:', {
          email: currentData.email,
          role: currentData.role,
          name: currentData.name,
          isActive: currentData.isActive,
        });
        
        // Perguntar se deseja atualizar
        console.log('\n💡 Para atualizar a role, você pode usar a função updateUserRole do userService.');
        return;
      }
      
      // Se não encontrou, criar um ID baseado no email (normalizado)
      // NOTA: Idealmente, você deveria usar o UID do Firebase Auth
      userIdToUse = email.toLowerCase().replace(/[^a-z0-9]/g, '_');
      console.log(`⚠️  ATENÇÃO: Criando com ID baseado no email: ${userIdToUse}`);
      console.log('   Recomendado: Use o UID real do Firebase Auth para melhor segurança.');
    }

    // Verificar se o documento já existe
    const userRef = doc(db, 'users', userIdToUse);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      console.log(`✅ Usuário já existe com ID: ${userIdToUse}`);
      const data = userSnap.data();
      console.log('Dados atuais:', {
        email: data.email,
        role: data.role,
        name: data.name,
        phone: data.phone,
        isActive: data.isActive,
      });
      return;
    }

    // Criar novo usuário
    const userData = {
      email: email,
      role: role,
      name: 'João',
      phone: '',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, userData);
    console.log(`\n✅ Usuário criado com sucesso!`);
    console.log('📧 Email:', email);
    console.log('🆔 ID:', userIdToUse);
    console.log('👤 Role:', role);
    console.log('📊 Dados:', userData);
  } catch (error: any) {
    console.error('❌ Erro ao criar/atualizar usuário:', error.message);
    throw error;
  }
}

// Executar o script
async function main() {
  const email = 'joao@gmail.com';
  const role = 'cliente'; // Role padrão para o primeiro usuário
  
  // Opcional: Se você souber o UID do Firebase Auth, passe como segundo parâmetro
  // const uidFromFirebaseAuth = 'seu-uid-aqui';
  // await createUserInFirestore(email, uidFromFirebaseAuth, role);
  
  console.log(`🚀 Criando usuário ${email} com role ${role}...\n`);
  await createUserInFirestore(email, undefined, role);
  console.log('\n✨ Script finalizado!');
}

main().catch(console.error);

