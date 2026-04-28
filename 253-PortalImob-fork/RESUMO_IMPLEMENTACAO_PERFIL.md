# Implementação de Autenticação e Perfil Individual de Usuário

🔹 **Integração do Firestore ao Firebase**
- Configuração do Firestore no arquivo `firebase.ts` para armazenamento de dados do perfil de usuário
- Exportação do banco de dados Firestore (`db`) para uso em toda a aplicação

🔹 **Objetivos:**
- Garantir que as informações da página "Meu Perfil" sejam individuais para cada usuário
- Bloquear o acesso ao perfil quando o usuário estiver explorando o app sem estar logado
- Implementar sistema de persistência de dados do perfil no Firestore
- Sincronizar estado de autenticação com Firebase Auth de forma confiável

🔹 **Processos:**
- **Modificação do Firebase.ts**: Adicionada importação e configuração do Firestore
- **Atualização do App.tsx**: 
  - Implementado listener `onAuthStateChanged` para sincronizar estado de autenticação em tempo real
  - Adicionadas props `isAuthenticated` e `onNavigateToLogin` no componente ProfileScreen
- **Refatoração do ProfileScreen.tsx**:
  - Implementada verificação dupla de autenticação (prop + `auth.currentUser`)
  - Criação de tela bloqueada para usuários não autenticados com mensagem e botão de login
  - Implementação de carregamento automático de dados do perfil do Firestore ao fazer login
  - Criação automática de perfil inicial no Firestore quando o usuário faz login pela primeira vez
  - Sistema de salvamento de alterações do perfil no Firestore
  - Adicionado estado de loading durante carregamento de dados

✔ **Benefícios:**

• **Segurança**: Usuários não autenticados não podem acessar informações do perfil, protegendo dados pessoais

• **Personalização**: Cada usuário possui seus próprios dados armazenados de forma individual no Firestore, permitindo personalização completa da experiência

• **Persistência**: Dados do perfil são salvos permanentemente no Firestore, garantindo que informações não sejam perdidas entre sessões

• **Experiência do Usuário**: Interface clara e intuitiva para usuários não logados, com mensagem explicativa e botão de login facilmente acessível

• **Sincronização Confiável**: Estado de autenticação sempre sincronizado com Firebase Auth através de listener em tempo real, evitando inconsistências

• **Dados Individualizados**: Sistema garante que cada usuário veja apenas seus próprios dados, não havendo compartilhamento ou mistura de informações entre contas diferentes

