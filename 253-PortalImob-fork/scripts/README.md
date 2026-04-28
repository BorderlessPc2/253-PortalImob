# Scripts de Inicialização

## Criar Usuário Inicial

O script `createInitialUser.ts` cria um documento na coleção `users` do Firestore para o usuário `joao@gmail.com`.

### Pré-requisitos

1. O usuário `joao@gmail.com` deve já existir no Firebase Authentication
2. Ter acesso ao projeto Firebase configurado em `firebase.ts`

### Opções para Executar

#### Opção 1: Usando ts-node (Recomendado)

Se você tiver `ts-node` instalado globalmente:
```bash
npx ts-node scripts/createInitialUser.ts
```

Ou instalar localmente:
```bash
npm install --save-dev ts-node
npx ts-node scripts/createInitialUser.ts
```

#### Opção 2: Usando tsx

```bash
npm install --save-dev tsx
npx tsx scripts/createInitialUser.ts
```

#### Opção 3: Compilar e Executar

```bash
# Compilar TypeScript
npx tsc scripts/createInitialUser.ts --outDir dist --module commonjs --esModuleInterop

# Executar (ajuste o caminho conforme necessário)
node dist/createInitialUser.js
```

### Personalizar o Script

Para usar um UID específico do Firebase Auth, edite o arquivo `scripts/createInitialUser.ts` e modifique a função `main()`:

```typescript
async function main() {
  const email = 'joao@gmail.com';
  const uid = 'uid-do-firebase-auth-aqui'; // Adicione o UID real
  const role = 'cliente';
  
  await createUserInFirestore(email, uid, role);
}
```

### Estrutura Criada

O script cria um documento na coleção `users` com a seguinte estrutura:

```typescript
{
  email: string;
  role: 'admin' | 'basico' | 'premium' | 'cliente';
  name: string;
  phone: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### Como Encontrar o UID do Firebase Auth

1. Acesse o [Console do Firebase](https://console.firebase.google.com/)
2. Vá em Authentication > Users
3. Encontre o usuário `joao@gmail.com`
4. Copie o UID exibido
5. Use esse UID no script

