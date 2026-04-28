# Implementação da Tabela de Usuários com Sistema de Roles no Firebase

## 🔹 Objetivos:

• Criar estrutura de gerenciamento de usuários na coleção `users` do Firestore
• Implementar sistema de roles (perfis) para controle de acesso e funcionalidades
• Criar usuário inicial `joao@gmail.com` na coleção `users`
• Automatizar criação de documentos na coleção `users` durante registro de novos usuários
• Fornecer funções de serviço para gerenciamento completo de usuários (criação, leitura, atualização)

## 🔹 Processos:

• **Definição de Tipos**: Criação do tipo `UserRole` com os perfis `admin`, `corretor`, `imobiliaria`, `incorporadora` e `cliente`, além da interface `User` completa com todos os campos necessários

• **Serviço de Usuários**: Desenvolvimento do arquivo `userService.ts` com funções CRUD:
  - `createUser()` - Criar novos usuários
  - `getUserById()` - Buscar usuário por ID
  - `getUserByEmail()` - Buscar usuário por email
  - `updateUser()` - Atualizar dados do usuário
  - `updateUserRole()` - Alterar role/perfil do usuário
  - `createUserFromEmail()` - Migrar usuários existentes do Firebase Auth

• **Script de Inicialização**: Criação do script `createInitialUser.ts` para adicionar o usuário `joao@gmail.com` com role `cliente` na coleção `users`

• **Integração Automática**: Modificação do `RegisterScreen` para criar automaticamente o documento na coleção `users` quando um novo usuário se registra, com role padrão `cliente`

• **Documentação**: Criação de arquivo README com instruções de uso do script e boas práticas

## ✔ Benefícios:

• **Controle de Acesso**: Sistema de roles permite definir permissões e funcionalidades específicas para cada tipo de usuário (admin, corretor, imobiliária, incorporadora, cliente)

• **Organização de Dados**: Estrutura centralizada de informações dos usuários no Firestore, facilitando consultas e gerenciamento

• **Escalabilidade**: Arquitetura preparada para adicionar novos perfis e funcionalidades sem necessidade de refatoração extensiva

• **Automação**: Registro de novos usuários cria automaticamente o documento correspondente, evitando inconsistências nos dados

• **Flexibilidade**: Funções de serviço permitem fácil manutenção e atualização de informações dos usuários, incluindo mudanças de role/perfil

• **Rastreabilidade**: Campos `createdAt` e `updatedAt` permitem rastrear histórico de criação e modificações dos usuários

• **Reutilização**: Serviço de usuários pode ser facilmente integrado em qualquer parte da aplicação que necessite acessar ou modificar dados de usuários

