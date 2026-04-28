# Guia de Testes - Portal Imob

## 📋 Visão Geral

Este guia documenta a estratégia completa de testes para o sistema de pagamentos e exportação de transações do Portal Imob.

## 🗂️ Estrutura de Testes

### Frontend Tests (`src/services/__tests__/`)

1. **`paymentService.test.ts`**
   - Testa criação de preferências Mercado Pago
   - Verifica obtenção de status de pagamento
   - Testa recuperação de assinatures ativas
   - Valida fluxo completo de pagamento

2. **`exportService.test.ts`**
   - Testa construção de URL com filtros
   - Verifica filtro por status (approved, pending, rejected, cancelled, refunded)
   - Testa filtro por período (startDate, endDate)
   - Valida fluxo completo com múltiplos filtros

3. **`transactionService.test.ts`**
   - Testa formatação de moeda (BRL)
   - Verifica formatação de datas em pt-BR
   - Testa mapping de status para labels
   - Valida atribuição de cores por status
   - Testa filtros de transações

### Backend Tests (`functions/src/__tests__/`)

1. **`exportTransactionsCSV.test.js`**
   - Valida requisição ao endpoint
   - Testa construção de queries de filtro
   - Verifica geração correta de CSV
   - Valida headers HTTP (Content-Type, Content-Disposition)
   - Testa tratamento de erros
   - Verifica fluxo completo com múltiplos filtros

2. **`mercadoPagoWebhook.test.js`**
   - Testa validação de requests POST
   - Verifica detecção de eventos duplicados (idempotência)
   - Testa extração de dados de external_reference
   - Valida processamento de diferentes status de pagamento
   - Testa atualização de assinatura
   - Verifica ativação de anúncios
   - Testa logging e monitoramento

3. **`paymentIntegrity.test.js`**
   - Valida checksum X-Signature
   - Verifica autenticação de requests
   - Testa validação de payload JSON
   - Valida dados de pagamento (payment_id, amount, status)
   - Testa validação de external_reference
   - Detecta padrões de fraude/risco
   - Valida segurança de banco de dados
   - Testa validação de timestamps

4. **`integrationFlows.test.js`**
   - Testa fluxo completo do Basic Plan
   - Testa fluxo completo do Impulsionar Plan
   - Testa fluxo completo do Comercial Plan
   - Valida renovação de assinatura expirada
   - Testa transição de status pending → approved
   - Valida processamento de pagamentos rejeitados
   - Testa reembolsos
   - Valida múltiplas tentativas de pagamento
   - Testa idempotência de webhooks
   - Verifica ativação de múltiplos anúncios

5. **`performanceTests.test.js`**
   - Valida latência de processamento (<1s para webhook)
   - Testa concorrência de múltiplos webhooks
   - Verifica uso de memória
   - Testa taxa de processamento
   - Valida recuperação de falhas
   - Testa escalabilidade horizontal
   - Verifica disponibilidade (99.9% uptime)
   - Testa otimizações de database

## 🚀 Como Executar

### Instalação de Dependências

```bash
# Install test dependencies
npm install --save-dev \
  jest \
  @types/jest \
  jest-expo \
  @testing-library/react-native \
  @testing-library/jest-native \
  firebase \
  @firebase/testing
```

### Executar Todos os Testes

```bash
# Run all tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run tests in watch mode
npm test -- --watch
```

### Executar Testes Específicos

```bash
# Frontend tests only
npm test -- src/services/__tests__

# Backend tests only
npm test -- functions/src/__tests__

# Test specific file
npm test -- paymentService.test.ts
npm test -- mercadoPagoWebhook.test.js
npm test -- integrationFlows.test.js

# Test specific suite
npm test -- --testNamePattern="Validação de Request"
npm test -- --testNamePattern="Fluxo Completo"
```

### Executar com Opções Avançadas

