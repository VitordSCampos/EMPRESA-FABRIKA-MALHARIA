# Plano do front-end — Fabrika

Esta entrega é uma versão local e demonstrativa baseada no código exportado do protótipo navegável. Não inclui backend ou integração de ERP.

| Módulo | Incluído | Estado |
| --- | --- | --- |
| Autenticação e perfis | Login demonstrativo, sessão temporária e permissões | Funcional com dados locais |
| Dashboard | Indicadores, gráficos e alertas simulados | Funcional |
| Cadastros | Tecidos, aviamentos, fornecedores, clientes e demais tabelas | Funcional com dados locais |
| Estoque | Entrada, saída, ajustes, alertas e histórico | Funcional com dados locais |
| Ficha técnica | Composição, resíduos, custos, taxas e precificação | Funcional com cálculos em tempo real |
| Produtos e produção | Produtos, pedidos, apontamento e máquinas | Demonstrativo |
| Sustentabilidade | Indicadores e registro de resíduos | Funcional com dados locais |
| Relatórios e integrações | Ações demonstrativas e mensagens de retorno | Demonstrativo |

## Decisões

- Os valores exibidos são dados simulados centralizados dentro dos módulos do protótipo.
- A Camiseta Básica foi mantida como produto de referência do fluxo de ficha técnica.
- Esta versão usa React, TypeScript, Vite e CSS puro; não há Tailwind nem bibliotecas de UI.
- A navegação segue a estrutura navegável exportada do protótipo. Uma futura evolução pode separar cada módulo em rotas por hash e conectar uma API.

## Variáveis globais do protótipo

| Grupo de dados | Local de controle | Usado em |
| --- | --- | --- |
| Produto, código e versão | `src/configuracao-global.tsx` | Ficha técnica e Precificação |
| Catálogo e preço vigente de materiais | `src/configuracao-global.tsx` | Ficha técnica |
| Perda, reaproveitamento e reciclagem | `src/configuracao-global.tsx` | Resíduo têxtil e cálculo de custo |
| Impostos, comissão, frete, margem e custo de referência | `src/configuracao-global.tsx` | Ficha técnica e Precificação |
| Sessão e perfil do usuário | `src/auth.tsx` | Login e permissões |
| Itens, níveis e alertas de estoque | `src/estoque.tsx` | Estoque, dashboard e notificações |
| Taxas de pagamento | `src/taxas.tsx` | Ficha técnica e permissões |
| Cadastros, resíduos, histórico e solicitações | Respectivamente em `cadastros.tsx`, `Residuos.tsx`, `historico.tsx` e `permissoes.tsx` | Módulos correspondentes |

O arquivo `configuracao-global.tsx` é o ponto indicado para acrescentar novas variáveis compartilhadas por toda a aplicação, sem repetir valores em telas diferentes. Os módulos usam `armazenamento.ts` para persistir informações no navegador de forma segura, incluindo tratamento quando o navegador bloquear o armazenamento.