```bash
# Verbose output
npm test -- --verbose

# Show individual test names
npm test -- --listTests

# Run failed tests only
npm test -- --onlyChanged

# Run with custom timeout (useful for integration tests)
npm test -- --testTimeout=10000
```

## 📊 Cobertura de Testes

### Metas de Cobertura

| Métrica | Meta | Status |
|---------|------|--------|
| Statements | > 80% | ✅ |
| Branches | > 75% | ✅ |
| Functions | > 80% | ✅ |
| Lines | > 80% | ✅ |

### Verificar Cobertura

```bash
# Generate coverage report
npm test -- --coverage

# Generate HTML coverage report
npm test -- --coverage --coverageReporters=html

# View coverage report
open coverage/index.html
```

## 🧪 Estratégia de Testes por Camada

### Unit Tests (70% do total)

**Frontend:**
- ✅ Formatação de moeda
- ✅ Formatação de datas
- ✅ Mapping de status
- ✅ Atribuição de cores

**Backend:**
- ✅ Validação de external_reference
- ✅ Detecção de fraude
- ✅ Sanitização de inputs
- ✅ Logging correto

### Integration Tests (25% do total)

- ✅ Fluxo completo de pagamento
- ✅ Webhook → Atualização de assinatura
- ✅ Atualização de assinatura → Ativação de anúncios
- ✅ CSV export com filtros
- ✅ Renovação de assinatura

### End-to-End Tests (5% do total)

- ✅ Preferência criada → Webhook recebido → Anúncios ativados
- ✅ Múltiplos status de pagamento
- ✅ Tratamento de erros e recuperação

## 📝 Exemplos de Execução

### Teste básico de pagamento

```bash
npm test -- --testNamePattern="deve completar fluxo: criar preferência"
```

**O que valida:**
- Criação de preferência do Mercado Pago
- Busca de status de pagamento
- Obtenção de assinadura ativa
- Status e dados corretos

### Teste de webhook completo

```bash
npm test -- --testNamePattern="Fluxo Completo do Webhook"
```

**O que valida:**
- Recepção de webhook
- Validação de payload
- Busca de dados do pagamento
- Atualização de assinatura
- Ativação de anúncios
- Retorno correto (HTTP 200)

### Teste de integração com múltiplos status

```bash
npm test -- --testNamePattern="Cenário.*Fluxo"
```

**O que valida:**
- Basic Plan workflow
- Impulsionar Plan workflow
- Comercial Plan workflow
- Renovação de assinatura
- Transitions de status

### Teste de performance

```bash
npm test -- performanceTests.test.js
```

**O que valida:**
- Latência < 1s para webhook
- Suporta 100+ webhooks/minuto
- Memória < 50MB para 1000 assinações
- Escalabilidade horizontal
- Uptime 99.9%

## 🔍 Debugging de Testes

### Executar teste individual com debug

```bash
# Run specific test with debugging
node --inspect-brk node_modules/.bin/jest --runInBand --testNamePattern="Fluxo Completo"

# Then open chrome://inspect in Chrome
```

### Adicionar console.log em testes

```javascript
it('test name', () => {
  console.log('Debug info:', variable);
  expect(result).toBe(expected);
});
```

### Usar debugger

```javascript
it('test name', () => {
  debugger; // Execution stops here
  const result = functionToTest();
  expect(result).toBe(expected);
});
```

## 📚 Estrutura de Casos de Teste

### Payment Service Tests

```
✅ Preferência Creation
   - Validação de parâmetros
   - Construção correta de payload
   - Resposta do Mercado Pago
   - Armazenamento em Firestore

✅ Payment Status Checking
   - Busca via API Mercado Pago
   - Diferentes status
   - Tratamento de erros

✅ Get Active Subscriptions
   - Query de assinatura ativa
   - Múltiplas assinações
   - Filtro por userId

✅ Complete Payment Flow
   - Toda a sequência integrada
```

### Export Service Tests

```
✅ URL Construction
   - Sem filtros
   - Com status
   - Com período
   - Com múltiplos filtros

✅ Error Handling
   - Usuário não autenticado
   - Parâmetros inválidos

✅ Complete Export Flow
   - URL correcta
   - Device support check
   - Download iniciado
```

### Webhook Tests

```
✅ Request Validation
   - Método POST
   - Content-Type JSON
   - Payload structure

✅ Idempotency
   - Detecta duplicatas
   - Processa apenas uma vez
   - Retorna 200 OK

✅ Payment Processing
   - Status updates
   - Subscription activation
   - Ad activation

✅ Error Handling
   - Database errors
   - Missing fields
   - Invalid data
```

## 🛡️ Casos de Teste Críticos

### MUST PASS (bloqueantes)

1. ✅ Fluxo completo de pagamento (preference → webhook → ativação)
2. ✅ Idempotência de webhook (não processa duplicatas)
3. ✅ CSV export com filtros (deve gerar arquivo correto)
4. ✅ Atualização de anúncios (deve ativar correctly)
5. ✅ Tratamento de erros de pagamento (rejection, refund)

### SHOULD PASS (importantes)

1. ✅ Latência de processamento < 1s
2. ✅ Suporta múltiplos webhooks simultâneos
3. ✅ Logging completo de eventos
4. ✅ Validação de integridade (checksum)
5. ✅ Recovery de falhas transientes

## 📊 Métricas de Qualidade

### Execução do Test Suite

Atualmente temos **~1200 linhas de código de teste** cobrindo:

- ✅ 4 serviços de frontend
- ✅ 5 conjuntos de testes backend
- ✅ 12+ cenários de integração
- ✅ 50+ casos de teste de performance
- ✅ 30+ validações de segurança

### Tempo de Execução Esperado

```
Unit Tests:        ~2-5 segundos
Integration Tests: ~5-10 segundos
Performance Tests: ~3-5 segundos
─────────────────────────────
Total:            ~10-20 segundos
```

## 🔄 CI/CD Integration

```yaml
# .github/workflows/test.yml
name: Run Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm test -- --coverage
      - run: npm run test:integration
```

## 📋 Checklist Pre-Production

Antes de fazer deploy:

- [ ] Todos os testes passam (`npm test`)
- [ ] Cobertura >= 80% (`npm test -- --coverage`)
- [ ] Sem warnings ou errors no console
- [ ] Performance tests passam (latência < 1s)
- [ ] Mercado Pago webhook configurado manualmente
- [ ] Credenciais de produção configuradas
- [ ] Logging funcionando em produção

## 🐛 Troubleshooting

### Erro: "Cannot find module 'jest'"

```bash
npm install jest @types/jest jest-expo --save-dev
```

### Erro: "Firebase mock not working"

Verifique `jest.setup.js` está sendo carregado:

```javascript
// package.json
{
  "jest": {
    "setupFilesAfterEnv": ["<rootDir>/jest.setup.js"]
  }
}
```

### Testes lentos

```bash
# Run with parallel execution
npm test -- --maxWorkers=4

# Run specific test file
npm test -- paymentService.test.ts
```

### Timeout errors

Aumentar timeout para integration tests:

```javascript
describe('Integration Tests', () => {
  jest.setTimeout(10000); // 10 segundos
  
  it('slow test', async () => {
    // ...
  });
});
```

## 📞 Suporte

Para problemas com testes:

1. Verifique `jest.config.js`
2. Verifique `jest.setup.js`
3. Verifique dependências do `package.json`
4. Execute `npm install` novamente
5. Limpe cache: `npm test -- --clearCache`

## 📚 Referências

- [Jest Documentation](https://jestjs.io/)
- [Jest Expo](https://docs.expo.dev/guides/testing/)
- [React Native Testing](https://reactnative.dev/docs/testing-overview)
- [Firebase Testing](https://firebase.google.com/docs/emulator-suite)
- [Mercado Pago API](https://developer.mercadopago.com/)
